import type { Channel } from './types';

/** Digits only, as WhatsApp's click-to-chat link wants (country code, no +). */
export function waDigits(phone: string): string {
  return phone.replace(/[^0-9]/g, '').replace(/^00/, '');
}

/**
 * A deep link that opens the client's own app with the message filled in, or
 * null when the share sheet is the right route (no contact saved, or "other").
 * No messaging API is used: the person presses send in their own app.
 */
export function directLink(
  channel: Channel,
  contact: { phone: string | null; email: string | null },
  message: string,
  subject?: string,
): string | null {
  const text = encodeURIComponent(message);
  switch (channel) {
    case 'whatsapp': {
      const digits = contact.phone ? waDigits(contact.phone) : '';
      // A number needs its country code (at least 8 digits) for wa.me to work.
      return digits.length >= 8 ? `https://wa.me/${digits}?text=${text}` : null;
    }
    case 'email': {
      if (!contact.email) return null;
      const s = subject ? `subject=${encodeURIComponent(subject)}&` : '';
      return `mailto:${encodeURIComponent(contact.email.trim())}?${s}body=${text}`;
    }
    case 'sms': {
      if (!contact.phone) return null;
      return `sms:${contact.phone.replace(/[^0-9+]/g, '')}?body=${text}`;
    }
    default:
      return null;
  }
}

/** Masks all but the last 3 digits for display: "+1 555 •••• 218". */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  if (digits.length <= 4) return phone;
  return `${phone.trim().slice(0, Math.min(6, phone.trim().length - 3))} •••• ${digits.slice(-3)}`;
}
