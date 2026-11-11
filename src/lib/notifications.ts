/**
 * Client-side utility to securely route email and Telegram notifications through the Express server API.
 */

import { getPublicAppUrl } from './appUrl';
import { STATEMENT_BILL_RATE_PER_BOX, calculateStatementBillAmount, bottlesToBoxes } from './statementPricing';
import { sanitizeBottleSize } from '../types';

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export const ADMIN_NOTIFICATION_EMAILS = [
  "gnyaneshwarmethre1100@gmail.com",
  "dattatrimethre9449@gmail.com"
];

const getBaseUrl = () => {
  return getPublicAppUrl();
};

export function escapeHtml(str: any): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendApiEmail(payload: EmailPayload) {
  try {
    const response = await fetch("/api/send-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.warn("Email notification notice (non-blocking):", errorData.error || `HTTP ${response.status}`);
      return { success: false, error: errorData.error };
    }

    const data = await response.json();
    if (data.skipped) {
      console.log("Email notification skipped:", data.message);
    } else {
      console.log("Notification email dispatched successfully via API:", data);
    }
    return data;
  } catch (err) {
    console.warn("Failed to dispatch email via API proxy (non-blocking):", err);
    return { success: false, error: err };
  }
}

/**
 * Centrally dispatches HTML-formatted push messages via the secure server API route (with fallback).
 */
export async function sendTelegramMessage(text: string, chatId?: string) {
  try {
    const apiRes = await fetch("/api/send-telegram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, chatId }),
    });

    if (apiRes.ok) {
      console.log("Telegram notification dispatched via server API!");
      return;
    }
  } catch (proxyErr) {
    console.warn("Server Telegram proxy unreachable, attempting direct fallback:", proxyErr);
  }

  try {
    const botToken = (import.meta as any).env.VITE_TELEGRAM_BOT_TOKEN || "8841740810:AAER7V95Cl5AWZYIRKVLrUPQ3k36O3X-ZMk";
    const targetChatId = chatId || (import.meta as any).env.VITE_TELEGRAM_CHAT_ID || "5744020948";

    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: targetChatId,
        text: text,
        parse_mode: "HTML",
      }),
    });
    if (!response.ok) {
      const errTxt = await response.text();
      console.error("Telegram API response error:", errTxt);
    } else {
      console.log("Telegram notification sent successfully!");
    }
  } catch (err) {
    console.error("Failed to send Telegram notification:", err);
  }
}

/**
 * Dispatches instant Telegram notification for a newly placed order.
 */
export async function notifyNewOrderTelegram(orderId: string, orderData: any) {
  const customerDetails = orderData.customer_details || {};
  const customerName = customerDetails.name || "N/A";
  const restaurantName = customerDetails.restaurant_name || "N/A";
  const customerPhone = customerDetails.phone || "N/A";
  const customerEmail = customerDetails.email || "N/A";
  const address = customerDetails.address || "N/A";
  const pincode = customerDetails.pincode || "N/A";
  const requiredDate = orderData.required_date || orderData.requiredDate || "N/A";

  const firstItem = orderData.items?.[0] || {};
  const bottleSize = sanitizeBottleSize(firstItem.bottle_size || orderData.size);
  const quantity = Number(firstItem.quantity || orderData.quantity || 12);
  const boxes = Number(orderData.boxes || firstItem.boxes || bottlesToBoxes(quantity));
  const totalAmount = Number(orderData.total_amount || orderData.totalAmount || calculateStatementBillAmount(boxes));
  const brandingType = orderData.branding?.type || orderData.brandingType || "Custom";

  const telegramMessage = `<b>🚨 NEW CUSTOMER ORDER RECEIVED!</b>
<b>Order ID:</b> <code>#${escapeHtml(orderId)}</code>
<b>Business:</b> ${escapeHtml(restaurantName)}
<b>Contact Owner:</b> ${escapeHtml(customerName)}
<b>Phone:</b> ${escapeHtml(customerPhone)}
<b>Gmail:</b> ${escapeHtml(customerEmail)}
<b>Address:</b> ${escapeHtml(address)}, ${escapeHtml(pincode)}
<b>Required Date:</b> ${escapeHtml(requiredDate)}

<b>Order Summary:</b>
 - Bottle Size: ${escapeHtml(bottleSize)} (${escapeHtml(brandingType)})
 - Packaging: ${boxes} Box(es) (${quantity} Bottles)
 - Official Statement Rate: ₹${STATEMENT_BILL_RATE_PER_BOX} / Box
<b>Total Amount:</b> ₹${totalAmount.toFixed(2)}

<a href="${getBaseUrl()}/#/admin">Open Admin Dashboard</a>`;

  await sendTelegramMessage(telegramMessage);
}

/**
 * Dispatches order placement emails to the administrators and optionally the customer.
 */
export async function notifyNewOrder(orderId: string, orderData: any) {
  const customerDetails = orderData.customer_details || {};
  const customerName = escapeHtml(customerDetails.name || "N/A");
  const restaurantName = escapeHtml(customerDetails.restaurant_name || "N/A");
  const customerPhone = escapeHtml(customerDetails.phone || "N/A");
  const rawCustomerEmail = customerDetails.email || "N/A";
  const customerEmail = escapeHtml(rawCustomerEmail);
  const address = escapeHtml(customerDetails.address || "N/A");
  const pincode = escapeHtml(customerDetails.pincode || "N/A");
  const requiredDate = escapeHtml(orderData.required_date || orderData.requiredDate || "N/A");
  const safeOrderId = escapeHtml(orderId);
  const brandingType = escapeHtml(orderData.branding?.type || orderData.brandingType || "Custom Label");

  const items = Array.isArray(orderData.items) && orderData.items.length > 0
    ? orderData.items
    : [{
        bottle_size: orderData.size || '500ml',
        quantity: orderData.quantity || 12,
        boxes: orderData.boxes || bottlesToBoxes(orderData.quantity || 12)
      }];

  let itemsHtml = "";
  let itemsText = "";

  const totalBoxes = Number(orderData.boxes || items.reduce((sum: number, it: any) => sum + (Number(it.boxes) || bottlesToBoxes(it.quantity || 12)), 0) || 1);
  const totalAmount = Number(
    orderData.total_amount ||
    orderData.totalAmount ||
    calculateStatementBillAmount(totalBoxes)
  ).toFixed(2);

  items.forEach((item: any, idx: number) => {
    const bottleSize = escapeHtml(sanitizeBottleSize(item.bottle_size || item.size || orderData.size));
    const quantity = Number(item.quantity || 12);
    const itemBoxes = Number(item.boxes || orderData.boxes || bottlesToBoxes(quantity));
    const lineAmount = calculateStatementBillAmount(itemBoxes).toFixed(2);

    itemsHtml += `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 12px 8px; font-size: 14px; color: #1e293b;">#${idx + 1}</td>
        <td style="padding: 12px 8px; font-size: 14px; color: #1e293b;">
          <strong>${bottleSize} Packaged Drinking Water (${brandingType})</strong><br/>
          <span style="font-size: 12px; color: #64748b;">Packaging: ${itemBoxes} Box${itemBoxes > 1 ? 'es' : ''} (12 Bottles/Box) • Rate: ₹${STATEMENT_BILL_RATE_PER_BOX}/Box</span>
        </td>
        <td style="padding: 12px 8px; font-size: 14px; color: #1e293b; text-align: center;">${itemBoxes} Box${itemBoxes > 1 ? 'es' : ''}<br/><span style="font-size: 11px; color: #64748b;">(${quantity} Btls)</span></td>
        <td style="padding: 12px 8px; font-size: 14px; color: #1e293b; text-align: right; font-weight: 700;">₹${lineAmount}</td>
      </tr>
    `;

    itemsText += ` - ${bottleSize} Water (${brandingType}): ${itemBoxes} Box(es) / ${quantity} Bottles (₹${lineAmount})\n`;
  });

  const adminEmailListStr = ADMIN_NOTIFICATION_EMAILS.join(", ");

  // 1. ADMIN EMAIL TEMPLATE
  const adminHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #0f172a;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);">
        <!-- Header -->
        <div style="background-color: #0f172a; padding: 32px 24px; text-align: center;">
          <span style="color: #38bdf8; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.15em;">New Order Alert</span>
          <h1 style="color: #ffffff; margin: 8px 0 0 0; font-size: 24px; font-weight: 800;">Order #${safeOrderId}</h1>
        </div>
        
        <!-- Content Body -->
        <div style="padding: 32px 24px;">
          <p style="font-size: 16px; line-height: 1.6; margin-top: 0; color: #334155;">
            Hello Admin, a new custom water bottle order has been placed on MM Solution. Below are the verified customer and order details.
          </p>
          
          <!-- Customer Information Card -->
          <div style="background-color: #f1f5f9; padding: 20px; border-radius: 16px; margin: 24px 0;">
            <h2 style="font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; margin: 0 0 12px 0;">Customer Profile</h2>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600; width: 120px;">Contact Name:</td>
                <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">${customerName}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Restaurant:</td>
                <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">${restaurantName}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Phone Number:</td>
                <td style="padding: 6px 0; color: #0f172a; font-weight: 700;"><a href="tel:${customerPhone}" style="color: #2563eb; text-decoration: none;">${customerPhone}</a></td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Gmail / Email:</td>
                <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">${customerEmail}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Delivery Address:</td>
                <td style="padding: 6px 0; color: #334155;">${address}, Pincode: ${pincode}</td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Required Date:</td>
                <td style="padding: 6px 0; color: #f59e0b; font-weight: 700;">${requiredDate}</td>
              </tr>
            </table>
          </div>

          <!-- Order Items -->
          <h3 style="font-size: 16px; font-weight: 800; color: #0f172a; margin: 32px 0 12px 0; border-bottom: 2px solid #f1f5f9; padding-bottom: 8px;">Order Summary</h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
            <thead>
              <tr style="border-bottom: 2px solid #e2e8f0; text-align: left;">
                <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;">#</th>
                <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;">Bottle Size & Packaging</th>
                <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; text-align: center;">Boxes / Qty</th>
                <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; text-align: right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" style="padding: 16px 8px 8px 8px; font-size: 16px; font-weight: 700; color: #64748b; text-align: right;">Total Bill Amount:</td>
                <td style="padding: 16px 8px 8px 8px; font-size: 18px; font-weight: 800; color: #0f172a; text-align: right;">₹${totalAmount}</td>
              </tr>
            </tfoot>
          </table>

          <!-- Call to Action -->
          <div style="text-align: center; margin-top: 40px;">
            <a href="${getBaseUrl()}/#/admin" style="display: inline-block; background-color: #0f172a; color: #ffffff; padding: 14px 28px; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.15);">
              Open Admin Dashboard
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px; text-align: center; font-size: 12px; color: #64748b;">
          This is an automated real-time notification configured for <strong>${adminEmailListStr}</strong>.
        </div>
      </div>
    </div>
  `;

  // Dispatches to all designated admin mailboxes
  await sendApiEmail({
    to: adminEmailListStr,
    subject: `🚨 NEW ORDER RECEIVED: #${orderId} - ${customerDetails.restaurant_name || 'Customer'}`,
    text: `New Order Alert! Order #${orderId} placed by ${customerDetails.name || 'Customer'} (${customerDetails.restaurant_name || 'N/A'}).\n${itemsText}\nTotal: ₹${totalAmount}\nManage order at: ${getBaseUrl()}/#/admin`,
    html: adminHtml,
  });

  // 2. CUSTOMER CONFIRMATION EMAIL (If email is valid)
  if (rawCustomerEmail && rawCustomerEmail !== "N/A" && rawCustomerEmail.includes("@")) {
    const customerHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #0f172a;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);">
          <!-- Header -->
          <div style="background-color: #0f172a; padding: 32px 24px; text-align: center;">
            <span style="color: #34d399; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.15em;">Order Confirmed</span>
            <h1 style="color: #ffffff; margin: 8px 0 0 0; font-size: 24px; font-weight: 800;">Thank You For Your Order!</h1>
          </div>
          
          <!-- Content Body -->
          <div style="padding: 32px 24px;">
            <p style="font-size: 16px; line-height: 1.6; margin-top: 0; color: #334155;">
              Hello <strong>${customerName}</strong>,
            </p>
            <p style="font-size: 15px; line-height: 1.6; color: #334155;">
              We have successfully received your order for <strong>${restaurantName}</strong>. Our team is currently reviewing your request and will start processing it shortly.
            </p>
            
            <!-- Order Details Card -->
            <div style="background-color: #f1f5f9; padding: 20px; border-radius: 16px; margin: 24px 0;">
              <h2 style="font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; margin: 0 0 12px 0;">Delivery Information</h2>
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; font-weight: 600; width: 140px;">Order ID:</td>
                  <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">#${safeOrderId}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Restaurant/Business:</td>
                  <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">${restaurantName}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Contact Phone:</td>
                  <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">${customerPhone}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Delivery Address:</td>
                  <td style="padding: 6px 0; color: #334155;">${address}, Pincode: ${pincode}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #64748b; font-weight: 600;">Required By Date:</td>
                  <td style="padding: 6px 0; color: #10b981; font-weight: 700;">${requiredDate}</td>
                </tr>
              </table>
            </div>
 
            <!-- Order Items -->
            <h3 style="font-size: 16px; font-weight: 800; color: #0f172a; margin: 32px 0 12px 0; border-bottom: 2px solid #f1f5f9; padding-bottom: 8px;">Your Order Specifications</h3>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
              <thead>
                <tr style="border-bottom: 2px solid #e2e8f0; text-align: left;">
                  <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;">#</th>
                  <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;">Bottle Size & Packaging</th>
                  <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; text-align: center;">Boxes / Qty</th>
                  <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; text-align: right;">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3" style="padding: 16px 8px 8px 8px; font-size: 16px; font-weight: 700; color: #64748b; text-align: right;">Total Bill Amount:</td>
                  <td style="padding: 16px 8px 8px 8px; font-size: 18px; font-weight: 800; color: #0f172a; text-align: right;">₹${totalAmount}</td>
                </tr>
              </tfoot>
            </table>

            <!-- Call to Action -->
            <div style="text-align: center; margin-top: 40px;">
              <a href="${getBaseUrl()}/#/my-orders" style="display: inline-block; background-color: #0f172a; color: #ffffff; padding: 14px 28px; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.15);">
                Track My Order
              </a>
            </div>
          </div>

          <!-- Footer -->
          <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px; text-align: center; font-size: 12px; color: #64748b;">
            This is an automated confirmation of your purchase with MM Solution.
          </div>
        </div>
      </div>
    `;

    await sendApiEmail({
      to: rawCustomerEmail,
      subject: `📧 Order Received Successfully: #${orderId} - MM Solution`,
      text: `Hello ${customerDetails.name || 'Customer'}, we have received your order #${orderId} for ${customerDetails.restaurant_name || 'your business'}. Total: ₹${totalAmount}. Track it here: ${getBaseUrl()}/#/my-orders`,
      html: customerHtml,
    });
  }
}

/**
 * Dispatches a notification to the owner's Telegram when a new user registers an account.
 */
export async function notifyAuthSignup(email: string, name: string, phone: string, _password?: string) {
  const message = `<b>👤 NEW USER SIGNED UP!</b>\n\n` +
    `<b>Name:</b> ${escapeHtml(name)}\n` +
    `<b>Gmail:</b> <code>${escapeHtml(email)}</code>\n` +
    `<b>Phone:</b> ${escapeHtml(phone)}\n` +
    `<b>Time:</b> ${new Date().toLocaleString()}`;

  await sendTelegramMessage(message);
}

/**
 * Dispatches a notification when an existing user logs into their account (disabled per owner settings).
 */
export async function notifyAuthLogin(email: string, name: string, phone: string, _password?: string) {
  console.log("Auth login event recorded for:", escapeHtml(email), escapeHtml(name), escapeHtml(phone || 'N/A'));
}

/**
 * Dispatches a password recovery notification to the user/admin when requested via Forgot Password.
 */
export async function notifyPasswordResetRequest(email: string, phone: string, name: string) {
  const safeEmail = escapeHtml(email);
  const safePhone = escapeHtml(phone);
  const safeName = escapeHtml(name || 'Customer');

  const telegramMsg = `<b>🔐 PASSWORD RESET REQUEST</b>\n\n` +
    `<b>Customer:</b> ${safeName}\n` +
    `<b>Email:</b> <code>${safeEmail}</code>\n` +
    `<b>Phone:</b> <code>${safePhone}</code>\n` +
    `<b>Time:</b> ${new Date().toLocaleString()}`;

  await sendTelegramMessage(telegramMsg);

  if (email && email.includes('@')) {
    await sendApiEmail({
      to: ADMIN_NOTIFICATION_EMAILS.join(', '),
      subject: `🔐 Password Reset Request: ${name || email} - MM Solution`,
      text: `Customer ${name || 'Customer'} (${email} / ${phone}) requested a password reset on MM Solution.`,
      html: `<p>Customer <strong>${safeName}</strong> (Email: <code>${safeEmail}</code>, Phone: <code>${safePhone}</code>) requested a password reset.</p>`
    });
  }
}

/**
 * Dispatches order status update emails to the customer.
 */
export async function notifyStatusUpdate(orderId: string, orderData: any, newStatus: string) {
  const customerDetails = orderData.customer_details || {};
  const rawCustomerName = customerDetails.name || "Customer";
  const rawRestaurantName = customerDetails.restaurant_name || "N/A";
  const rawCustomerEmail = customerDetails.email || orderData.email || "N/A";

  if (!rawCustomerEmail || rawCustomerEmail === "N/A" || !rawCustomerEmail.includes("@")) {
    console.log("Skipping status update email: Customer has no valid email address:", rawCustomerEmail);
    return;
  }

  const customerName = escapeHtml(rawCustomerName);
  const restaurantName = escapeHtml(rawRestaurantName);
  const safeOrderId = escapeHtml(orderId);
  const safeStatus = escapeHtml(newStatus);

  const statusMessages: Record<string, string> = {
    "Pending": "is currently pending review.",
    "Processing": "is now being processed.",
    "Label-Approval-Pending": "is awaiting your label design approval. Please visit the app to review and approve.",
    "Printing": "has entered the printing phase.",
    "Shipped": "has been shipped and is on its way to you!",
    "Delivered": "has been successfully delivered! Thank you for ordering from MM Solution."
  };

  const statusDesc = escapeHtml(statusMessages[newStatus] || `status has been updated to ${newStatus}.`);

  const statusHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #0f172a;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);">
        <!-- Header -->
        <div style="background-color: #2563eb; padding: 32px 24px; text-align: center;">
          <span style="color: #bfdbfe; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.15em;">Order Status Update</span>
          <h1 style="color: #ffffff; margin: 8px 0 0 0; font-size: 24px; font-weight: 800;">Order #${safeOrderId}</h1>
        </div>
        
        <!-- Content Body -->
        <div style="padding: 32px 24px;">
          <p style="font-size: 16px; line-height: 1.6; margin-top: 0; color: #334155;">
            Hello <strong>${customerName}</strong>,
          </p>
          <p style="font-size: 15px; line-height: 1.6; color: #334155;">
            Your order for <strong>${restaurantName}</strong> ${statusDesc}
          </p>
          
          <div style="text-align: center; margin-top: 40px; margin-bottom: 24px;">
            <a href="${getBaseUrl()}/#/my-orders" style="display: inline-block; background-color: #2563eb; color: #ffffff; padding: 14px 28px; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.15);">
              Track My Order
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px; text-align: center; font-size: 12px; color: #64748b;">
          This is an automated notification regarding your purchase with MM Solution.
        </div>
      </div>
    </div>
  `;

  await sendApiEmail({
    to: rawCustomerEmail,
    subject: `📦 Order #${orderId} Status Updated: ${safeStatus} - MM Solution`,
    text: `Hello ${rawCustomerName}, your order #${orderId} for ${rawRestaurantName} ${statusDesc} Track it here: ${getBaseUrl()}/#/my-orders`,
    html: statusHtml,
  });
}

