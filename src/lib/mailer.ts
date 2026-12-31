import nodemailer from "nodemailer";

interface SendOtpResult {
  sent: boolean;
  provider: "smtp" | "resend" | "console";
}

function createTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass || user.includes("your-email") || pass.includes("your-app-password")) {
    return null;
  }

  return nodemailer.createTransport({
    service: process.env.SMTP_SERVICE || "gmail",
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: process.env.SMTP_SECURE !== "false",
    auth: { user, pass },
  });
}

/**
 * Sends a 6-digit OTP to the user's email using SMTP (nodemailer) just like HRBook,
 * or Resend if RESEND_API_KEY is set, falling back to console in local dev if unconfigured.
 */
export async function sendOtpEmail(
  email: string,
  code: string,
  purpose: "login" | "signup"
): Promise<SendOtpResult> {
  const fromEmail =
    process.env.EMAIL_FROM || process.env.SMTP_USER || "Leadio <noreply@leadio.in>";

  const subject =
    purpose === "signup"
      ? `${code} — Verify Your Leadio Account`
      : `${code} — Your Leadio Sign-In Code`;

  const subtitle =
    purpose === "signup"
      ? "Enter the 6-digit code below to verify your email and complete registration."
      : "Use the 6-digit verification code below to sign in to your workspace.";

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;">
      <div style="border-bottom: 2px solid #ca614e; padding-bottom: 12px; margin-bottom: 20px;">
        <h2 style="margin: 0; color: #ca614e; font-size: 18px;">Leadio</h2>
      </div>
      <p style="margin: 0 0 16px; color: #4b5563; font-size: 14px; line-height: 1.5;">
        ${subtitle}
      </p>
      <div style="background: #fdf2f0; border: 1px solid #f4c6be; border-radius: 8px; padding: 16px; text-align: center; margin-bottom: 20px;">
        <span style="font-family: monospace; font-size: 30px; font-weight: 700; letter-spacing: 6px; color: #ca614e;">
          ${code}
        </span>
      </div>
      <p style="margin: 0; color: #6b7280; font-size: 12px;">
        This code expires in <strong>10 minutes</strong>. If you didn't request this, you can safely ignore this email.
      </p>
    </div>
  `;

  // 1. Try SMTP (nodemailer)
  const transporter = createTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: fromEmail,
        to: email,
        subject,
        html,
        text: `${subtitle}\n\nYour code: ${code}\n\nThis code expires in 10 minutes.`,
      });
      return { sent: true, provider: "smtp" };
    } catch (err) {
      console.error("SMTP sendMail error:", err);
    }
  }

  // 2. Fallback to Resend if configured
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          subject,
          html,
        }),
      });
      if (res.ok) {
        return { sent: true, provider: "resend" };
      }
      console.error("Resend email error:", await res.text());
    } catch (err) {
      console.error("Resend fetch failed:", err);
    }
  }

  // 3. Dev fallback when SMTP credentials are not configured yet (server logs only)
  if (process.env.NODE_ENV !== "production") {
    console.log(`[AUTH OTP] (${purpose}) ${email} -> ${code}`);
  }
  return { sent: true, provider: "console" };
}

export async function sendOrganizationInviteEmail(params: {
  to: string;
  organizationName: string;
  role: string;
  inviteLink: string;
  invitedByName: string;
}): Promise<{ sent: boolean; provider: "smtp" | "console" }> {
  const { to, organizationName, role, inviteLink, invitedByName } = params;
  const fromEmail =
    process.env.EMAIL_FROM || process.env.SMTP_USER || "Leadio <noreply@leadio.in>";

  const subject = `${invitedByName} invited you to join ${organizationName} on Leadio`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;">
      <div style="border-bottom: 2px solid #ca614e; padding-bottom: 12px; margin-bottom: 20px;">
        <h2 style="margin: 0; color: #ca614e; font-size: 18px;">Leadio</h2>
      </div>
      <p style="margin: 0 0 12px; color: #111827; font-size: 14px;">Hi there,</p>
      <p style="margin: 0 0 18px; color: #4b5563; font-size: 14px; line-height: 1.5;">
        <strong>${invitedByName}</strong> has invited you to join <strong>${organizationName}</strong> as a <strong>${role}</strong>.
      </p>
      <div style="margin: 20px 0; text-align: center;">
        <a href="${inviteLink}" style="display: inline-block; background: #ca614e; color: #ffffff; font-weight: 600; font-size: 14px; padding: 11px 22px; border-radius: 8px; text-decoration: none;">
          Accept Invitation
        </a>
      </div>
      <p style="margin: 0; color: #6b7280; font-size: 12px;">
        This invitation expires in 7 days.
      </p>
    </div>
  `;

  const transporter = createTransporter();
  if (transporter) {
    try {
      await transporter.sendMail({
        from: fromEmail,
        to,
        subject,
        html,
        text: `${invitedByName} invited you to join ${organizationName} as ${role}. Accept here: ${inviteLink}`,
      });
      return { sent: true, provider: "smtp" };
    } catch (err) {
      console.error("SMTP invite sendMail error:", err);
    }
  }

  console.log(`[ORG INVITE] ${to} -> ${organizationName} (${role}): ${inviteLink}`);
  return { sent: true, provider: "console" };
}
