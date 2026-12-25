import { readFileSync } from 'node:fs';
import { welcome, otpEmail, passwordChanged, receipt } from './emailTemplates.js';
import { Resend } from 'resend';
import SystemLog from '../models/SystemLog.js';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const FROM = `${process.env.RESEND_FROM_NAME || 'Fluent'} <${process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'}>`;

const logo = readFileSync(new URL('./fluent-logo.png', import.meta.url));

const sendEmail = async ({ to, subject, html, text, tag }) => {
  if (!resend) throw new Error('Email delivery is not configured.');

  try {
    const { data, error } = await resend.emails.send({
      from: FROM,
      to: [to],
      subject,
      html,
      text,
      attachments: [{ filename: 'fluent.png', content: logo, contentId: 'fluent-logo', contentType: 'image/png' }],
      tags: tag ? [{ name: 'category', value: tag }] : [],
    });

    if (error) {
      console.error('[EmailService] Failed to send email:', error.message || error);
      await SystemLog.create({
        level: 'error',
        message: `Email FAILED: "${subject}" → ${to}`,
        meta: { error: error.message || error, code: error.name },
      }).catch(() => {});
      return { success: false, error: error.message || 'Resend error' };
    }

    await SystemLog.create({
      level: 'info',
      message: `Email dispatched: "${subject}" → ${to}`,
      meta: { to, subject, resendId: data?.id },
    }).catch(() => {}); // don't fail if logging fails

    return { success: true, id: data?.id };
  } catch (error) {
    console.error('[EmailService] Unexpected error sending email:', error?.message);
    await SystemLog.create({
      level: 'error',
      message: `Email FAILED: "${subject}" → ${to}`,
      meta: { error: error?.message },
    }).catch(() => {});
    return { success: false, error: error?.message };
  }
};

export const sendWelcomeEmail = async user =>
  sendEmail({ to: user.email, ...welcome(user) });

export const sendOTPEmail = async (user, otp, type) =>
  sendEmail({ to: user.email, ...otpEmail(otp, type) });

export const sendPasswordChangedEmail = async user =>
  sendEmail({ to: user.email, ...passwordChanged(user) });

export const sendPaymentConfirmationEmail = async (user, credits, amount, paymentId) =>
  sendEmail({ to: user.email, ...receipt(user, credits, amount, paymentId) });
