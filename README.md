# Pageturner — Angular Bookstore

A responsive, accessible eCommerce bookstore front-end built with **Angular 18 standalone components** and **Signals**. There is no backend: the catalogue is a typed in-memory dataset, and checkout is simulated.

## Features

- 12 books across Fiction, Technology, Business and Design, priced in INR (`en-IN` digit grouping).
- Search by title or author, category chips, and 5 sort options. All are `computed()` signals.
- Cart drawer with quantity controls, stock capping, free-shipping rule and totals.
- Reactive, typed, validated checkout form (Indian mobile and PIN formats) with an order confirmation step.
- Empty states (no results, empty cart), plus low-stock and out-of-stock states.
- Mobile-first layout, semantic HTML, ARIA labels, live-region announcements, skip link and keyboard support.

## Setup

```bash
npm install
npm start        # same as: ng serve  -> http://localhost:4200
npm run build    # production build
```

Requires Node 18.19+ (developed on Node 22) and npm.

## Project structure

```
src/app/
├── models/book.model.ts            # Book, CartItem, SortOption, CheckoutFormData (+ helpers). No `any`.
├── data/books.data.ts              # 12 seed books (readonly)
├── services/bookstore.service.ts   # Single source of truth (signals + computed)
├── components/
│   ├── navbar/                     # brand, search, cart button + badge
│   ├── book-list/                  # category chips, sort, grid, empty state
│   ├── book-card/                  # presentational card, availability states
│   ├── cart-drawer/                # native <dialog> side drawer
│   ├── checkout-modal/             # native <dialog> + typed reactive form
│   └── shared/bind-dialog.ts       # signal <-> <dialog> sync helper
├── app.component.ts                # shell, skip link, global aria-live region
└── app.config.ts                   # en-IN locale
```

## Architecture notes

- **One service owns all state.** `BookstoreService` holds private writable signals (`_books`, `_cart`, `_searchTerm`, `_category`, `_sort`, plus UI flags). Components only see `asReadonly()` views and call intent-named methods.
- **Everything derived is `computed()`.** `filteredBooks` (search → category → sort), `resultCount`, `cartCount`, `subtotal`, `shipping` and `totalPayable` are never stored, so they can't drift out of sync.
- **Immutable updates.** Cart writes use `update()` with `map`, `filter` and spread, never in-place mutation. Models are `readonly`.
- **Components are `OnPush` and mostly presentational.** `BookCardComponent` takes a signal `input.required<Book>()` and derives its state with `computed()`.
- **Native `<dialog>` + `showModal()`** for the drawer and checkout. This gives a focus trap, Esc to close, an inert background and focus restoration to the trigger, with no CDK dependency. `bindDialog()` syncs it to a signal.
- **Typed forms.** `FormGroup<CheckoutForm>` is derived from `CheckoutFormData`, so form values and the model can't diverge.
- **No images or network.** Covers are generated from a per-book hue (CSS gradient), which keeps the app self-contained and fast.

## Trade-offs and edge cases handled

| Area | Decision |
| --- | --- |
| `updateQuantity` | `< 1` (or `NaN`) removes the item. Values above stock are capped at stock. Decimals are floored. |
| `addToCart` | Rejects out-of-stock books and refuses to exceed stock. Both cases announce a message via the aria-live region. |
| Add button | Disabled and relabelled ("Unavailable" or "Max in cart"). The `+` button in the drawer is disabled at max. |
| Sorting | `filter()` returns a new array, so in-place `sort()` never mutates source state. Rating ties break on rating count. |
| Search | Case-insensitive, trimmed. The empty state names the active query and category and offers a reset. |
| Money | Whole-rupee integers, so no floating-point rounding. Shipping is ₹49 below ₹999 and free above. |
| Checkout | Validates on submit, focuses the first invalid field, and shows errors linked via `aria-describedby`. Stock is re-checked in `placeOrder`, and the user sees an alert if it changed. |
| Stock after order | A successful order decrements stock, so sold-out books flip to the out-of-stock state immediately. |
| Cart item snapshots | A cart line stores the `Book` it was added with. This is fine for a static catalogue. With a live API, I'd store `bookId` and join against the catalogue. |
| Persistence | Not implemented. The cart resets on reload. `localStorage` could be added with an `effect()`. |
| Payments | Simulated. No card data is collected, and the payment method is a selection only. |
| Tests | No unit tests are included. The service is written as pure signal logic, so it's easy to test with `TestBed`. |

## How IBM Bob was used (agentic pair + human review)

Bob worked as a pair-programming agent inside the repo, and a human engineer reviewed each stage.

1. **Discovery.** Bob inspected the workspace first (`package.json`, `angular.json`, `tsconfig`, existing `src/`). It found Angular 18 and a leftover task-manager scaffold, and removed that dead code instead of building around it.
2. **Contract first.** Bob drafted the models, then the data and service, so the components had a stable, typed API. The human reviewed the stock-capping and removal semantics before the UI was built.
3. **Implementation.** Bob generated the standalone components against that contract. After the first pass it revised the design, for example adding the aria-live `notice` signal and a shared `bindDialog` helper.
4. **Verification.** Bob ran `ng build` in development and production. Strict TypeScript and `strictTemplates` are on, and the production build passes with no warnings.
5. **Human review checklist.** Business rules (shipping threshold, stock decrement), accessibility behaviour (keyboard, focus, screen-reader announcements) and the trade-offs above should be confirmed by a person. Manual checks are still needed for screen readers and real devices, because the build can't validate those.
