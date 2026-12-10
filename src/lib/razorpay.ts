export const razorpayKeyId = import.meta.env.VITE_RAZORPAY_KEY_ID || '';
export const razorpayOrderEndpoint = import.meta.env.VITE_RAZORPAY_ORDER_ENDPOINT || '';
export const razorpayConfigured = Boolean(razorpayKeyId);

export interface RazorpaySuccessResult {
  paymentId: string;
  orderId?: string;
  signature?: string;
  paidAt: number;
}

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  notes?: Record<string, string>;
  theme?: { color?: string };
  handler: (response: RazorpayHandlerResponse) => void;
  modal?: { ondismiss?: () => void };
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => {
      open: () => void;
      on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
    };
  }
}

let scriptPromise: Promise<void> | null = null;

export function loadRazorpayScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser window unavailable.'));
  if (window.Razorpay) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Could not load Razorpay Checkout. Check your internet connection.'));
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

async function createServerOrder(amountPaise: number, bookingId: string): Promise<string | undefined> {
  if (!razorpayOrderEndpoint) return undefined;
  const response = await fetch(razorpayOrderEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: amountPaise, currency: 'INR', receipt: bookingId }),
  });
  if (!response.ok) throw new Error('Unable to create Razorpay order on server.');
  const data = (await response.json()) as { orderId?: string; id?: string };
  return data.orderId || data.id;
}

export async function openRazorpayCheckout(params: {
  bookingId: string;
  listingTitle: string;
  amountInr: number;
  farmerName: string;
  farmerEmail: string;
  farmerPhone: string;
}): Promise<RazorpaySuccessResult> {
  if (!razorpayConfigured) {
    throw new Error('Razorpay Test Key ID is not configured yet.');
  }

  await loadRazorpayScript();
  const RazorpayCtor = window.Razorpay;
  if (!RazorpayCtor) throw new Error('Razorpay Checkout failed to initialize.');

  const amountPaise = Math.round(params.amountInr * 100);
  const orderId = await createServerOrder(amountPaise, params.bookingId);

  return new Promise((resolve, reject) => {
    let settled = false;
    const instance = new RazorpayCtor({
      key: razorpayKeyId,
      amount: amountPaise,
      currency: 'INR',
      name: 'Farmly',
      description: `Equipment rental · ${params.listingTitle}`,
      ...(orderId ? { order_id: orderId } : {}),
      prefill: {
        name: params.farmerName,
        email: params.farmerEmail,
        contact: params.farmerPhone,
      },
      notes: {
        bookingId: params.bookingId,
        listing: params.listingTitle,
      },
      theme: { color: '#234b35' },
      handler: response => {
        settled = true;
        resolve({
          paymentId: response.razorpay_payment_id,
          orderId: response.razorpay_order_id,
          signature: response.razorpay_signature,
          paidAt: Date.now(),
        });
      },
      modal: {
        ondismiss: () => {
          if (!settled) reject(new Error('Payment was cancelled before completion.'));
        },
      },
    });

    instance.on('payment.failed', event => {
      if (!settled) {
        settled = true;
        reject(new Error(event.error?.description || 'Payment failed. Please try again.'));
      }
    });

    instance.open();
  });
}
