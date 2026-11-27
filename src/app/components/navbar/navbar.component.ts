import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BookstoreService } from '../../services/bookstore.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="bar">
      <div class="bar__inner">
        <a class="brand" href="/" aria-label="Pageturner home">
          <span class="brand__mark" aria-hidden="true">P</span>
          <span class="brand__name">Pageturner</span>
        </a>

        <div class="search" role="search">
          <label class="visually-hidden" for="search">Search by title or author</label>
          <input
            id="search"
            type="search"
            placeholder="Search title or author"
            autocomplete="off"
            [value]="store.searchTerm()"
            (input)="onSearch($event)"
          />
        </div>

        <button
          type="button"
          class="cart-btn"
          aria-haspopup="dialog"
          [attr.aria-label]="'Open cart, ' + store.cartCount() + (store.cartCount() === 1 ? ' item' : ' items')"
          (click)="store.openCart()"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 8H6" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="9.5" cy="20" r="1.4" />
            <circle cx="17" cy="20" r="1.4" />
          </svg>
          <span class="cart-btn__label">Cart</span>
          @if (store.cartCount() > 0) {
            <span class="badge" aria-hidden="true">{{ store.cartCount() }}</span>
          }
        </button>
      </div>
    </header>
  `,
  styles: `
    .bar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--c-primary);
      color: #fff;
      box-shadow: var(--shadow);
    }
    .bar__inner {
      display: grid;
      grid-template-columns: 1fr auto;
      grid-template-areas: 'brand cart' 'search search';
      gap: 0.6rem 1rem;
      align-items: center;
      max-width: 1200px;
      margin: 0 auto;
      padding: 0.6rem 1rem;
    }
    .brand {
      grid-area: brand;
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      color: inherit;
      text-decoration: none;
      font-weight: 700;
      font-size: 1.2rem;
    }
    .brand__mark {
      display: grid;
      place-items: center;
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: var(--c-accent);
      color: #3a2a00;
      font-family: Georgia, serif;
    }
    .search {
      grid-area: search;
    }
    .search input {
      width: 100%;
      min-height: 44px;
      padding: 0.5rem 1rem;
      border: 2px solid transparent;
      border-radius: 999px;
      background: #fff;
      color: var(--c-text);
    }
    .cart-btn {
      grid-area: cart;
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      min-height: 44px;
      padding: 0.4rem 0.9rem;
      border: 1px solid rgb(255 255 255 / 45%);
      border-radius: 999px;
      background: transparent;
      color: #fff;
      font-weight: 600;
      cursor: pointer;
    }
    .cart-btn:hover {
      background: rgb(255 255 255 / 14%);
    }
    .badge {
      min-width: 22px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--c-accent);
      color: #3a2a00;
      font-size: 0.8rem;
      font-weight: 700;
      line-height: 22px;
      text-align: center;
    }
    @media (min-width: 720px) {
      .bar__inner {
        grid-template-columns: auto 1fr auto;
        grid-template-areas: 'brand search cart';
        gap: 1.5rem;
      }
      .search {
        max-width: 520px;
        justify-self: center;
        width: 100%;
      }
    }
  `,
})
export class NavbarComponent {
  protected readonly store = inject(BookstoreService);

  protected onSearch(event: Event): void {
    this.store.setSearchTerm((event.target as HTMLInputElement).value);
  }
}
