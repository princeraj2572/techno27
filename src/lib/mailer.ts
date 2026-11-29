// server-only: imported by otp-actions, never by client components
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendWelcomeEmail(recipientEmail: string, otp: string): Promise<void> {
  const mailOptions = {
    from: process.env.SMTP_USER,
    to: recipientEmail,
    subject: "Welcome to Techno-aiMBiAtion 2027!",
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 5px; background-color: #f9f9f9; }
          .header { text-align: center; margin-bottom: 20px; }
          .otp { font-size: 2rem; font-weight: bold; letter-spacing: 0.5rem; text-align: center; padding: 20px; background: #111; color: #fff; border-radius: 8px; }
          .footer { text-align: center; margin-top: 20px; font-size: 0.9em; color: #777; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header"><h1>Techno-aiMBiAtion 2027</h1></div>
          <p>Dear Participant,</p>
          <p>Thank you for registering for Techno-aiMBiAtion 2027, the 16th edition! Please use the following OTP to verify your email:</p>
          <div class="otp">${otp}</div>
          <p>This OTP is valid for 10 minutes. If you did not register, please ignore this email.</p>
          <p>Best regards,<br/>The Techno-aiMBiAtion 2027 Team</p>
          <div class="footer"><p>&copy; 2027 Techno-aiMBiAtion. All rights reserved.</p></div>
        </div>
      </body>
      </html>
    `,
  };

  await transporter.sendMail(mailOptions);
}

export async function sendResetPasswordEmail(recipientEmail: string, otp: string): Promise<void> {
  const mailOptions = {
    from: process.env.SMTP_USER,
    to: recipientEmail,
    subject: "Reset Your Password — Techno-aiMBiAtion 2027",
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 5px; background-color: #f9f9f9; }
          .otp { font-size: 2rem; font-weight: bold; letter-spacing: 0.5rem; text-align: center; padding: 20px; background: #111; color: #fff; border-radius: 8px; }
          .footer { text-align: center; margin-top: 20px; font-size: 0.9em; color: #777; }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Reset Your Password</h1>
          <p>We received a request to reset your Techno-aiMBiAtion 2027 password. Use the OTP below:</p>
          <div class="otp">${otp}</div>
          <p>This OTP is valid for 10 minutes. If you did not request this, please ignore this email.</p>
          <p>Best regards,<br/>The Techno-aiMBiAtion 2027 Team</p>
          <div class="footer"><p>&copy; 2027 Techno-aiMBiAtion. All rights reserved.</p></div>
        </div>
      </body>
      </html>
    `,
  };

  await transporter.sendMail(mailOptions);
}

const SITE_URL = process.env.SITE_URL || "https://technoaimbiation.opju.ac.in";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * A short notice to a participant (invites, payment confirmations). Text is escaped, so names and event names
 * can't inject HTML. Never throws: a failed email must not undo the action that triggered it.
 */
export async function sendNoticeEmail(to: string, n: { subject: string; heading: string; lines: string[]; button?: { label: string; path: string } }): Promise<void> {
  try {
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to,
      subject: `${n.subject} — Techno-aiMBiAtion 2027`,
      html: `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
<body style="margin:0;background:#f6efdf;font-family:Arial,sans-serif;color:#1c1812;line-height:1.6">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="background:#fff;border:3px solid #1c1812;border-radius:16px;padding:24px">
      <p style="margin:0 0 4px;font-size:12px;letter-spacing:2px;color:#0f6b63;font-weight:bold">TECHNO-AIMBIATION 2027</p>
      <h1 style="margin:0 0 16px;font-size:22px">${esc(n.heading)}</h1>
      ${n.lines.map((l) => `<p style="margin:0 0 12px">${esc(l)}</p>`).join("")}
      ${n.button ? `<p style="margin:20px 0 0"><a href="${SITE_URL}${n.button.path}" style="display:inline-block;background:#0f6b63;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border:2px solid #1c1812;border-radius:12px">${esc(n.button.label)}</a></p>` : ""}
    </div>
    <p style="font-size:12px;color:#1c1812a6;text-align:center;margin-top:16px">You get this because you have an account on the Techno-aiMBiAtion 2027 website.</p>
  </div>
</body></html>`,
    });
  } catch (e) {
    console.error("notice email failed", to, n.subject, e instanceof Error ? e.message : e);
  }
}
