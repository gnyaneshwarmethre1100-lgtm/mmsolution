import express from "express";
import path from "path";
import fs from "fs";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

// Load environment variables from .env
dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON body parsing
app.use(express.json());

// API route to send emails securely via SMTP
app.post("/api/send-email", async (req, res) => {
  try {
    const { to, subject, html, text } = req.body;

    if (!to) {
      return res.status(400).json({ error: "Recipient email (to) is required." });
    }

    const smtpUser = process.env.SMTP_USER;
    let smtpPass = process.env.SMTP_PASS;
    const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
    const smtpPort = parseInt(process.env.SMTP_PORT || "465", 10);

    if (!smtpUser || !smtpPass) {
      console.warn("[Email API] SMTP credentials (SMTP_USER/SMTP_PASS) are not configured on the server. Email notification skipped.");
      return res.json({ 
        success: false, 
        skipped: true,
        message: "SMTP credentials are not configured on the server. Configure SMTP_USER and SMTP_PASS in environment variables to enable emails." 
      });
    }

    // Clean Gmail application password if needed
    if (smtpHost.toLowerCase().includes("gmail.com") && smtpPass) {
      smtpPass = smtpPass.replace(/\s+/g, "");
    }

    const transporterOptions: any = {
      auth: {
        user: smtpUser,
        pass: smtpPass,
      }
    };

    if (smtpHost.toLowerCase().includes("gmail.com")) {
      transporterOptions.service = "gmail";
    } else {
      transporterOptions.host = smtpHost;
      transporterOptions.port = smtpPort;
      transporterOptions.secure = smtpPort === 465;
    }

    const transporter = nodemailer.createTransport(transporterOptions);

    const mailOptions = {
      from: `"Order Desk" <${smtpUser}>`,
      to,
      subject,
      text: text || "New update regarding your order on MM Solution.",
      html: html,
    };

    console.log(`Sending email via SMTP to: ${to}...`);
    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent successfully:", info.messageId);

    return res.json({ success: true, messageId: info.messageId });
  } catch (err: any) {
    console.error("Failed to send email through server-side SMTP:", err);
    return res.status(500).json({ 
      error: "Failed to dispatch email via SMTP.", 
      message: err.message
    });
  }
});

// API route to dispatch Telegram notifications server-side without exposing tokens to the browser
app.post("/api/send-telegram", async (req, res) => {
  try {
    const { text, chatId } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Message text is required." });
    }

    const botToken =
      process.env.TELEGRAM_BOT_TOKEN ||
      process.env.VITE_TELEGRAM_BOT_TOKEN ||
      "8841740810:AAER7V95Cl5AWZYIRKVLrUPQ3k36O3X-ZMk";
    const targetChatId =
      chatId ||
      process.env.TELEGRAM_CHAT_ID ||
      process.env.VITE_TELEGRAM_CHAT_ID ||
      "5744020948";

    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: targetChatId,
        text,
        parse_mode: "HTML",
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn("[Telegram API] Telegram API notice:", errText);
      return res.status(502).json({ success: false, error: errText });
    }

    const data = await response.json();
    return res.json({ success: true, result: data });
  } catch (err: any) {
    console.error("[Telegram API] Failed to send Telegram message:", err);
    return res.status(500).json({
      success: false,
      error: "Failed to dispatch Telegram alert.",
      message: err.message,
    });
  }
});

// API route to generate clean, ultra-short URLs
app.post("/api/shorten-url", async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: "URL is required" });
    }

    // 1. Try is.gd first (generates shortest ~12 char URLs: https://is.gd/xyz)
    try {
      const response = await fetch(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(url)}`, {
        signal: AbortSignal.timeout(3500)
      });
      if (response.ok) {
        const shortUrl = (await response.text()).trim();
        if (shortUrl && shortUrl.startsWith("http") && !shortUrl.includes("Error")) {
          return res.json({ success: true, shortUrl, originalUrl: url });
        }
      }
    } catch (e) {
      console.warn("[Shorten URL] is.gd unreachable, trying TinyURL");
    }

    // 2. Try TinyURL API
    try {
      const response = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`, {
        signal: AbortSignal.timeout(3500)
      });
      if (response.ok) {
        const shortUrl = (await response.text()).trim();
        if (shortUrl && shortUrl.startsWith("http")) {
          return res.json({ success: true, shortUrl, originalUrl: url });
        }
      }
    } catch (e) {
      console.warn("[Shorten URL] TinyURL service unreachable");
    }

    // 3. Fallback: Clean vanity display
    return res.json({ 
      success: true, 
      shortUrl: url, 
      originalUrl: url 
    });
  } catch (err: any) {
    console.error("Failed to shorten url:", err);
    return res.status(500).json({ error: err.message });
  }
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", port: PORT });
});

// Vite middleware for development vs static asset serving in production
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] running on http://localhost:${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

setupVite();
