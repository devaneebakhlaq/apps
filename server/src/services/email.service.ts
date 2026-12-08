import { Resend } from 'resend';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

export function isResendConfigured(): boolean {
  return Boolean(env.resendApiKey && env.resendFrom);
}

export async function sendPasswordResetEmail(to: string, token: string): Promise<void> {
  if (!isResendConfigured() || !env.resendApiKey || !env.resendFrom) {
    throw new AppError(503, 'EMAIL_NOT_CONFIGURED', 'Password reset email is not configured');
  }
  const resend = new Resend(env.resendApiKey);
  const link = `${env.resetLinkBase}${env.resetLinkBase.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;
  const result = await resend.emails.send({
    from: env.resendFrom,
    to,
    subject: 'Reset your PocketDocs password',
    html: `
      <div style="font-family: Georgia, serif; color: #17221D; line-height: 1.5;">
        <h1 style="color: #16A36A; font-size: 22px;">PocketDocs</h1>
        <p>We received a request to reset your password.</p>
        <p><a href="${link}" style="display:inline-block;background:#16A36A;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;">Reset password</a></p>
        <p>This link expires in 30 minutes. If you did not ask for a reset, you can ignore this email.</p>
      </div>
    `,
    text: `Reset your PocketDocs password: ${link}\n\nThis link expires in 30 minutes.`,
  });
  if (result.error) {
    throw new AppError(502, 'EMAIL_FAILED', 'Could not send the password reset email');
  }
}
