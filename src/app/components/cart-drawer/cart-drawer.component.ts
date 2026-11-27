import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { BookstoreService, FREE_SHIPPING_THRESHOLD } from '../../services/bookstore.service';
import { bindDialog, isBackdropClick } from '../shared/bind-dialog';

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dlg
      class="drawer"
      aria-labelledby="cart-title"
      (close)="store.closeCart()"
      (click)="onBackdrop($event)"
    >
      <div class="panel">
        <header class="panel__head">
          <h2 id="cart-title">Your cart ({{ store.cartCount() }})</h2>
          <button type="button" class="close" aria-label="Close cart" (click)="store.closeCart()">
            <span aria-hidden="true">×</span>
          </button>
        </header>

        @if (store.cart().length === 0) {
          <div class="empty">
            <p class="empty__title">Your cart is empty</p>
            <p>Add a few books and they will show up here.</p>
            <button type="button" class="btn" (click)="store.closeCart()">Continue browsing</button>
          </div>
        } @else {
          <ul class="items" role="list">
            @for (item of store.cart(); track item.book.id) {
              <li class="item">
                <div class="cover item__cover" [style.--hue]="item.book.coverHue" aria-hidden="true"></div>
                <div class="item__info">
                  <p class="item__title">{{ item.book.title }}</p>
                  <p class="item__meta">{{ item.book.price | currency: 'INR' : 'symbol' : '1.0-0' }} each</p>

                  <div class="item__row">
                    <div class="qty" role="group" [attr.aria-label]="'Quantity for ' + item.book.title">
                      <button
                        type="button"
                        [attr.aria-label]="item.quantity === 1 ? 'Remove ' + item.book.title : 'Decrease quantity of ' + item.book.title"
                        (click)="store.updateQuantity(item.book.id, item.quantity - 1)"
                      >
                        <span aria-hidden="true">−</span>
                      </button>
                      <output aria-live="polite">{{ item.quantity }}</output>
                      <button
                        type="button"
                        [disabled]="item.quantity >= item.book.stock"
                        [attr.aria-label]="'Increase quantity of ' + item.book.title"
                        (click)="store.updateQuantity(item.book.id, item.quantity + 1)"
                      >
                        <span aria-hidden="true">+</span>
                      </button>
                    </div>
                    <p class="item__total">
                      {{ item.book.price * item.quantity | currency: 'INR' : 'symbol' : '1.0-0' }}
                    </p>
                  </div>

                  @if (item.quantity >= item.book.stock) {
                    <p class="item__note">Maximum available ({{ item.book.stock }}) in cart</p>
                  }
                  <button type="button" class="link" (click)="store.removeItem(item.book.id)">
                    Remove<span class="visually-hidden"> {{ item.book.title }}</span>
                  </button>
                </div>
              </li>
            }
          </ul>

          <footer class="summary">
            <dl>
              <div>
                <dt>Subtotal</dt>
                <dd>{{ store.subtotal() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd>
              </div>
              <div>
                <dt>Shipping</dt>
                <dd>{{ store.shipping() === 0 ? 'Free' : (store.shipping() | currency: 'INR' : 'symbol' : '1.0-0') }}</dd>
              </div>
              <div class="total">
                <dt>Total payable</dt>
                <dd>{{ store.totalPayable() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd>
              </div>
            </dl>
            @if (store.shipping() > 0) {
              <p class="hint">
                Free shipping on orders of {{ freeShippingThreshold | currency: 'INR' : 'symbol' : '1.0-0' }} or more.
              </p>
            }
            <button type="button" class="btn btn--block" (click)="store.openCheckout()">Proceed to checkout</button>
            <button type="button" class="btn btn--ghost btn--block" (click)="store.clearCart()">Clear cart</button>
          </footer>
        }
      </div>
    </dialog>
  `,
  styles: `
    .drawer {
      width: min(100%, 420px);
      height: 100dvh;
      max-height: 100dvh;
      margin: 0 0 0 auto;
      background: var(--c-surface);
    }
    .drawer[open] {
      display: flex;
    }
    .panel {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
    }
    .panel__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem 1rem;
      border-bottom: 1px solid var(--c-border);
    }
    h2 {
      font-size: 1.15rem;
    }
    .close {
      width: 44px;
      height: 44px;
      border: 0;
      border-radius: 50%;
      background: transparent;
      font-size: 1.8rem;
      line-height: 1;
      cursor: pointer;
    }
    .close:hover {
      background: #eef0f3;
    }
    .empty {
      display: grid;
      justify-items: center;
      align-content: center;
      flex: 1;
      gap: 0.75rem;
      padding: 2rem 1rem;
      text-align: center;
      color: var(--c-muted);
    }
    .empty__title {
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--c-text);
    }
    .items {
      flex: 1;
      margin: 0;
      padding: 0 1rem;
      overflow-y: auto;
      list-style: none;
    }
    .item {
      display: grid;
      grid-template-columns: 56px 1fr;
      gap: 0.75rem;
      padding: 1rem 0;
      border-bottom: 1px solid var(--c-border);
    }
    .item__cover {
      padding: 0;
    }
    .item__title {
      font-weight: 600;
      line-height: 1.3;
    }
    .item__meta,
    .item__note {
      color: var(--c-muted);
      font-size: 0.85rem;
    }
    .item__note {
      color: var(--c-warn);
    }
    .item__row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin: 0.5rem 0;
    }
    .item__total {
      font-weight: 700;
    }
    .qty {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--c-border);
      border-radius: 10px;
    }
    .qty button {
      width: 44px;
      height: 44px;
      border: 0;
      background: transparent;
      font-size: 1.3rem;
      cursor: pointer;
    }
    .qty button:disabled {
      color: #aab0bb;
      cursor: not-allowed;
    }
    .qty output {
      min-width: 2rem;
      text-align: center;
      font-weight: 600;
    }
    .link {
      padding: 0.5rem 0;
      border: 0;
      background: none;
      color: var(--c-danger);
      text-decoration: underline;
      cursor: pointer;
    }
    .summary {
      display: grid;
      gap: 0.6rem;
      padding: 1rem;
      border-top: 1px solid var(--c-border);
      background: #faf9f6;
    }
    dl {
      display: grid;
      gap: 0.35rem;
      margin: 0;
    }
    dl div {
      display: flex;
      justify-content: space-between;
    }
    dt,
    dd {
      margin: 0;
    }
    .total {
      padding-top: 0.5rem;
      border-top: 1px dashed var(--c-border);
      font-size: 1.15rem;
      font-weight: 700;
    }
    .hint {
      color: var(--c-muted);
      font-size: 0.85rem;
    }
  `,
})
export class CartDrawerComponent {
  protected readonly store = inject(BookstoreService);
  protected readonly freeShippingThreshold = FREE_SHIPPING_THRESHOLD;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    bindDialog(this.dialog, this.store.cartOpen);
  }

  protected onBackdrop(event: MouseEvent): void {
    if (isBackdropClick(event, this.dialog().nativeElement)) this.store.closeCart();
  }
}
