/**
 * Get Paid's privacy policy, in one place.
 *
 * scripts/site/build-site.mjs turns it into the privacy page of the Get Paid website
 * (site/privacy/), which the app and the Play Store listing link to. After editing, run:
 *   node --experimental-strip-types --import ./scripts/site/register.mjs scripts/site/build-site.mjs
 * A unit test fails if the website and this file disagree.
 *
 * Keep every statement true to the code: what is stored on the server
 * (supabase/migrations, src/data/repo.ts), what stays on the phone (src/data/store.tsx,
 * src/notifications/) and who it goes to. Keep it global: no country or region.
 * No React Native imports here, so Node can load it.
 */

import { COMPANY_NAME, SITE_PAGES, SUPPORT_EMAIL } from '@/lib/site';

/** Who runs Get Paid and how to reach them. */
export const DEVELOPER_NAME = COMPANY_NAME;
export const CONTACT_EMAIL = SUPPORT_EMAIL;

/** Where the policy is served (the Get Paid website). */
export const PRIVACY_POLICY_URL = SITE_PAGES.privacy;

export const POLICY_UPDATED = '24 December 2026';

/** A paragraph, or a bulleted list. */
export type PolicyBlock = string | string[];

export type PolicySection = {
  /** Stable anchor on the web page, e.g. #delete-your-data. */
  id: string;
  heading: string;
  blocks: PolicyBlock[];
};

export const POLICY_INTRO =
  `Get Paid is an app that helps freelancers keep track of payments clients owe them and send polite reminders. It is made by ${DEVELOPER_NAME} ("we", "us"). ` +
  'This policy explains what information the app collects, where it is kept, who can see it and how you can delete it.';

export const POLICY_SECTIONS: PolicySection[] = [
  {
    id: 'short-version',
    heading: 'The short version',
    blocks: [
      [
        'We collect only what Get Paid needs to track your payments and help you chase them.',
        'Your clients, payments and settings are saved to your Get Paid account on our servers, so they are there when you sign in on a new phone.',
        'Each account can see only its own information. We do not sell it, show ads, or use analytics or advertising trackers.',
        'Get Paid never sends a message to your clients by itself. Reminders open in your own app (WhatsApp, email, SMS or another app) and you press send.',
        'You can delete your account and everything stored with it at any time from Settings.',
      ],
    ],
  },
  {
    id: 'what-we-collect',
    heading: 'What we collect and keep on our servers',
    blocks: [
      'When you use Get Paid, we store the following with your account:',
      [
        'Account: your email address, your password and, if you give one, your name. Passwords are stored by our sign-in provider in scrambled (hashed) form, so we never see them.',
        'Your profile and settings: the name you sign messages with, your default currency, the payment details you choose to add to reminders (for example how clients can pay you), your message tone and timing, reminder times, theme and similar choices.',
        'Clients: the clients you add, with their name and, if you add them, their phone number, email address, preferred way to be contacted and your notes about them.',
        'Payments: each payment you track (amount, currency, due date, how you contact the client, your note, the day it was paid and any snooze), and a history of what happened to it, such as which reminder you sent, on which day and by which channel.',
        'Message templates: if you have Pro and write your own reminder messages, the text of those templates.',
        'Pro: whether Pro is unlocked on your account.',
      ],
      'Your clients’ names and contact details are information about other people. Add only what you need to chase a payment, and only use it to contact them about money they owe you.',
    ],
  },
  {
    id: 'on-your-phone',
    heading: 'What stays on your phone',
    blocks: [
      [
        'A copy of your clients, payments and settings, so the app opens straight away and you can read it without internet. It is removed when you sign out or delete your account in the app.',
        'Your payment reminders and daily summary, which are scheduled on the phone itself. They show client names and amounts on your phone only.',
        'Your sign-in session, so you stay signed in.',
      ],
      'Contacts: Get Paid can read your contacts only when you choose to pick one, to fill in a client’s name, phone number or email. Only the contact you pick is used, and only the details you then save are stored with your account. Your contact list is never uploaded.',
    ],
  },
  {
    id: 'how-we-use-it',
    heading: 'How we use your information',
    blocks: [
      [
        'To show your payments, work out which reminder is due next and fill in your reminder messages.',
        'To keep your information in sync across the phones you sign in on.',
        'To apply the free plan’s client limit and Pro.',
        'To send account emails you ask for, such as confirming your email address or resetting your password.',
        'To keep the service working and secure.',
      ],
      'We do not use your information for advertising, profiling or selling, and Get Paid contains no analytics or advertising software.',
    ],
  },
  {
    id: 'who-can-see-it',
    heading: 'Who can see your information',
    blocks: [
      'Only you. Get Paid has no sharing features, and database rules let each account read and change only its own information.',
      'When you send a reminder, Get Paid hands the message text to the app you choose, such as WhatsApp, your email app or your SMS app. From then on, that app and the person you send it to have the message, under their own terms. Get Paid does not see or keep what happens after that.',
      'Service providers that run parts of Get Paid for us, only to provide the app:',
      [
        'Supabase stores your account and app information, handles sign-in and sends account emails.',
        'Expo delivers app updates. When the app checks for an update, Expo receives basic technical details such as the app version and the type of phone.',
        'Google Play delivers the app and, when you buy Pro, handles the payment. Google takes the payment, so we never see your card or payment details.',
      ],
      'We may also share information if the law requires it. We never sell it.',
    ],
  },
  {
    id: 'phone-permissions',
    heading: 'Phone permissions',
    blocks: [
      [
        'Notifications: to remind you when a payment falls due and when a reminder is ready to send.',
        'Contacts: only when you choose to pick a client from your contacts.',
      ],
      'You can turn either of these off in your phone’s settings. Get Paid still works, but you won’t get reminders, or you will type client details yourself.',
    ],
  },
  {
    id: 'security',
    heading: 'How we protect it',
    blocks: [
      'Information travels between the app and our servers over encrypted connections (HTTPS). Database rules let each account read only its own information. No system is perfectly secure, but we work to keep your information safe.',
      'Our servers and our providers may be in a different country from you, and your information may be processed there to provide the service.',
    ],
  },
  {
    id: 'delete-your-data',
    heading: 'Keeping and deleting your information',
    blocks: [
      'We keep your information while you have an account. When you delete a payment in the app, it is removed from our servers the next time the app loads your information. You can delete everything at any time:',
      [
        'In the app: open Settings, then Account, then Delete account. This removes your account, profile, settings, clients, payments, payment history and templates from our servers straight away, and clears the copy on that phone.',
        `Without the app: email ${CONTACT_EMAIL} from the email address on your account and ask us to delete it. We will delete it and tell you when it is done. The steps are also at ${SITE_PAGES.deleteData}.`,
      ],
      'Copies may remain in our provider’s routine backups for a short time before they are overwritten. Google Play keeps its own record of a Pro purchase under Google’s privacy policy.',
    ],
  },
  {
    id: 'your-choices',
    heading: 'Your choices and rights',
    blocks: [
      'You can see and change your information in the app at any time. You can also email us to ask for a copy of it, to correct it or to delete it. Depending on where you live, you may have more rights over your information, such as objecting to how it is used, and you can complain to your local data protection authority.',
    ],
  },
  {
    id: 'children',
    heading: 'Children',
    blocks: [
      'Get Paid is a tool for people who work for clients. It is not directed at children under 13, and we do not knowingly collect information from children under 13 (or the minimum age in your country). If you think a child has created an account, email us and we will delete it.',
    ],
  },
  {
    id: 'changes',
    heading: 'Changes to this policy',
    blocks: ['If we change this policy, we will update this page and the date at the top.'],
  },
  {
    id: 'contact',
    heading: 'Contact us',
    blocks: [`Questions about privacy or your information: ${CONTACT_EMAIL}.`],
  },
];
