import { money, prettyDate } from './domain';

export type OrderEmailType = 'new_order' | 'order_accepted' | 'order_rejected';

export async function sendOrderEmail(params: {
  type: OrderEmailType;
  toEmail: string;
  toName: string;
  listingTitle: string;
  start: string;
  end: string;
  total: number;
  otherPartyName: string;
  otherPartyPhone?: string;
  pickupOrDeliveryNote?: string;
  purpose?: string;
}): Promise<void> {
  if (!params.toEmail || params.toEmail.endsWith('@example.com')) return;

  const dateSpan = `${prettyDate(params.start)} – ${prettyDate(params.end)}`;
  const totalFormatted = money(params.total);

  let subject = '';
  let heading = '';
  let intro = '';
  let extraBlock = '';

  if (params.type === 'new_order') {
    subject = `New Farmly booking request: ${params.listingTitle}`;
    heading = 'You have a new rental request!';
    intro = `<strong>${params.otherPartyName}</strong> requested your <strong>${params.listingTitle}</strong> for <strong>${dateSpan}</strong> (Estimated total: <strong>${totalFormatted}</strong>).`;
    extraBlock = params.purpose
      ? `<p style="background:#f3f7ec;padding:12px;border-radius:8px;color:#234b35;"><strong>Planned use:</strong> ${escapeHtml(params.purpose)}</p>`
      : '';
  } else if (params.type === 'order_accepted') {
    subject = `Booking accepted: ${params.listingTitle} (${dateSpan})`;
    heading = 'Great news! Your rental request was accepted.';
    intro = `<strong>${params.otherPartyName}</strong> accepted your booking for <strong>${params.listingTitle}</strong> on <strong>${dateSpan}</strong> (${totalFormatted}).`;
    extraBlock = `<p style="background:#eef5e4;padding:12px;border-radius:8px;color:#173c29;"><strong>Owner contact:</strong> ${escapeHtml(params.otherPartyPhone || 'Available in dashboard')}<br/><strong>Meeting / pickup point:</strong> ${escapeHtml(params.pickupOrDeliveryNote || 'See dashboard')}</p>`;
  } else {
    subject = `Booking update: ${params.listingTitle} (${dateSpan})`;
    heading = 'Your rental request was declined.';
    intro = `<strong>${params.otherPartyName}</strong> could not accept your request for <strong>${params.listingTitle}</strong> on <strong>${dateSpan}</strong>. No dates were charged—browse nearby alternatives on Farmly anytime.`;
  }

  const htmlContent = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#fbfcf9;border:1px solid #dfe7d4;border-radius:12px;color:#233c2e;">
      <p style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#6b8163;margin:0 0 8px;">FARMLY EQUIPMENT SHARING</p>
      <h2 style="margin:0 0 12px;color:#173c29;">${heading}</h2>
      <p style="line-height:1.6;margin:0 0 14px;">${intro}</p>
      ${extraBlock}
      <p style="font-size:12px;color:#758076;margin-top:20px;border-top:1px solid #e2e7df;padding-top:12px;">
        Open your Farmly dashboard to view full booking and handover details.
      </p>
    </div>
  `;

  await fetch('/api/send-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      toEmail: params.toEmail,
      toName: params.toName,
      subject,
      htmlContent,
    }),
  }).catch(() => {
    /* Email network error must not roll back committed Firestore booking state. */
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
