import { StatementBill, Order } from '../types';
import { BOTTLES_PER_BOX } from '../lib/statementPricing';
import {getFunctions,httpsCallable} from "firebase/functions";

export const STATEMENT_PERIOD_SEPT_OCT_2026 = '2026-09-03_2026-10-30';
export const STATEMENT_PERIOD_AUG_SEPT_2026 = '2026-08-27_2026-09-02';

export const STATEMENT_BILLS: StatementBill[] = [];
export async function loadBills(){
  const result = await httpsCallable<void,StatementBill[]>(getFunctions(),"statementBills")()
  STATEMENT_BILLS.splice(0,STATEMENT_BILLS.length,...result.data)
}

/**
 * Calculates box count from a credited amount using the N*100 - 0.01 pricing rule:
 * 1 Box = ₹99.99, 2 Boxes = ₹199.99, 3 Boxes = ₹299.99, 10 Boxes = ₹999.99, etc.
 */
export const calculateBoxQuantity = (amount: number): number => {
  return Math.max(1, Math.round((amount + 0.01) / 100));
};

export const getStatementBillsByPeriod = (period: 'all' | string = 'all'): StatementBill[] => {
  if (period === 'all') return STATEMENT_BILLS;
  return STATEMENT_BILLS.filter((b) => b.statementPeriod === period);
};

export const getStatementBillsStats = (bills: StatementBill[] = STATEMENT_BILLS) => {
  const totalBills = bills.length;
  const totalAmount = bills.reduce((sum, b) => sum + b.amount, 0);
  const totalBoxes = bills.reduce((sum, b) => sum + b.boxes, 0);
  const firstDate = bills[0]?.date || '03-09-2026';
  const lastDate = bills[bills.length - 1]?.date || '30-10-2026';
  return {
    totalBills,
    totalAmount: Number(totalAmount.toFixed(2)),
    totalBoxes,
    dateRange: `${firstDate} to ${lastDate}`
  };
};

/**
 * Converts every credited statement bill into an Admin Dashboard order.
 * Strict Privacy Rule: Never includes phone numbers, Gmail/email addresses,
 * or personal account identifiers.
 */
export const convertStatementBillsToOrders = (): Order[] => {
  // Newest statement bills appear first in Admin Dashboard Order Management
  return [...STATEMENT_BILLS].reverse().map((bill) => ({
    id: bill.id,
    order_id: bill.invoiceNumber.replace('MM-BILL-', ''),
    user_id: null,
    status: 'Delivered',
    total_amount: bill.amount,
    boxes: bill.boxes,
    payment_method: 'UPI Credited',
    payment_status: 'Paid',
    items: [
      {
        id: `item_${bill.id}`,
        bottle_size: '500ml',
        quantity: bill.boxes * BOTTLES_PER_BOX,
        boxes: bill.boxes
      }
    ],
    required_date: bill.date,
    created_at: bill.date,
    customer_details: {
      name: bill.customerName,
      phone: '', // Strict privacy: no phone numbers
      email: '', // Strict privacy: no email/gmail
      restaurant_name: bill.customerName,
      address: '',
      pincode: ''
    },
    branding: {
      type: `${bill.boxes} Box${bill.boxes > 1 ? 'es' : ''} Supply`,
      require_approval: false,
      approval_status: 'Approved'
    },
    label_details: null,
    syncedToCloud: true
  }));
};
