export type Role = 'admin' | 'customer';

export interface User {
  id: string;
  role: Role;
  name: string;
  phone: string;
  email?: string;
  whatsapp_number?: string;
  restaurant_name?: string;
  address_line?: string;
  pincode?: string;
  created_at: string;
  telegram_notifications?: boolean;
  telegram_chat_id?: string;
  preferred_notification_channel?: 'email' | 'telegram' | 'both';
  // Block & Fraud Prevention Attributes
  is_blocked?: boolean;
  blocked_reason?: string;
  blocked_at?: string;
  unblock_request_status?: 'pending' | 'approved' | 'rejected' | 'none';
  unblock_request_reason?: string;
  unblock_requested_at?: string;
}

export interface UnblockRequest {
  id: string;
  user_id: string;
  user_email: string;
  user_phone: string;
  user_name: string;
  restaurant_name?: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
  admin_notes?: string;
}

export type OrderStatus = 'Pending' | 'Processing' | 'Label-Approval-Pending' | 'Printing' | 'Shipped' | 'Delivered';
export type BottleSize = '250ml' | '300ml' | '500ml' | '1L' | '2L';
export const IN_STOCK_BOTTLE_SIZES: BottleSize[] = ['500ml', '1L'];
export const OUT_OF_STOCK_BOTTLE_SIZES: BottleSize[] = ['250ml', '300ml', '2L'];

export const ADMIN_EMAILS = [
  'gnyaneshwarmethre1100@gmail.com',
  'dattatrimethre9449@gmail.com',
  'admin@mmsolution.com',
] as const;

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (ADMIN_EMAILS as readonly string[]).includes(normalized);
}

export function sanitizeBottleSize(size?: string | null): BottleSize {
  if (size && IN_STOCK_BOTTLE_SIZES.includes(size as BottleSize)) {
    return size as BottleSize;
  }
  return '500ml';
}

export function validateIndianPhone(phone?: string | null): boolean {
  if (!phone) return false;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return /^[6-9]\d{9}$/.test(digits);
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return /^[6-9]\d{9}$/.test(digits.slice(2));
  }
  // Support comma/slash separated multiple numbers where at least one is a valid 10-digit Indian mobile number
  return /(?:^|\D)(?:91)?[6-9]\d{9}(?:\D|$)/.test(phone);
}

export interface OrderItem {
  id?: string;
  bottle_size: BottleSize;
  quantity: number;
  boxes?: number;
}

export interface Order {
  id: string; // Document ID
  order_id: string; // Friendly ID
  user_id: string | null;
  status: OrderStatus;
  total_amount: number;
  boxes?: number;
  payment_method: string;
  payment_status: string;
  items: OrderItem[];
  required_date: string;
  created_at: any;
  customer_details?: {
    name: string;
    phone: string;
    email?: string;
    restaurant_name: string;
    address: string;
    pincode: string;
    login_email?: string;
    login_phone?: string;
  };
  branding?: {
    type: string;
    require_approval: boolean;
    approval_status?: string;
  };
  label_details?: {
    name?: string;
    logoText?: string;
    tagline?: string;
    phone?: string;
    address?: string;
    instagram?: string;
    themeId?: string;
    capColor?: string;
  } | null;
  syncedToCloud?: boolean;
}

export interface LabelDesign {
  id: string;
  order_id: string;
  branding_type: 'Custom' | 'Specific' | 'Any';
  customer_asset_url?: string;
  admin_mockup_url?: string;
  approval_status: 'Pending' | 'Approved' | 'Needs-Revision';
  require_approval: boolean;
}

export interface OurWorkPhoto {
  id: string;
  url: string;
  title: string;
  type: string;
  bottles: string;
  location?: string;
  description?: string;
  created_at: string;
  created_by?: string;
}

export interface StatementBill {
  id: string;
  invoiceNumber: string;
  date: string;
  customerName: string;
  amount: number;
  boxes: number;
  paymentMethod: string;
  paymentStatus: string;
  itemDescription: string;
  statementPeriod?: string;
}

