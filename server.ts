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
      message: err.message,
      stack: err.stack 
    });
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
