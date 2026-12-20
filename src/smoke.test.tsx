/**
 * Smoke test: renders every route through the real router and layouts with a fake store,
 * so a screen that crashes or renders nothing fails here instead of on a phone.
 */
import { renderRouter, screen } from 'expo-router/testing-library';
import 'react-native-gesture-handler/jestSetup';

import { buildLadder } from '@/domain/ladder';
import { addDays, today } from '@/domain/dates';
import { DEFAULT_SETTINGS, type Client, type Payment, type PaymentEvent, type Settings } from '@/domain/types';

const now = today();
const settings: Settings = { ...DEFAULT_SETTINGS, onboarded: true, name: 'Alex Rivera' };
const clients: Client[] = [
  { id: 1, name: 'Northwind Studio', phone: '+15550100', email: 'ap@example.com', channel: 'whatsapp', notes: null, templateSetId: null, createdAt: now },
  { id: 2, name: 'Blue Harbor', phone: null, email: 'pay@example.com', channel: 'email', notes: null, templateSetId: null, createdAt: now },
];
const payments: Payment[] = [
  { id: 1, clientId: 1, amountMinor: 120000, currency: 'USD', dueDate: addDays(now, -9), channel: 'whatsapp', note: 'Logo project', createdAt: now, paidOn: null, snoozedUntil: null, isSample: false },
  { id: 2, clientId: 2, amountMinor: 45000, currency: 'EUR', dueDate: addDays(now, 3), channel: 'email', note: null, createdAt: now, paidOn: null, snoozedUntil: null, isSample: false },
  { id: 3, clientId: 2, amountMinor: 30000, currency: 'EUR', dueDate: addDays(now, -20), channel: 'email', note: null, createdAt: now, paidOn: addDays(now, -2), snoozedUntil: null, isSample: false },
];
const events: PaymentEvent[] = [
  { id: 1, paymentId: 1, kind: 'reminder_sent', stage: 'friendly', channel: 'whatsapp', on: addDays(now, -9), createdAt: now },
];

const resolved = () => jest.fn(async () => {});
const mockStore = {
  clients,
  payments,
  events,
  settings,
  templates: [],
  ready: true,
  loadError: null,
  retryLoad: jest.fn(),
  ladder: buildLadder(settings),
  clientById: (id: number) => clients.find((c) => c.id === id),
  paymentById: (id: number) => payments.find((p) => p.id === id),
  eventsFor: (id: number) => events.filter((e) => e.paymentId === id),
  paymentsForClient: (id: number) => payments.filter((p) => p.clientId === id),
  templateSetById: () => undefined,
  updateSettings: resolved(),
  addPayment: jest.fn(async () => 4),
  editPayment: resolved(),
  markPaid: resolved(),
  markUnpaid: resolved(),
  logReminder: jest.fn(async () => 2),
  undoReminder: resolved(),
  snooze: resolved(),
  deletePayment: resolved(),
  restorePayment: resolved(),
  updateClient: resolved(),
  addSample: resolved(),
  removeSamples: resolved(),
  saveTemplateSet: jest.fn(async () => 1),
  deleteTemplateSet: resolved(),
  reload: resolved(),
  deleteAccount: resolved(),
};

// Signed in for the app routes; the auth routes set this to null.
let mockSession: { user: { id: string; email: string } } | null = { user: { id: 'u1', email: 'alex@example.com' } };

// expo-router's test kit mocks Reanimated with its bundled mock, which throws on load in this
// version and leaves an empty module. Skip its mocks file: Reanimated is mapped to a stub in the
// Jest config, and the kit's other mocks (gesture handler setup, imported above, and expo-linking)
// are repeated here.
jest.mock('expo-router/build/testing-library/mocks', () => ({}));
jest.mock('expo-linking', () => ({
  ...jest.requireActual('expo-linking'),
  createURL: (path: string) => 'yourscheme://' + path,
  resolveScheme: () => 'yourscheme',
  addEventListener: () => ({ remove() {} }),
}));

// expo-contacts builds a class on its native module at import, which Jest doesn't provide.
jest.mock('expo-contacts', () => ({ Contact: { presentPicker: jest.fn(async () => null) } }));

jest.mock('@/data/store', () => ({
  StoreProvider: ({ children }: { children: React.ReactNode }) => children,
  useStore: () => mockStore,
  onStoreError: () => () => {},
  clearCache: jest.fn(async () => {}),
  EMPTY: {},
}));
jest.mock('@/data/auth', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => ({ session: mockSession, isLoading: false }),
}));
let mockTester = false;
jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { signInWithPassword: jest.fn(), signUp: jest.fn(), signOut: jest.fn() },
    rpc: jest.fn(async (fn: string) => ({ data: fn === 'is_tester' ? mockTester : null, error: null })),
  },
  supabaseUrl: 'https://example.supabase.co',
}));
// Jest's native mock returns an empty object as the last notification response.
jest.mock('@/components/notification-responder', () => ({ NotificationResponder: () => null }));
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('@/notifications/scheduler', () => ({
  configureNotifications: jest.fn(async () => {}),
  requestNotificationPermission: jest.fn(async () => true),
  notificationsAllowed: jest.fn(async () => true),
  rescheduleAll: jest.fn(async () => {}),
}));

const routes: [string, string | RegExp][] = [
  ['/', /Northwind Studio/],
  ['/clients', /Blue Harbor/],
  ['/settings', /Settings|Profile/],
  ['/welcome', /Get Paid|paid/i],
  ['/setup', /.+/],
  ['/add', /.+/],
  ['/pro', /Pro/],
  ['/payment/1', /Northwind Studio/],
  ['/payment/1/send', /.+/],
  ['/payment/1/ladder', /.+/],
  ['/client/1', /Northwind Studio/],
  ['/settings/profile', /.+/],
  ['/settings/messages', /.+/],
  ['/settings/reminders', /.+/],
  ['/settings/account', /alex@example.com/],
  ['/settings/privacy', /.+/],
  ['/settings/templates', /.+/],
];

describe.each(routes)('route %s', (url, expected) => {
  it('renders content, not a blank or error screen', async () => {
    await renderRouter('./src/app', { initialUrl: url });
    const crash = screen.queryByText(/Your data is safe/);
    expect(crash ? String(crash.props.children) : null).toBeNull();
    expect(screen.getAllByText(expected).length).toBeGreaterThan(0);
  });
});

const authRoutes: [string, string | RegExp][] = [
  ['/', /Sign in/],
  ['/sign-in', /Sign in/],
  ['/sign-up', /Create your account/],
  ['/forgot-password', /Reset password/],
  ['/settings', /Sign in/], // app routes are guarded when signed out
];

describe.each(authRoutes)('signed out, route %s', (url, expected) => {
  beforeEach(() => {
    mockSession = null;
  });
  afterEach(() => {
    mockSession = { user: { id: 'u1', email: 'alex@example.com' } };
  });
  it('shows the account screens', async () => {
    await renderRouter('./src/app', { initialUrl: url });
    expect(screen.getAllByText(expected).length).toBeGreaterThan(0);
  });
});

describe('Pro test switch', () => {
  afterEach(() => {
    mockTester = false;
  });
  it('is hidden for ordinary accounts', async () => {
    await renderRouter('./src/app', { initialUrl: '/pro' });
    expect(screen.queryByText(/Test unlock/)).toBeNull();
  });
  it('shows for accounts on the server tester list', async () => {
    mockTester = true;
    await renderRouter('./src/app', { initialUrl: '/pro' });
    expect(await screen.findByText(/Test unlock/)).toBeTruthy();
  });
});
