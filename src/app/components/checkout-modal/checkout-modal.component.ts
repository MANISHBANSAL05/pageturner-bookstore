import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CheckoutFormData, PaymentMethod } from '../../models/book.model';
import { BookstoreService } from '../../services/bookstore.service';
import { bindDialog, isBackdropClick } from '../shared/bind-dialog';

type CheckoutForm = { [K in keyof CheckoutFormData]: FormControl<CheckoutFormData[K]> };
type TextField = Exclude<keyof CheckoutFormData, 'paymentMethod'>;

interface FieldConfig {
  readonly name: TextField;
  readonly label: string;
  readonly type: 'text' | 'email' | 'tel';
  readonly autocomplete: string;
  readonly inputmode: 'text' | 'email' | 'numeric' | 'tel';
  readonly hint?: string;
}

const ERROR_MESSAGES: Readonly<Record<TextField, Readonly<Record<string, string>>>> = {
  fullName: { required: 'Enter your full name.', minlength: 'Name must be at least 2 characters.' },
  email: { required: 'Enter your email address.', email: 'Enter a valid email, like name@example.com.' },
  phone: { required: 'Enter your mobile number.', pattern: 'Enter a 10-digit Indian mobile number starting with 6–9.' },
  address: { required: 'Enter your delivery address.', minlength: 'Address must be at least 10 characters.' },
  city: { required: 'Enter your city.', minlength: 'City must be at least 2 characters.' },
  pincode: { required: 'Enter your PIN code.', pattern: 'Enter a valid 6-digit PIN code.' },
};

@Component({
  selector: 'app-checkout-modal',
  standalone: true,
  imports: [ReactiveFormsModule, CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dlg
      class="modal"
      aria-labelledby="checkout-title"
      (close)="onClosed()"
      (click)="onBackdrop($event)"
    >
      <div class="panel">
        @if (store.receipt(); as receipt) {
          <div class="done" role="status">
            <h2 id="checkout-title" tabindex="-1">Order placed</h2>
            <p>
              Thank you, <strong>{{ receipt.customerName }}</strong>. Your order
              <strong>{{ receipt.orderId }}</strong> ({{ receipt.itemCount }}
              {{ receipt.itemCount === 1 ? 'item' : 'items' }}) totalling
              <strong>{{ receipt.totalPaid | currency: 'INR' : 'symbol' : '1.0-0' }}</strong> is confirmed.
            </p>
            <button type="button" class="btn" (click)="store.closeCheckout()">Continue shopping</button>
          </div>
        } @else {
          <header class="head">
            <h2 id="checkout-title">Checkout</h2>
            <button type="button" class="close" aria-label="Close checkout" (click)="store.closeCheckout()">
              <span aria-hidden="true">×</span>
            </button>
          </header>

          <form class="form" [formGroup]="form" (ngSubmit)="submit()" novalidate>
            @if (submitError()) {
              <p class="alert" role="alert">{{ submitError() }}</p>
            }

            @for (f of fields; track f.name) {
              <div class="field">
                <label [for]="'f-' + f.name">{{ f.label }}</label>
                @if (f.name === 'address') {
                  <textarea
                    [id]="'f-' + f.name"
                    [formControlName]="f.name"
                    rows="3"
                    [attr.autocomplete]="f.autocomplete"
                    [attr.aria-invalid]="showError(f.name)"
                    [attr.aria-describedby]="showError(f.name) ? 'e-' + f.name : null"
                    aria-required="true"
                  ></textarea>
                } @else {
                  <input
                    [id]="'f-' + f.name"
                    [type]="f.type"
                    [formControlName]="f.name"
                    [attr.autocomplete]="f.autocomplete"
                    [attr.inputmode]="f.inputmode"
                    [attr.aria-invalid]="showError(f.name)"
                    [attr.aria-describedby]="showError(f.name) ? 'e-' + f.name : null"
                    aria-required="true"
                  />
                }
                @if (showError(f.name)) {
                  <p class="error" [id]="'e-' + f.name">{{ errorMessage(f.name) }}</p>
                }
              </div>
            }

            <fieldset class="field pay">
              <legend>Payment method</legend>
              @for (p of paymentOptions; track p.value) {
                <label class="radio">
                  <input type="radio" formControlName="paymentMethod" [value]="p.value" />
                  {{ p.label }}
                </label>
              }
            </fieldset>

            <dl class="totals">
              <div>
                <dt>Subtotal</dt>
                <dd>{{ store.subtotal() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd>
              </div>
              <div>
                <dt>Shipping</dt>
                <dd>{{ store.shipping() === 0 ? 'Free' : (store.shipping() | currency: 'INR' : 'symbol' : '1.0-0') }}</dd>
              </div>
              <div class="grand">
                <dt>Total payable</dt>
                <dd>{{ store.totalPayable() | currency: 'INR' : 'symbol' : '1.0-0' }}</dd>
              </div>
            </dl>

            <button type="submit" class="btn btn--block" [disabled]="store.cart().length === 0">
              Place order · {{ store.totalPayable() | currency: 'INR' : 'symbol' : '1.0-0' }}
            </button>
          </form>
        }
      </div>
    </dialog>
  `,
  styles: `
    .modal {
      width: min(100% - 1rem, 520px);
      max-height: calc(100dvh - 1rem);
      margin: auto;
      border-radius: var(--radius);
      background: var(--c-surface);
    }
    .panel {
      padding: 1rem;
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 0.75rem;
    }
    h2 {
      font-size: 1.25rem;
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
    .form {
      display: grid;
      gap: 0.9rem;
    }
    .field {
      display: grid;
      gap: 0.3rem;
      margin: 0;
      padding: 0;
      border: 0;
    }
    label,
    legend {
      font-weight: 600;
      font-size: 0.9rem;
    }
    input:not([type='radio']),
    textarea {
      width: 100%;
      min-height: 44px;
      padding: 0.5rem 0.75rem;
      border: 1px solid #8b93a3;
      border-radius: 10px;
      background: #fff;
    }
    input[aria-invalid='true'],
    textarea[aria-invalid='true'] {
      border-color: var(--c-danger);
      background: var(--c-danger-bg);
    }
    .error {
      color: var(--c-danger);
      font-size: 0.85rem;
    }
    .alert {
      padding: 0.6rem 0.75rem;
      border-radius: 10px;
      background: var(--c-danger-bg);
      color: var(--c-danger);
    }
    .pay {
      gap: 0.4rem;
    }
    .radio {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      min-height: 44px;
      font-weight: 400;
      font-size: 1rem;
    }
    .radio input {
      width: 20px;
      height: 20px;
    }
    .totals {
      display: grid;
      gap: 0.3rem;
      margin: 0;
      padding: 0.75rem 0;
      border-top: 1px solid var(--c-border);
    }
    .totals div {
      display: flex;
      justify-content: space-between;
    }
    .totals dt,
    .totals dd {
      margin: 0;
    }
    .grand {
      font-size: 1.15rem;
      font-weight: 700;
    }
    .done {
      display: grid;
      gap: 0.9rem;
      justify-items: start;
      padding: 0.5rem 0;
    }
    .done h2:focus {
      outline: none;
    }
  `,
})
export class CheckoutModalComponent {
  protected readonly store = inject(BookstoreService);
  private readonly fb = inject(NonNullableFormBuilder);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  protected readonly submitError = signal('');

  protected readonly fields: readonly FieldConfig[] = [
    { name: 'fullName', label: 'Full name', type: 'text', autocomplete: 'name', inputmode: 'text' },
    { name: 'email', label: 'Email', type: 'email', autocomplete: 'email', inputmode: 'email' },
    { name: 'phone', label: 'Mobile number', type: 'tel', autocomplete: 'tel-national', inputmode: 'tel' },
    { name: 'address', label: 'Delivery address', type: 'text', autocomplete: 'street-address', inputmode: 'text' },
    { name: 'city', label: 'City', type: 'text', autocomplete: 'address-level2', inputmode: 'text' },
    { name: 'pincode', label: 'PIN code', type: 'text', autocomplete: 'postal-code', inputmode: 'numeric' },
  ];

  protected readonly paymentOptions: readonly { value: PaymentMethod; label: string }[] = [
    { value: 'upi', label: 'UPI' },
    { value: 'card', label: 'Credit / debit card' },
    { value: 'cod', label: 'Cash on delivery' },
  ];

  protected readonly form: FormGroup<CheckoutForm> = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    address: ['', [Validators.required, Validators.minLength(10)]],
    city: ['', [Validators.required, Validators.minLength(2)]],
    pincode: ['', [Validators.required, Validators.pattern(/^[1-9]\d{5}$/)]],
    paymentMethod: this.fb.control<PaymentMethod>('upi'),
  });

  constructor() {
    bindDialog(this.dialog, this.store.checkoutOpen);
  }

  protected showError(name: TextField): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  protected errorMessage(name: TextField): string {
    const errors = this.form.controls[name].errors;
    if (!errors) return '';
    const key = Object.keys(errors)[0] ?? '';
    return ERROR_MESSAGES[name][key] ?? 'This value is not valid.';
  }

  protected submit(): void {
    this.submitError.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const firstInvalid = this.fields.find((f) => this.form.controls[f.name].invalid);
      if (firstInvalid) {
        this.dialog().nativeElement.querySelector<HTMLElement>(`#f-${firstInvalid.name}`)?.focus();
      }
      return;
    }

    const receipt = this.store.placeOrder(this.form.getRawValue());
    if (!receipt) {
      this.submitError.set('Some items are no longer available in the quantity requested. Please review your cart.');
      return;
    }
    this.form.reset();
    // Move focus to the confirmation heading once it renders.
    queueMicrotask(() => setTimeout(() => this.dialog().nativeElement.querySelector<HTMLElement>('#checkout-title')?.focus()));
  }

  protected onBackdrop(event: MouseEvent): void {
    if (isBackdropClick(event, this.dialog().nativeElement)) this.store.closeCheckout();
  }

  protected onClosed(): void {
    this.submitError.set('');
    this.store.closeCheckout();
  }
}
