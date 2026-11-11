"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.onOrderStatusUpdated = exports.onNewOrderPlaced = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const logger = __importStar(require("firebase-functions/logger"));
const admin = __importStar(require("firebase-admin"));
const nodemailer = __importStar(require("nodemailer"));
const twilio_1 = __importDefault(require("twilio"));
// Initialize Firebase Admin
admin.initializeApp();
// Configured targets for the administrator
const ADMIN_EMAIL = "gnyaneshwarmethre1100@gmail.com";
const ADMIN_PHONE = "+919632644181";    // Desiomgnated admin number with country prefix
/**
 * Helper to safely get environment variables, stripping outer quotes if they exist,
 * and trimming any trailing spaces.
 */
function getCleanEnvVar(name, defaultValue = "") {
    const value = process.env[name];
    if (!value)
        return defaultValue;
    // Strip outer single or double quotes, and trim whitespace
    return value.replace(/^["']|["']$/g, "").trim();
}
/**
 * Triggered when a new order is added to Firestore.
 * Dispatches an Email (dattatrimethre9449@gmail.com) and an SMS (9632644181).
 */
exports.onNewOrderPlaced = (0, firestore_1.onDocumentCreated)({
    document: "orders/{orderId}",
    database: "ai-studio-742678d4-628e-4657-bab6-bb2038a4edc5"
}, async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
        logger.warn("No data associated with the order event");
        return;
    }
    const orderData = snapshot.data();
    const orderId = event.params.orderId;
    logger.info(`Processing new order: ${orderId}`, { orderData });
    const customerDetails = orderData.customer_details || {};
    const customerName = customerDetails.name || "N/A";
    const customerPhone = customerDetails.phone || "N/A";
    const customerEmail = customerDetails.email || "N/A";
    const restaurantName = customerDetails.restaurant_name || "N/A";
    const address = customerDetails.address || "N/A";
    const pincode = customerDetails.pincode || "N/A";
    const requiredDate = orderData.required_date || "N/A";
    // Build list of ordered items
    let itemsHtml = "";
    let itemsText = "";
    const items = orderData.items || [];
    items.forEach((item, idx) => {
        const paperType = item.paperType || "Standard";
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
    // Calculate total amount if available
    const totalAmount = items.reduce((sum, item) => sum + (item.price || 0), 0);
    // --- 1. SEND EMAIL NOTIFICATION (Nodemailer) ---
    const smtpUser = getCleanEnvVar("SMTP_USER");
    let smtpPass = getCleanEnvVar("SMTP_PASS");
    const smtpHost = getCleanEnvVar("SMTP_HOST", "smtp.gmail.com");
    const smtpPort = parseInt(getCleanEnvVar("SMTP_PORT", "465"), 10);
    // If using Gmail, strip any internal spaces in the app password (e.g. "ikbf babd xsfj grcy" becomes "ikbfbabdxsfjgrcy")
    if (smtpHost.toLowerCase().includes("gmail.com") && smtpPass) {
        smtpPass = smtpPass.replace(/\s+/g, "");
    }
    if (smtpUser && smtpPass) {
        const transporterOptions = {
            auth: {
                user: smtpUser,
                pass: smtpPass,
            },
            logger: true,
            debug: true,
        };
        if (smtpHost.toLowerCase().includes("gmail.com")) {
            transporterOptions.service = "gmail";
        }
        else {
            transporterOptions.host = smtpHost;
            transporterOptions.port = smtpPort;
            transporterOptions.secure = smtpPort === 465;
        }
        const transporter = nodemailer.createTransport(transporterOptions);
        const emailHtml = `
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
                ${itemsHtml}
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
              <a href="https://ais-pre-bdrkvby5m537r5f2bzb6t4-606335312188.asia-southeast1.run.app/#/admin" style="display: inline-block; background-color: #0f172a; color: #ffffff; padding: 14px 28px; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(15, 23, 42, 0.15); transition: background-color 0.2s;">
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
        try {
            await transporter.sendMail({
                from: `"Order Desk" <${smtpUser}>`,
                to: ADMIN_EMAIL,
                subject: `🚨 NEW ORDER RECEIVED: #${orderId} - ${restaurantName}`,
                text: `New Order Alert! Order #${orderId} placed by ${customerName} (${restaurantName}).\n\nItems:\n${itemsText}\nRequired Delivery Date: ${requiredDate}\n\nManage this order at: https://ais-pre-bdrkvby5m537r5f2bzb6t4-606335312188.asia-southeast1.run.app/#/admin`,
                html: emailHtml,
            });
            logger.info(`Notification email successfully dispatched to ${ADMIN_EMAIL}`);
        }
        catch (emailErr) {
            logger.error("Failed to dispatch email via Nodemailer:", emailErr);
        }
        // --- AUTOMATED CUSTOMER EMAIL CONFIRMATION ---
        if (customerEmail && customerEmail !== "N/A" && customerEmail.includes("@")) {
            const userEmailHtml = `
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
                  ${itemsHtml}
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="3" style="padding: 16px 8px 8px 8px; font-size: 16px; font-weight: 700; color: #64748b; text-align: right;">Total Amount:</td>
                    <td style="padding: 16px 8px 8px 8px; font-size: 18px; font-weight: 800; color: #0f172a; text-align: right;">₹${totalAmount}</td>
                  </tr>
                </tfoot>
              </table>
   
              <p style="font-size: 14px; line-height: 1.6; color: #64748b; text-align: center; margin-top: 40px; border-top: 1px solid #f1f5f9; padding-top: 24px;">
                If you have any questions or need to make changes to your order, please reply directly to this email or contact our support team.
              </p>
            </div>
   
            <!-- Footer -->
            <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px; text-align: center; font-size: 12px; color: #64748b;">
              This is an automated order confirmation sent to <strong>${customerEmail}</strong>.
            </div>
          </div>
        </div>
      `;
            try {
                await transporter.sendMail({
                    from: `"Order Desk" <${smtpUser}>`,
                    to: customerEmail,
                    subject: `Order Confirmed: #${orderId} - ${restaurantName}`,
                    text: `Thank you for your order, ${customerName}!\n\nWe have received your order #${orderId} for ${restaurantName}.\n\nTotal Amount: ₹${totalAmount}\nRequired Delivery Date: ${requiredDate}\n\nOur team is reviewing it and will process it shortly.`,
                    html: userEmailHtml,
                });
                logger.info(`Customer confirmation email successfully dispatched to ${customerEmail}`);
            }
            catch (custEmailErr) {
                logger.error(`Failed to dispatch confirmation email to customer (${customerEmail}):`, custEmailErr);
            }
        }
        else {
            logger.info(`Skipping customer confirmation email: Customer email is missing or invalid (${customerEmail})`);
        }
    }
    else {
        logger.warn("SMTP credentials (SMTP_USER/SMTP_PASS) are not configured. Skipping active email dispatch. Email content mock logs:", {
            to: ADMIN_EMAIL,
            subject: `🚨 NEW ORDER RECEIVED: #${orderId}`,
            customer: customerName,
            restaurant: restaurantName,
        });
    }
    // --- 2. SEND SMS NOTIFICATION (Twilio) ---
    const twilioSid = getCleanEnvVar("TWILIO_ACCOUNT_SID");
    const twilioAuthToken = getCleanEnvVar("TWILIO_AUTH_TOKEN");
    const twilioFrom = getCleanEnvVar("TWILIO_FROM_NUMBER");
    if (twilioSid && twilioAuthToken && twilioFrom) {
        const client = (0, twilio_1.default)(twilioSid, twilioAuthToken);
        const smsMessageBody = `🚨 NEW ORDER ALERT! #${orderId}\nBusiness: ${restaurantName}\nOwner: ${customerName}\nPhone: ${customerPhone}\nItems Qty: ${items.length} types\nTotal: ₹${totalAmount}\nRequired: ${requiredDate}`;
        try {
            const message = await client.messages.create({
                body: smsMessageBody,
                from: twilioFrom,
                to: ADMIN_PHONE,
            });
            logger.info(`SMS successfully sent to Admin (${ADMIN_PHONE}) with Twilio SID: ${message.sid}`);
        }
        catch (smsErr) {
            logger.error("Failed to dispatch SMS alert via Twilio SDK:", smsErr);
        }
    }
    else {
        logger.warn("Twilio credentials (TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN/TWILIO_FROM_NUMBER) are not configured. Skipping active SMS dispatch. SMS body mock logs:", {
            to: ADMIN_PHONE,
            body: `🚨 NEW ORDER ALERT! #${orderId}\nBusiness: ${restaurantName}\nOwner: ${customerName}\nPhone: ${customerPhone}\nTotal: ₹${totalAmount}`
        });
    }
    // --- 3. SEND TELEGRAM BOT NOTIFICATION (100% Free Instant Mobile Alerts) ---
    const telegramBotToken = getCleanEnvVar("TELEGRAM_BOT_TOKEN");
    const telegramChatId = getCleanEnvVar("TELEGRAM_CHAT_ID");
    if (telegramBotToken && telegramChatId) {
        const escapeHtml = (str) => {
            return (str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        };
        const telegramMessage = `<b>🚨 NEW CUSTOMER ORDER RECEIVED!</b>
<b>Order ID:</b> <code>#${orderId}</code>
<b>Business:</b> ${escapeHtml(restaurantName)}
<b>Contact Owner:</b> ${escapeHtml(customerName)}
<b>Phone:</b> ${escapeHtml(customerPhone)}
<b>Gmail:</b> ${escapeHtml(customerEmail)}
<b>Address:</b> ${escapeHtml(address)}, ${escapeHtml(pincode)}
<b>Required Date:</b> ${escapeHtml(requiredDate)}

<b>Order Summary:</b>
${escapeHtml(itemsText)}
<b>Total Amount:</b> ₹${totalAmount}

<a href="https://ais-pre-bdrkvby5m537r5f2bzb6t4-606335312188.asia-southeast1.run.app/#/admin">Open Admin Dashboard</a>`;
        try {
            const response = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    chat_id: telegramChatId,
                    text: telegramMessage,
                    parse_mode: "HTML",
                }),
            });
            if (response.ok) {
                logger.info(`Telegram notification successfully dispatched to chat ID ${telegramChatId}`);
            }
            else {
                const errorText = await response.text();
                logger.error(`Telegram API responded with error: ${errorText}`);
            }
        }
        catch (telegramErr) {
            logger.error("Failed to dispatch Telegram notification:", telegramErr);
        }
    }
    else {
        logger.warn("Telegram Bot credentials (TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID) are not configured. Skipping Telegram notification.");
    }
    // --- 4. SEND DISCORD WEBHOOK NOTIFICATION (100% Free Instant Channel Alerts) ---
    const discordWebhookUrl = getCleanEnvVar("DISCORD_WEBHOOK_URL");
    if (discordWebhookUrl) {
        const discordPayload = {
            username: "Order Desk",
            avatar_url: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=200",
            embeds: [
                {
                    title: `🚨 NEW CUSTOMER ORDER: #${orderId}`,
                    description: `A new order has been placed for **${restaurantName}**!`,
                    color: 15548997, // Red color hex in decimal (e.g. #ED4245)
                    fields: [
                        { name: "Owner Name", value: customerName, inline: true },
                        { name: "Phone Number", value: customerPhone, inline: true },
                        { name: "Email", value: customerEmail, inline: true },
                        { name: "Delivery Address", value: `${address}, Pin: ${pincode}`, inline: false },
                        { name: "Required Date", value: requiredDate, inline: true },
                        { name: "Total Amount", value: `₹${totalAmount}`, inline: true },
                        { name: "Items", value: itemsText || "No items specification", inline: false }
                    ],
                    timestamp: new Date().toISOString(),
                    footer: { text: "Order Desk Notifications" }
                }
            ],
            components: [
                {
                    type: 1,
                    components: [
                        {
                            type: 2,
                            style: 5,
                            label: "Open Admin Dashboard",
                            url: "https://ais-pre-bdrkvby5m537r5f2bzb6t4-606335312188.asia-southeast1.run.app/#/admin"
                        }
                    ]
                }
            ]
        };
        try {
            const response = await fetch(discordWebhookUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(discordPayload),
            });
            if (response.ok) {
                logger.info("Discord Webhook notification successfully dispatched");
            }
            else {
                const errorText = await response.text();
                logger.error(`Discord Webhook responded with error: ${errorText}`);
            }
        }
        catch (discordErr) {
            logger.error("Failed to dispatch Discord Webhook notification:", discordErr);
        }
    }
    else {
        logger.warn("Discord Webhook URL (DISCORD_WEBHOOK_URL) is not configured. Skipping Discord notification.");
    }
});
/**
 * Triggered when an order's status is updated in Firestore.
 * Dispatches an Email notification and/or a Telegram status update to the customer.
 */
exports.onOrderStatusUpdated = (0, firestore_1.onDocumentUpdated)({
    document: "orders/{orderId}",
    database: "ai-studio-742678d4-628e-4657-bab6-bb2038a4edc5"
}, async (event) => {
    const change = event.data;
    if (!change) {
        logger.warn("No data associated with the update event");
        return;
    }
    const beforeData = change.before.data();
    const afterData = change.after.data();
    const orderId = event.params.orderId;
    // We only care if status changed
    if (beforeData.status === afterData.status) {
        return;
    }
    const oldStatus = beforeData.status;
    const newStatus = afterData.status;
    logger.info(`OrderStatusUpdated trigger for order ${orderId}: ${oldStatus} -> ${newStatus}`);
    const customerDetails = afterData.customer_details || {};
    const customerName = customerDetails.name || "Customer";
    const customerEmail = customerDetails.email || customerDetails.login_email || "";
    const restaurantName = customerDetails.restaurant_name || "N/A";
    // Check user profile for notification preferences and preferred channel if we have a user_id
    let telegramNotificationsEnabled = false;
    let userTelegramChatId = "";
    let preferredChannel = "email"; // default
    const userId = afterData.user_id;
    if (userId) {
        try {
            const userDoc = await admin.firestore().collection("users").doc(userId).get();
            if (userDoc.exists) {
                const userData = userDoc.data() || {};
                telegramNotificationsEnabled = !!userData.telegram_notifications;
                userTelegramChatId = userData.telegram_chat_id || "";
                preferredChannel = userData.preferred_notification_channel || (telegramNotificationsEnabled ? "telegram" : "email");
            }
        }
        catch (dbErr) {
            logger.error(`Failed to fetch user profile for userId ${userId}:`, dbErr);
        }
    }
    // Determine if we should send based on customer's preference for Shipped / Delivered status updates
    const isShippedOrDelivered = (newStatus === "Shipped" || newStatus === "Delivered");
    const sendEmail = isShippedOrDelivered
        ? (preferredChannel === "email" || preferredChannel === "both")
        : true; // original default behavior for other statuses
    const sendTelegram = isShippedOrDelivered
        ? (preferredChannel === "telegram" || preferredChannel === "both")
        : telegramNotificationsEnabled;
    // Define notification messages
    const statusMessages = {
        "Pending": "is currently pending review.",
        "Processing": "is now being processed.",
        "Label-Approval-Pending": "is awaiting your label design approval. Please visit the app to review and approve.",
        "Printing": "has entered the printing phase.",
        "Shipped": "has been shipped and is on its way to you!",
        "Delivered": "has been successfully delivered! Thank you for ordering from MM Solution."
    };
    const statusDesc = statusMessages[newStatus] || `status has been updated to ${newStatus}.`;
    // --- SMTP Email Dispatch to Customer ---
    const smtpUser = getCleanEnvVar("SMTP_USER");
    let smtpPass = getCleanEnvVar("SMTP_PASS");
    const smtpHost = getCleanEnvVar("SMTP_HOST", "smtp.gmail.com");
    const smtpPort = parseInt(getCleanEnvVar("SMTP_PORT", "465"), 10);
    // If using Gmail, strip any internal spaces in the app password
    if (smtpHost.toLowerCase().includes("gmail.com") && smtpPass) {
        smtpPass = smtpPass.replace(/\s+/g, "");
    }
    if (sendEmail && smtpUser && smtpPass && customerEmail && customerEmail.includes("@")) {
        const transporterOptions = {
            auth: {
                user: smtpUser,
                pass: smtpPass,
            },
            logger: true,
            debug: true,
        };
        if (smtpHost.toLowerCase().includes("gmail.com")) {
            transporterOptions.service = "gmail";
        }
        else {
            transporterOptions.host = smtpHost;
            transporterOptions.port = smtpPort;
            transporterOptions.secure = smtpPort === 465;
        }
        const transporter = nodemailer.createTransport(transporterOptions);
        const emailSubject = `Order #${afterData.order_id || orderId} Update - MM Solution`;
        const emailText = `Hello ${customerName},\n\nYour order #${afterData.order_id || orderId} for ${restaurantName} ${statusDesc}\n\nTrack your orders here: https://ais-pre-bdrkvby5m537r5f2bzb6t4-606335312188.asia-southeast1.run.app/#/my-orders\n\nThank you,\nMM Solution Team`;
        const emailHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #0f172a;">
        <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05);">
          <div style="background-color: #2563eb; padding: 32px 24px; text-align: center;">
            <span style="color: #bfdbfe; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.15em;">Order Status Update</span>
            <h1 style="color: #ffffff; margin: 8px 0 0 0; font-size: 24px; font-weight: 800;">Order #${afterData.order_id || orderId}</h1>
          </div>
          
          <div style="padding: 32px 24px;">
            <p style="font-size: 16px; line-height: 1.6; margin-top: 0; color: #334155;">
              Hello <strong>${customerName}</strong>,
            </p>
            <p style="font-size: 15px; line-height: 1.6; color: #334155;">
              Your order for <strong>${restaurantName}</strong> ${statusDesc}
            </p>
            
            <div style="background-color: #f1f5f9; padding: 20px; border-radius: 16px; margin: 24px 0; text-align: center;">
              <span style="font-size: 12px; font-weight: 600; color: #64748b; text-transform: uppercase;">Current Status</span>
              <div style="font-size: 20px; font-weight: 800; color: #2563eb; margin-top: 4px;">${newStatus}</div>
            </div>

            <p style="font-size: 14px; line-height: 1.6; color: #64748b; text-align: center; margin-top: 40px; border-top: 1px solid #f1f5f9; padding-top: 24px;">
              You can view and track this order in your account dashboard.
            </p>
            <div style="text-align: center; margin-top: 20px;">
              <a href="https://ais-pre-bdrkvby5m537r5f2bzb6t4-606335312188.asia-southeast1.run.app/#/my-orders" style="display: inline-block; background-color: #2563eb; color: #ffffff; padding: 12px 24px; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 10px; box-shadow: 0 4px 10px rgba(37, 99, 235, 0.15);">
                View My Orders
              </a>
            </div>
          </div>
          <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 24px; text-align: center; font-size: 12px; color: #64748b;">
            This is an automated status update sent to <strong>${customerEmail}</strong>.
          </div>
        </div>
      </div>
    `;
        try {
            await transporter.sendMail({
                from: `"Order Desk" <${smtpUser}>`,
                to: customerEmail,
                subject: emailSubject,
                text: emailText,
                html: emailHtml,
            });
            logger.info(`Status update email successfully dispatched to customer ${customerEmail}`);
        }
        catch (emailErr) {
            logger.error(`Failed to dispatch status email to ${customerEmail}:`, emailErr);
        }
    }
    // --- Telegram Dispatch to Customer (if enabled) ---
    const telegramBotToken = getCleanEnvVar("TELEGRAM_BOT_TOKEN", "8841740810:AAER7V95Cl5AWZYIRKVLrUPQ3k36O3X-ZMk");
    const targetChatId = sendTelegram ? (userTelegramChatId || "5744020948") : "";
    if (targetChatId && telegramBotToken) {
        const escapeHtml = (str) => {
            return (str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        };
        const telegramMessage = `<b>📦 ORDER STATUS UPDATE!</b>
<b>Order ID:</b> <code>#${afterData.order_id || orderId}</code>
<b>Business:</b> ${escapeHtml(restaurantName)}
<b>Dear ${escapeHtml(customerName)},</b> your order status has been updated.

<b>New Status:</b> <code>${newStatus}</code>
<b>Update:</b> ${statusDesc}

<a href="https://ais-pre-bdrkvby5m537r5f2bzb6t4-606335312188.asia-southeast1.run.app/#/my-orders">Track Order on MM Solution</a>`;
        try {
            const response = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    chat_id: targetChatId,
                    text: telegramMessage,
                    parse_mode: "HTML",
                }),
            });
            if (response.ok) {
                logger.info(`Telegram status update notification successfully dispatched to chat ID ${targetChatId}`);
            }
            else {
                const errorText = await response.text();
                logger.error(`Telegram API status update responded with error: ${errorText}`);
            }
        }
        catch (telegramErr) {
            logger.error("Failed to dispatch status update Telegram notification to customer:", telegramErr);
        }
    }
    else {
        logger.info(`Skipping Telegram notification. Enabled: ${telegramNotificationsEnabled}, ChatID: ${targetChatId}`);
    }
});
//# sourceMappingURL=index.js.map