import { directLink, waDigits } from './send-links';

describe('directLink', () => {
  it('builds a WhatsApp click-to-chat link from an international number', () => {
    expect(waDigits('+1 (555) 010-2030')).toBe('15550102030');
    expect(waDigits('0044 20 7946 0000')).toBe('442079460000');
    expect(directLink('whatsapp', { phone: '+1 555 010 2030', email: null }, 'Hi there')).toBe(
      'https://wa.me/15550102030?text=Hi%20there',
    );
  });

  it('falls back to the share sheet without a usable number', () => {
    expect(directLink('whatsapp', { phone: null, email: null }, 'Hi')).toBeNull();
    expect(directLink('whatsapp', { phone: '123', email: null }, 'Hi')).toBeNull();
    expect(directLink('other', { phone: '+15550102030', email: null }, 'Hi')).toBeNull();
  });

  it('fills subject and body for email', () => {
    expect(directLink('email', { phone: null, email: 'ap@example.com' }, 'Body text', 'Payment reminder')).toBe(
      'mailto:ap%40example.com?subject=Payment%20reminder&body=Body%20text',
    );
  });

  it('fills the body for SMS', () => {
    expect(directLink('sms', { phone: '+1 555 010 2030', email: null }, 'Hi')).toBe('sms:+15550102030?body=Hi');
  });
});
