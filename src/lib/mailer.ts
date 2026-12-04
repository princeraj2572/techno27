// server-only: imported by otp-actions, never by client components
import nodemailer, { type SendMailOptions } from "nodemailer";

// Primary (default) Gmail account first; personal account takes over once the primary fails,
// e.g. Gmail's ~2000/day sending limit ("Daily user sending limit exceeded").
const accounts = [
  [process.env.SMTP_USER, process.env.SMTP_PASS],
  [process.env.SMTP_FALLBACK_USER, process.env.SMTP_FALLBACK_PASS],
]
  .filter(([user, pass]) => user && pass)
  .map(([user, pass]) => ({ user: user!, transport: nodemailer.createTransport({ service: "gmail", auth: { user, pass } }) }));

// Skip an account for the rest of the UTC day once Gmail says it hit its limit. shortcut: in-memory, resets on restart
const limitedOn = new Map<string, string>();
const today = () => new Date().toISOString().slice(0, 10);

const transporter = {
  async sendMail(mail: Omit<SendMailOptions, "from"> & { from?: string }) {
    let lastErr: unknown = new Error("No SMTP account configured (SMTP_USER/SMTP_PASS)");
    for (const a of accounts) {
      if (limitedOn.get(a.user) === today()) continue;
      try {
        return await a.transport.sendMail({ ...mail, from: a.user });
      } catch (e) {
        lastErr = e;
        const msg = e instanceof Error ? e.message : String(e);
        if (/limit/i.test(msg)) limitedOn.set(a.user, today());
        console.error("mail via", a.user, "failed, trying next account:", msg);
      }
    }
    throw lastErr;
  },
};

const SITE_URL = process.env.SITE_URL || "https://technoaimbiation.opju.ac.in";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// One branded shell for every email, in the site's colours. Inline styles only: Gmail drops <style> blocks.
const INK = "#1c1812", CREAM = "#f5edd8", SUN = "#f5c928", TEAL = "#0f6b63", PINK = "#ff2d8a";
const p = (t: string) => `<p style="margin:0 0 12px;font-size:15px">${t}</p>`;
function layout(o: { kicker: string; heading: string; body: string; button?: { label: string; path: string }; footer: string }) {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:${CREAM};font-family:Arial,Helvetica,sans-serif;color:${INK};line-height:1.6">
  <div style="max-width:560px;margin:0 auto;padding:28px 16px">
    <div style="background:${SUN};border:3px solid ${INK};border-bottom:0;border-radius:18px 18px 0 0;padding:18px 24px">
      <p style="margin:0;font-size:22px;font-weight:900;letter-spacing:-0.5px">Techno-<span style="color:${PINK}">aiMBiAtion</span> 2027</p>
      <p style="margin:2px 0 0;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase">16th edition &middot; OPJU</p>
    </div>
    <div style="background:#fff;border:3px solid ${INK};border-radius:0 0 18px 18px;padding:26px 24px;box-shadow:6px 6px 0 ${INK}">
      <p style="display:inline-block;margin:0 0 10px;padding:3px 10px;background:${INK};color:${SUN};font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;border-radius:999px">${o.kicker}</p>
      <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25">${o.heading}</h1>
      ${o.body}
      ${o.button ? `<p style="margin:22px 0 4px"><a href="${SITE_URL}${o.button.path}" style="display:inline-block;background:${TEAL};color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border:2px solid ${INK};border-radius:12px;box-shadow:3px 3px 0 ${INK}">${o.button.label} &rarr;</a></p>` : ""}
    </div>
    <p style="font-size:12px;color:${INK}a6;text-align:center;margin:20px 0 0">${o.footer}<br/>&copy; 2027 Techno-aiMBiAtion &middot; <a href="${SITE_URL}" style="color:${TEAL}">technoaimbiation.opju.ac.in</a></p>
  </div>
</body></html>`;
}
const otpBox = (otp: string) =>
  `<div style="margin:20px 0;padding:18px;text-align:center;background:${CREAM};border:3px dashed ${INK};border-radius:14px">
    <p style="margin:0 0 4px;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${TEAL}">Your code</p>
    <p style="margin:0;font-family:'Courier New',monospace;font-size:36px;font-weight:bold;letter-spacing:10px">${esc(otp)}</p>
    <p style="margin:6px 0 0;font-size:12px">Valid for 10 minutes</p>
  </div>`;

export async function sendWelcomeEmail(recipientEmail: string, otp: string): Promise<void> {
  await transporter.sendMail({
    to: recipientEmail,
    subject: "Welcome to Techno-aiMBiAtion 2027!",
    html: layout({
      kicker: "Verify your email",
      heading: "You're almost in!",
      body: p("Thanks for registering for Techno-aiMBiAtion 2027. Enter this code on the website to verify your email:") + otpBox(otp) + p("Didn't sign up? You can ignore this email."),
      footer: "You get this because someone used this address to register on our website.",
    }),
  });
}

export async function sendResetPasswordEmail(recipientEmail: string, otp: string): Promise<void> {
  await transporter.sendMail({
    to: recipientEmail,
    subject: "Reset Your Password — Techno-aiMBiAtion 2027",
    html: layout({
      kicker: "Password reset",
      heading: "Reset your password",
      body: p("We got a request to reset your Techno-aiMBiAtion 2027 password. Use this code to set a new one:") + otpBox(otp) + p("Didn't ask for this? Ignore this email and your password stays the same."),
      footer: "You get this because a password reset was requested for your account.",
    }),
  });
}

/**
 * A short notice to a participant (invites, payment confirmations). Text is escaped, so names and event names
 * can't inject HTML. Never throws: a failed email must not undo the action that triggered it.
 */
export async function sendNoticeEmail(to: string, n: { subject: string; heading: string; lines: string[]; button?: { label: string; path: string } }): Promise<void> {
  try {
    await transporter.sendMail({
      to,
      subject: `${n.subject} — Techno-aiMBiAtion 2027`,
      html: layout({
        kicker: esc(n.subject),
        heading: esc(n.heading),
        body: n.lines.map((l) => p(esc(l))).join(""),
        button: n.button && { label: esc(n.button.label), path: n.button.path },
        footer: "You get this because you have an account on the Techno-aiMBiAtion 2027 website.",
      }),
    });
  } catch (e) {
    console.error("notice email failed", to, n.subject, e instanceof Error ? e.message : e);
  }
}
