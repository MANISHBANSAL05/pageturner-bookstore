import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Book, getAvailability } from '../../models/book.model';
import { BookstoreService } from '../../services/bookstore.service';

@Component({
  selector: 'app-book-card',
  standalone: true,
  imports: [CurrencyPipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card" [class.card--sold-out]="status() === 'out-of-stock'" [attr.aria-labelledby]="titleId()">
      <div class="cover" [style.--hue]="book().coverHue" aria-hidden="true">
        <span>{{ book().title }}</span>
      </div>

      <div class="body">
        <p class="category">{{ book().category }}</p>
        <h2 class="title" [id]="titleId()">{{ book().title }}</h2>
        <p class="author">by {{ book().author }}</p>

        <p class="rating">
          <span aria-hidden="true">★ {{ book().rating | number: '1.1-1' }}</span>
          <span class="visually-hidden">Rated {{ book().rating | number: '1.1-1' }} out of 5</span>
          <span class="muted">({{ book().ratingCount | number }})</span>
        </p>

        <p class="desc">{{ book().description }}</p>

        <div class="foot">
          <p class="price">{{ book().price | currency: 'INR' : 'symbol' : '1.0-0' }}</p>
          @switch (status()) {
            @case ('out-of-stock') {
              <span class="tag tag--out">Out of stock</span>
            }
            @case ('low-stock') {
              <span class="tag tag--low">Only {{ book().stock }} left</span>
            }
            @default {
              <span class="tag tag--ok">In stock</span>
            }
          }
        </div>

        <button
          type="button"
          class="btn btn--block"
          [disabled]="!canAdd()"
          [attr.aria-label]="ariaLabel()"
          (click)="store.addToCart(book())"
        >
          {{ buttonLabel() }}
        </button>
      </div>
    </article>
  `,
  styles: `
    :host {
      display: flex;
      width: 100%;
    }
    .card {
      display: flex;
      flex-direction: column;
      width: 100%;
      overflow: hidden;
      border: 1px solid var(--c-border);
      border-radius: var(--radius);
      background: var(--c-surface);
      box-shadow: var(--shadow);
    }
    .card--sold-out .cover {
      filter: grayscale(0.85);
      opacity: 0.7;
    }
    .cover {
      margin: 1rem 1rem 0;
      font-size: 1.05rem;
    }
    .body {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 0.25rem;
      padding: 1rem;
    }
    .category {
      color: var(--c-primary);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .title {
      font-size: 1.05rem;
      line-height: 1.3;
    }
    .author,
    .muted {
      color: var(--c-muted);
      font-size: 0.9rem;
    }
    .rating {
      font-size: 0.9rem;
      color: #8a5a00;
    }
    .desc {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      margin: 0.35rem 0 0.5rem;
      color: var(--c-muted);
      font-size: 0.9rem;
    }
    .foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin-top: auto;
      padding-bottom: 0.5rem;
    }
    .price {
      font-size: 1.25rem;
      font-weight: 700;
    }
    .tag {
      padding: 0.15rem 0.6rem;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 600;
    }
    .tag--ok {
      background: var(--c-ok-bg);
      color: var(--c-ok);
    }
    .tag--low {
      background: var(--c-warn-bg);
      color: var(--c-warn);
    }
    .tag--out {
      background: var(--c-danger-bg);
      color: var(--c-danger);
    }
  `,
})
export class BookCardComponent {
  protected readonly store = inject(BookstoreService);

  readonly book = input.required<Book>();

  protected readonly titleId = computed(() => `title-${this.book().id}`);
  protected readonly status = computed(() => getAvailability(this.book()));
  private readonly inCart = computed(() => this.store.quantityInCart(this.book().id));
  protected readonly canAdd = computed(() => this.book().stock > 0 && this.inCart() < this.book().stock);

  protected readonly buttonLabel = computed(() => {
    if (this.status() === 'out-of-stock') return 'Unavailable';
    return this.canAdd() ? 'Add to cart' : 'Max in cart';
  });

  protected readonly ariaLabel = computed(() => {
    const title = this.book().title;
    if (this.status() === 'out-of-stock') return `${title} is out of stock`;
    return this.canAdd()
      ? `Add ${title} to cart`
      : `All ${this.book().stock} available copies of ${title} are in your cart`;
  });
}
