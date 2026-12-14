import nodemailer from 'nodemailer';

/**
 * Sends a password reset email via configured SMTP, or logs cleanly in development.
 */
export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

  if (!hasSmtp) {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[Password Reset] To: ${to} | Link: ${resetUrl}`);
    }
    return { delivered: false, mode: 'development_preview' };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || '"NexusAdmin Security" <no-reply@nexusadmin.dev>',
    to,
    subject: 'Reset Your NexusAdmin Password',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #0f172a;">Password Reset Request</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset your password. Click the button below within 15 minutes:</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">
            Reset Password
          </a>
        </p>
        <p style="font-size:13px;color:#64748b;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { delivered: true, mode: 'smtp' };
}
