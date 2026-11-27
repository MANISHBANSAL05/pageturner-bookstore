import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BookListComponent } from './components/book-list/book-list.component';
import { CartDrawerComponent } from './components/cart-drawer/cart-drawer.component';
import { CheckoutModalComponent } from './components/checkout-modal/checkout-modal.component';
import { NavbarComponent } from './components/navbar/navbar.component';
import { BookstoreService } from './services/bookstore.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [NavbarComponent, BookListComponent, CartDrawerComponent, CheckoutModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip-link" href="#catalogue">Skip to books</a>
    <app-navbar />
    <main id="catalogue" tabindex="-1">
      <app-book-list />
    </main>
    <app-cart-drawer />
    <app-checkout-modal />
    <p class="visually-hidden" role="status" aria-live="polite">{{ store.notice() }}</p>
  `,
  styles: `
    .skip-link {
      position: absolute;
      left: 0.5rem;
      top: -4rem;
      z-index: 100;
      padding: 0.6rem 1rem;
      background: #fff;
      border-radius: 8px;
      font-weight: 600;
    }
    .skip-link:focus {
      top: 0.5rem;
    }
    main {
      max-width: 1200px;
      margin: 0 auto;
      padding: 1rem;
    }
    main:focus {
      outline: none;
    }
  `,
})
export class AppComponent {
  protected readonly store = inject(BookstoreService);
}
