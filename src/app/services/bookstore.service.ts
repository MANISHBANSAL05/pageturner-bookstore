import { Injectable, computed, signal } from '@angular/core';
import { BOOKS } from '../data/books.data';
import {
  Book,
  CartItem,
  CategoryFilter,
  CheckoutFormData,
  OrderReceipt,
  SortKey,
  SortOption,
} from '../models/book.model';

export const SORT_OPTIONS: readonly SortOption[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating-desc', label: 'Top Rated' },
  { value: 'title-asc', label: 'Title: A to Z' },
];

export const CATEGORIES: readonly CategoryFilter[] = ['All', 'Fiction', 'Technology', 'Business', 'Design'];

/** Flat shipping fee waived above this subtotal (INR). */
export const FREE_SHIPPING_THRESHOLD = 999;
export const SHIPPING_FEE = 49;

/**
 * Single source of truth for catalogue, filters and cart.
 * All state is held in signals; every derived value is a `computed()`.
 * Writes always produce new arrays/objects (no in-place mutation).
 */
@Injectable({ providedIn: 'root' })
export class BookstoreService {
  // ---- Writable state (private) -------------------------------------------
  private readonly _books = signal<readonly Book[]>(BOOKS);
  private readonly _searchTerm = signal('');
  private readonly _category = signal<CategoryFilter>('All');
  private readonly _sort = signal<SortKey>('relevance');
  private readonly _cart = signal<readonly CartItem[]>([]);
  private readonly _cartOpen = signal(false);
  private readonly _checkoutOpen = signal(false);
  private readonly _receipt = signal<OrderReceipt | null>(null);
  private readonly _notice = signal('');
  private noticeTimer: ReturnType<typeof setTimeout> | undefined;

  // ---- Public read-only views ---------------------------------------------
  readonly books = this._books.asReadonly();
  readonly searchTerm = this._searchTerm.asReadonly();
  readonly category = this._category.asReadonly();
  readonly sort = this._sort.asReadonly();
  readonly cart = this._cart.asReadonly();
  readonly cartOpen = this._cartOpen.asReadonly();
  readonly checkoutOpen = this._checkoutOpen.asReadonly();
  readonly receipt = this._receipt.asReadonly();
  /** Short status message for an aria-live region. */
  readonly notice = this._notice.asReadonly();

  // ---- Derived: catalogue --------------------------------------------------
  readonly filteredBooks = computed<readonly Book[]>(() => {
    const term = this._searchTerm().trim().toLowerCase();
    const category = this._category();
    const sort = this._sort();

    const matches = this._books().filter(
      (b) =>
        (category === 'All' || b.category === category) &&
        (term === '' || b.title.toLowerCase().includes(term) || b.author.toLowerCase().includes(term)),
    );

    // `filter` returned a fresh array, so sorting it does not touch source state.
    switch (sort) {
      case 'price-asc':
        return matches.sort((a, b) => a.price - b.price);
      case 'price-desc':
        return matches.sort((a, b) => b.price - a.price);
      case 'rating-desc':
        return matches.sort((a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount);
      case 'title-asc':
        return matches.sort((a, b) => a.title.localeCompare(b.title));
      case 'relevance':
        return matches;
    }
  });

  readonly resultCount = computed(() => this.filteredBooks().length);

  // ---- Derived: cart -------------------------------------------------------
  readonly cartCount = computed(() => this._cart().reduce((n, i) => n + i.quantity, 0));
  readonly subtotal = computed(() => this._cart().reduce((sum, i) => sum + i.book.price * i.quantity, 0));
  readonly shipping = computed(() =>
    this.subtotal() === 0 || this.subtotal() >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE,
  );
  readonly totalPayable = computed(() => this.subtotal() + this.shipping());

  // ---- Filter actions ------------------------------------------------------
  setSearchTerm(term: string): void {
    this._searchTerm.set(term);
  }

  setCategory(category: CategoryFilter): void {
    this._category.set(category);
  }

  setSort(sort: SortKey): void {
    this._sort.set(sort);
  }

  resetFilters(): void {
    this._searchTerm.set('');
    this._category.set('All');
    this._sort.set('relevance');
  }

  // ---- Cart actions --------------------------------------------------------
  /** Quantity of a book already in the cart (0 if absent). */
  quantityInCart(bookId: string): number {
    return this._cart().find((i) => i.book.id === bookId)?.quantity ?? 0;
  }

  /**
   * Adds one unit. Returns false when nothing was added
   * (out of stock, or cart already holds every available unit).
   */
  addToCart(book: Book): boolean {
    const inCart = this.quantityInCart(book.id);
    if (book.stock <= 0) {
      this.announce(`${book.title} is out of stock.`);
      return false;
    }
    if (inCart >= book.stock) {
      this.announce(`Only ${book.stock} copies of ${book.title} available.`);
      return false;
    }

    this._cart.update((items) =>
      inCart === 0
        ? [...items, { book, quantity: 1 }]
        : items.map((i) => (i.book.id === book.id ? { ...i, quantity: i.quantity + 1 } : i)),
    );
    this.announce(`${book.title} added to cart.`);
    return true;
  }

  /** Sets quantity: < 1 removes the item; > stock is capped at stock. */
  updateQuantity(bookId: string, quantity: number): void {
    if (!Number.isFinite(quantity) || quantity < 1) {
      this.removeItem(bookId);
      return;
    }
    const wanted = Math.floor(quantity);
    this._cart.update((items) =>
      items.map((i) => (i.book.id === bookId ? { ...i, quantity: Math.min(wanted, i.book.stock) } : i)),
    );
  }

  removeItem(bookId: string): void {
    this._cart.update((items) => items.filter((i) => i.book.id !== bookId));
  }

  clearCart(): void {
    this._cart.set([]);
  }

  // ---- UI state ------------------------------------------------------------
  openCart(): void {
    this._cartOpen.set(true);
  }

  closeCart(): void {
    this._cartOpen.set(false);
  }

  openCheckout(): void {
    if (this._cart().length === 0) return;
    this._cartOpen.set(false);
    this._receipt.set(null);
    this._checkoutOpen.set(true);
  }

  closeCheckout(): void {
    this._checkoutOpen.set(false);
    this._receipt.set(null);
  }

  // ---- Checkout ------------------------------------------------------------
  /**
   * Simulated order placement: reserves stock, clears the cart and returns a receipt.
   * Returns null if the cart is empty or stock changed underneath the order.
   */
  placeOrder(form: CheckoutFormData): OrderReceipt | null {
    const items = this._cart();
    if (items.length === 0) return null;

    const stockById = new Map(this._books().map((b) => [b.id, b.stock]));
    if (items.some((i) => i.quantity > (stockById.get(i.book.id) ?? 0))) return null;

    const receipt: OrderReceipt = {
      orderId: `PT-${Date.now().toString(36).toUpperCase()}`,
      customerName: form.fullName.trim(),
      itemCount: this.cartCount(),
      totalPaid: this.totalPayable(),
    };

    this._books.update((books) =>
      books.map((b) => {
        const ordered = items.find((i) => i.book.id === b.id)?.quantity ?? 0;
        return ordered > 0 ? { ...b, stock: b.stock - ordered } : b;
      }),
    );
    this._cart.set([]);
    this._receipt.set(receipt);
    return receipt;
  }

  private announce(message: string): void {
    clearTimeout(this.noticeTimer);
    this._notice.set(message);
    this.noticeTimer = setTimeout(() => this._notice.set(''), 4000);
  }
}
