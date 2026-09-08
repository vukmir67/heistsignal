import 'server-only';
import { Resend } from 'resend';
export async function sendWelcome(email: string) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) return;
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: process.env.RESEND_FROM_EMAIL,
      to: email,
      subject: 'Your next video starts with a signal',
      text: `Welcome to HeistSignal. Your workspace is ready. Start with the Trend Radar, inspect the evidence behind a topic, and track your next idea.\n\n${process.env.NEXT_PUBLIC_APP_URL}/radar\n\nHeistSignal is independent and is not affiliated with Rockstar Games or Take-Two Interactive.`,
    });
    if (error) console.error('Welcome email delivery failed');
  } catch {
    console.error('Welcome email delivery failed');
  }
}
