/**
 * Client-side utility to securely route email notifications through the local Express server API.
 * This completely bypasses Cloud Functions deployment errors.
 */

import { getPublicAppUrl } from './appUrl';

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

const ADMIN_EMAIL = "dattatrimethre9449@gmail.com";

const getBaseUrl = () => {
  return getPublicAppUrl();
};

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
 * Dispatches order placement emails to the admin and optionally the customer.
 */
export async function notifyNewOrder(orderId: string, orderData: any) {
  const customerDetails = orderData.customer_details || {};
  const customerName = customerDetails.name || "N/A";
  const restaurantName = customerDetails.restaurant_name || "N/A";
  const customerPhone = customerDetails.phone || "N/A";
  const customerEmail = customerDetails.email || "N/A";
  const address = customerDetails.address || "N/A";
  const pincode = customerDetails.pincode || "N/A";
  const requiredDate = orderData.required_date || orderData.requiredDate || "N/A";

  const items = orderData.items || [];
  let itemsHtml = "";
  let itemsText = "";

  items.forEach((item: any, idx: number) => {
    const paperType = item.paper_type || item.paperType || "Premium";
    const thickness = item.thickness || "N/A";
    const lamination = item.lamination || "None";
    const quantity = item.quantity || 0;
    const price = item.price || 0;

    itemsHtml += `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 12px 8px; font-size: 14px; color: #1e293b;">#${idx + 1}</td>
        <td style="padding: 12px 8px; font-size: 14px; color: #1e293b;">
          <strong>${paperType} Paper</strong><br/>
          <span style="font-size: 12px; color: #64748b;">Thickness: ${thickness} | Lamination: ${lamination}</span>
        </td>
        <td style="padding: 12px 8px; font-size: 14px; color: #1e293b; text-align: center;">${quantity}</td>
        <td style="padding: 12px 8px; font-size: 14px; color: #1e293b; text-align: right;">₹${price}</td>
      </tr>
    `;

    itemsText += ` - ${paperType} (${thickness}, ${lamination}) x${quantity} (₹${price})\n`;
  });

  const totalAmount = orderData.total_amount || orderData.totalAmount || items.reduce((sum: number, item: any) => sum + (item.price || 0), 0) || (orderData.boxes ? ((orderData.boxes * 100) - 0.01) : 0);

  // 1. ADMIN EMAIL TEMPLATE
  const adminHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #0f172a;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);">
        <!-- Header -->
        <div style="background-color: #0f172a; padding: 32px 24px; text-align: center;">
          <span style="color: #38bdf8; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.15em;">New Order Alert</span>
          <h1 style="color: #ffffff; margin: 8px 0 0 0; font-size: 24px; font-weight: 800;">Order #${orderId}</h1>
        </div>
        
        <!-- Content Body -->
        <div style="padding: 32px 24px;">
          <p style="font-size: 16px; line-height: 1.6; margin-top: 0; color: #334155;">
            Hello Admin, a new premium customer order has been placed on your website. Below are the customer and order details.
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
                <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;">Specification</th>
                <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; text-align: center;">Qty</th>
                <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; text-align: right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml || `
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 12px 8px; font-size: 14px; color: #1e293b;">1</td>
                  <td style="padding: 12px 8px; font-size: 14px; color: #1e293b;">
                    <strong>Bottles / Custom Label</strong><br/>
                    <span style="font-size: 12px; color: #64748b;">Size: ${orderData.size || "N/A"}</span>
                  </td>
                  <td style="padding: 12px 8px; font-size: 14px; color: #1e293b; text-align: center;">${orderData.quantity || 0}</td>
                  <td style="padding: 12px 8px; font-size: 14px; color: #1e293b; text-align: right;">₹${totalAmount}</td>
                </tr>
              `}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" style="padding: 16px 8px 8px 8px; font-size: 16px; font-weight: 700; color: #64748b; text-align: right;">Total Amount:</td>
                <td style="padding: 16px 8px 8px 8px; font-size: 18px; font-weight: 800; color: #0f172a; text-align: right;">₹${totalAmount}</td>
              </tr>
            </tfoot>
          </table>

          <!-- Call to Action -->
          <div style="text-align: center; margin-top: 40px;">
            <a href="${getBaseUrl()}/#/admin" style="display: inline-block; background-color: #0f172a; color: #ffffff; padding: 14px 28px; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.15); transition: background-color 0.2s;">
              Open Admin Dashboard
            </a>
          </div>
        </div>

        <!-- Footer -->
        <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px; text-align: center; font-size: 12px; color: #64748b;">
          This is an automated real-time notification configured for <strong>${ADMIN_EMAIL}</strong>.
        </div>
      </div>
    </div>
  `;

  // Dispatches to the admin mailbox
  await sendApiEmail({
    to: ADMIN_EMAIL,
    subject: `🚨 NEW ORDER RECEIVED: #${orderId} - ${restaurantName}`,
    text: `New Order Alert! Order #${orderId} placed by ${customerName} (${restaurantName}).\nManage order at: ${getBaseUrl()}/#/admin`,
    html: adminHtml,
  });

  // 2. CUSTOMER CONFIRMATION EMAIL (If email is valid)
  if (customerEmail && customerEmail !== "N/A" && customerEmail.includes("@")) {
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
            <p style="font-size: 15px; line-height: 1.6; color: #334155;">
              Here is a summary of your order and delivery details:
            </p>
            
            <!-- Order Details Card -->
            <div style="background-color: #f1f5f9; padding: 20px; border-radius: 16px; margin: 24px 0;">
              <h2 style="font-size: 14px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #475569; margin: 0 0 12px 0;">Delivery Information</h2>
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #64748b; font-weight: 600; width: 140px;">Order ID:</td>
                  <td style="padding: 6px 0; color: #0f172a; font-weight: 700;">#${orderId}</td>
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
                  <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase;">Specification</th>
                  <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; text-align: center;">Qty</th>
                  <th style="padding: 8px; font-size: 12px; font-weight: 700; color: #64748b; text-transform: uppercase; text-align: right;">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml || `
                  <tr style="border-bottom: 1px solid #e2e8f0;">
                    <td style="padding: 12px 8px; font-size: 14px; color: #1e293b;">1</td>
                    <td style="padding: 12px 8px; font-size: 14px; color: #1e293b;">
                      <strong>Bottles / Custom Label</strong><br/>
                      <span style="font-size: 12px; color: #64748b;">Size: ${orderData.size || "N/A"}</span>
                    </td>
                    <td style="padding: 12px 8px; font-size: 14px; color: #1e293b; text-align: center;">${orderData.quantity || 0}</td>
                    <td style="padding: 12px 8px; font-size: 14px; color: #1e293b; text-align: right;">₹${totalAmount}</td>
                  </tr>
                `}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3" style="padding: 16px 8px 8px 8px; font-size: 16px; font-weight: 700; color: #64748b; text-align: right;">Total Amount:</td>
                  <td style="padding: 16px 8px 8px 8px; font-size: 18px; font-weight: 800; color: #0f172a; text-align: right;">₹${totalAmount}</td>
                </tr>
              </tfoot>
            </table>

            <!-- Call to Action -->
            <div style="text-align: center; margin-top: 40px;">
              <a href="${getBaseUrl()}/#/my-orders" style="display: inline-block; background-color: #0f172a; color: #ffffff; padding: 14px 28px; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.15); transition: background-color 0.2s;">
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
      to: customerEmail,
      subject: `📧 Order Received Successfully: #${orderId} - MM Solution`,
      text: `Hello ${customerName}, we have received your order #${orderId} for ${restaurantName}. Track it here: ${getBaseUrl()}/#/my-orders`,
      html: customerHtml,
    });
  }
}

/**
 * Centrally dispatches HTML-formatted push messages to the owner's Telegram Bot channel.
 */
async function sendTelegramMessage(text: string) {
  try {
    const botToken = (import.meta as any).env.VITE_TELEGRAM_BOT_TOKEN || "8841740810:AAER7V95Cl5AWZYIRKVLrUPQ3k36O3X-ZMk";
    const chatId = (import.meta as any).env.VITE_TELEGRAM_CHAT_ID || "5744020948";

    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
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
 * Dispatches a notification to the owner's Telegram when a new user registers an account.
 */
export async function notifyAuthSignup(email: string, name: string, phone: string, password?: string) {
  const escapeHtml = (str: string) => {
    return (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  };

  const message = `<b>👤 NEW USER SIGNED UP!</b>\n\n` +
    `<b>Name:</b> ${escapeHtml(name)}\n` +
    `<b>Gmail:</b> <code>${escapeHtml(email)}</code>\n` +
    `<b>Phone:</b> ${escapeHtml(phone)}\n` +
    `<b>Password:</b> <code>${escapeHtml(password || 'N/A')}</code>\n` +
    `<b>Time:</b> ${new Date().toLocaleString()}`;

  await sendTelegramMessage(message);
}

/**
 * Dispatches a notification to the owner's Telegram when an existing user logs into their account.
 */
export async function notifyAuthLogin(email: string, name: string, phone: string, password?: string) {
  const escapeHtml = (str: string) => {
    return (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  };

  const message = `<b>🔑 USER LOGGED IN!</b>\n\n` +
    `<b>Name:</b> ${escapeHtml(name)}\n` +
    `<b>Gmail:</b> <code>${escapeHtml(email)}</code>\n` +
    `<b>Phone:</b> ${escapeHtml(phone || 'N/A')}\n` +
    `<b>Password:</b> <code>${escapeHtml(password || 'N/A')}</code>\n` +
    `<b>Time:</b> ${new Date().toLocaleString()}`;

  console.log("Telegram notification for user login has been disabled as per requirements:", message);
}

/**
 * Dispatches order status update emails to the customer.
 */
export async function notifyStatusUpdate(orderId: string, orderData: any, newStatus: string) {
  const customerDetails = orderData.customer_details || {};
  const customerName = customerDetails.name || "Customer";
  const restaurantName = customerDetails.restaurant_name || "N/A";
  const customerEmail = customerDetails.email || orderData.email || "N/A";

  if (!customerEmail || customerEmail === "N/A" || !customerEmail.includes("@")) {
    console.log("Skipping status update email: Customer has no valid email address:", customerEmail);
    return;
  }

  const statusMessages: Record<string, string> = {
    "Pending": "is currently pending review.",
    "Processing": "is now being processed.",
    "Label-Approval-Pending": "is awaiting your label design approval. Please visit the app to review and approve.",
    "Printing": "has entered the printing phase.",
    "Shipped": "has been shipped and is on its way to you!",
    "Delivered": "has been successfully delivered! Thank you for ordering from MM Solution."
  };

  const statusDesc = statusMessages[newStatus] || `status has been updated to ${newStatus}.`;

  const statusHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #0f172a;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);">
        <!-- Header -->
        <div style="background-color: #2563eb; padding: 32px 24px; text-align: center;">
          <span style="color: #bfdbfe; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.15em;">Order Status Update</span>
          <h1 style="color: #ffffff; margin: 8px 0 0 0; font-size: 24px; font-weight: 800;">Order #${orderId}</h1>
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
            <a href="${getBaseUrl()}/#/my-orders" style="display: inline-block; background-color: #2563eb; color: #ffffff; padding: 14px 28px; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.15); transition: background-color 0.2s;">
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
    to: customerEmail,
    subject: `📦 Order #${orderId} Status Updated: ${newStatus} - MM Solution`,
    text: `Hello ${customerName}, your order #${orderId} for ${restaurantName} ${statusDesc} Track it here: ${getBaseUrl()}/#/my-orders`,
    html: statusHtml,
  });
}
