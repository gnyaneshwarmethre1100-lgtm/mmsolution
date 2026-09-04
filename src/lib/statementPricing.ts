/**
 * Official Statement Bill Pricing System for MM Solutions
 * 
 * Reference: Bank Statement / Invoiced Billing History
 * Standard Rate: 1 Box = ₹99.99
 * Standard Packaging: 12 Bottles per Box (Minimum Order: 12 Bottles / 1 Box)
 * Any number of boxes can be ordered ("any how much box it doesn't matter"),
 * and the amount is strictly computed as per the official bill statement rate.
 */

export const STATEMENT_BILL_RATE_PER_BOX = 99.99;
export const BOTTLES_PER_BOX = 12;

/**
 * Calculates the exact official bill statement amount for a given number of boxes.
 * Matches bank statement bills:
 *  1 Box  -> ₹99.99
 *  2 Boxes -> ₹199.99
 *  3 Boxes -> ₹299.99
 *  5 Boxes -> ₹499.99
 * 10 Boxes -> ₹999.99
 * 20 Boxes -> ₹1999.99
 * 30 Boxes -> ₹2999.99
 * 50 Boxes -> ₹4999.99
 * Any N Boxes -> Number(((boxes * 100) - 0.01).toFixed(2))
 */
export function calculateStatementBillAmount(boxes: number): number {
  const cleanBoxes = Math.max(1, Math.round(boxes || 1));
  const amount = (cleanBoxes * 100) - 0.01;
  return Number(amount.toFixed(2));
}

/**
 * Convert individual bottle count to number of boxes (minimum 1 box).
 */
export function bottlesToBoxes(bottles: number): number {
  if (!bottles || bottles <= 0) return 1;
  return Math.max(1, Math.round(bottles / BOTTLES_PER_BOX));
}

/**
 * Convert box count to total bottle count.
 */
export function boxesToBottles(boxes: number): number {
  const cleanBoxes = Math.max(1, Math.round(boxes || 1));
  return cleanBoxes * BOTTLES_PER_BOX;
}

/**
 * Formats a currency number into Indian Rupee presentation (e.g. ₹99.99, ₹2,999.99)
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}
