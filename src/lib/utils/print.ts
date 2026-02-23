/**
 * Trigger print for a receipt element.
 * Uses the browser print dialog targeting the .print-area styled element.
 */
export function printReceipt(): void {
  window.print();
}
