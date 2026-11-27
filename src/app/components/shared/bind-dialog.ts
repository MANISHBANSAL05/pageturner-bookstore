import { ElementRef, Signal, effect } from '@angular/core';

/**
 * Keeps a native <dialog> in sync with an `open` signal.
 * Using showModal() gives us a focus trap, Esc-to-close, inert background
 * and focus restoration to the trigger element for free.
 * Must be called from an injection context (constructor / field initialiser).
 */
export function bindDialog(dialog: Signal<ElementRef<HTMLDialogElement>>, open: Signal<boolean>): void {
  effect(() => {
    const el = dialog().nativeElement;
    if (open() && !el.open) {
      el.showModal();
    } else if (!open() && el.open) {
      el.close();
    }
  });
}

/** True when a click landed on the dialog's backdrop rather than its content. */
export function isBackdropClick(event: MouseEvent, dialog: HTMLDialogElement): boolean {
  return event.target === dialog;
}
