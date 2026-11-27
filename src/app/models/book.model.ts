export type Category = 'Fiction' | 'Technology' | 'Business' | 'Design';
export type CategoryFilter = Category | 'All';

export type AvailabilityStatus = 'in-stock' | 'low-stock' | 'out-of-stock';

export interface Book {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly category: Category;
  /** Price in INR (whole rupees). */
  readonly price: number;
  /** Units currently available. 0 means out of stock. */
  readonly stock: number;
  /** Average rating, 0–5. */
  readonly rating: number;
  readonly ratingCount: number;
  readonly pages: number;
  readonly year: number;
  readonly description: string;
  /** HSL hue (0–360) used to render the generated cover art. */
  readonly coverHue: number;
}

export interface CartItem {
  readonly book: Book;
  readonly quantity: number;
}

export type SortKey = 'relevance' | 'price-asc' | 'price-desc' | 'rating-desc' | 'title-asc';

export interface SortOption {
  readonly value: SortKey;
  readonly label: string;
}

export type PaymentMethod = 'upi' | 'card' | 'cod';

export interface CheckoutFormData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  paymentMethod: PaymentMethod;
}

export interface OrderReceipt {
  readonly orderId: string;
  readonly customerName: string;
  readonly itemCount: number;
  readonly totalPaid: number;
}

/** Books with this many units or fewer (but > 0) are flagged as low stock. */
export const LOW_STOCK_THRESHOLD = 5;

export function getAvailability(book: Pick<Book, 'stock'>): AvailabilityStatus {
  if (book.stock <= 0) return 'out-of-stock';
  return book.stock <= LOW_STOCK_THRESHOLD ? 'low-stock' : 'in-stock';
}
