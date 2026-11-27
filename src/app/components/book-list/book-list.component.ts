import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CategoryFilter, SortKey } from '../../models/book.model';
import { BookstoreService, CATEGORIES, SORT_OPTIONS } from '../../services/bookstore.service';
import { BookCardComponent } from '../book-card/book-card.component';

@Component({
  selector: 'app-book-list',
  standalone: true,
  imports: [BookCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="catalogue-heading">
      <div class="head">
        <h1 id="catalogue-heading">Browse books</h1>
        <p class="count" role="status" aria-live="polite">
          {{ store.resultCount() }} {{ store.resultCount() === 1 ? 'book' : 'books' }}
        </p>
      </div>

      <div class="controls">
        <div class="chips" role="group" aria-label="Filter by category">
          @for (cat of categories; track cat) {
            <button
              type="button"
              class="chip"
              [attr.aria-pressed]="store.category() === cat"
              [class.chip--active]="store.category() === cat"
              (click)="store.setCategory(cat)"
            >
              {{ cat }}
            </button>
          }
        </div>

        <div class="sort">
          <label for="sort">Sort by</label>
          <select id="sort" [value]="store.sort()" (change)="onSort($event)">
            @for (opt of sortOptions; track opt.value) {
              <option [value]="opt.value" [selected]="opt.value === store.sort()">{{ opt.label }}</option>
            }
          </select>
        </div>
      </div>

      @if (store.filteredBooks().length > 0) {
        <ul class="grid" role="list">
          @for (book of store.filteredBooks(); track book.id) {
            <li><app-book-card [book]="book" /></li>
          }
        </ul>
      } @else {
        <div class="empty">
          <h2>No books found</h2>
          <p>
            @if (store.searchTerm().trim()) {
              Nothing matches “{{ store.searchTerm().trim() }}”@if (store.category() !== 'All') {
                in {{ store.category() }}
              }.
            } @else {
              There are no books in {{ store.category() }} right now.
            }
          </p>
          <button type="button" class="btn" (click)="store.resetFilters()">Clear search and filters</button>
        </div>
      }
    </section>
  `,
  styles: `
    .head {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
    }
    h1 {
      font-size: 1.5rem;
    }
    .count {
      color: var(--c-muted);
    }
    .controls {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      margin-bottom: 1.25rem;
    }
    .chips {
      display: flex;
      gap: 0.5rem;
      overflow-x: auto;
      padding-bottom: 0.25rem;
    }
    .chip {
      flex: none;
      min-height: 44px;
      padding: 0.4rem 1rem;
      border: 1px solid var(--c-border);
      border-radius: 999px;
      background: var(--c-surface);
      cursor: pointer;
    }
    .chip--active {
      background: var(--c-primary);
      border-color: var(--c-primary);
      color: #fff;
      font-weight: 600;
    }
    .sort {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .sort select {
      min-height: 44px;
      padding: 0.4rem 0.75rem;
      border: 1px solid var(--c-border);
      border-radius: 10px;
      background: var(--c-surface);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
      gap: 1rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .grid > li {
      display: flex;
    }
    .empty {
      display: grid;
      justify-items: center;
      gap: 0.75rem;
      padding: 3rem 1rem;
      border: 2px dashed var(--c-border);
      border-radius: var(--radius);
      text-align: center;
    }
    .empty p {
      color: var(--c-muted);
    }
    @media (min-width: 720px) {
      .controls {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
    }
  `,
})
export class BookListComponent {
  protected readonly store = inject(BookstoreService);
  protected readonly categories: readonly CategoryFilter[] = CATEGORIES;
  protected readonly sortOptions = SORT_OPTIONS;

  protected onSort(event: Event): void {
    this.store.setSort((event.target as HTMLSelectElement).value as SortKey);
  }
}
