/**
 * Pro unlock: one non-consumable in-app product sold through Google Play
 * Billing, checked on the phone only (no server).
 *
 * NOT CONNECTED YET. Selling Pro needs a Google Play developer account, a
 * product created in Play Console and a development build with a billing
 * library (for example expo-iap). None of that has been set up, because it
 * needs an account and a fee that the owner should decide on.
 *
 * Until then, `purchasePro` and `restorePro` report that the store isn't
 * ready. In development builds a test unlock is offered so Pro screens can be
 * tried.
 */

export const PRO_PRODUCT_ID = 'get_paid_pro';

/** Shown on the paywall until the store returns a localised price. */
export const PRO_PRICE_PLACEHOLDER = 'One-time price';

export type PurchaseResult =
  | { ok: true }
  | { ok: false; reason: 'cancelled' | 'not-configured' | 'error'; message: string };

export const billingReady = false;

export async function getProPrice(): Promise<string | null> {
  return null;
}

export async function purchasePro(): Promise<PurchaseResult> {
  return {
    ok: false,
    reason: 'not-configured',
    message: 'Purchases aren’t switched on in this build yet.',
  };
}

export async function restorePro(): Promise<PurchaseResult> {
  return {
    ok: false,
    reason: 'not-configured',
    message: 'Restoring needs the Google Play store, which isn’t connected in this build yet.',
  };
}
