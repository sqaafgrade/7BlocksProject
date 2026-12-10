export async function sendBrevoEmail({
  apiKey,
  senderEmail,
  senderName = 'Farmly',
  toEmail,
  toName,
  subject,
  htmlContent,
}) {
  if (!apiKey) {
    return { skipped: true, reason: 'BREVO_API_KEY is not configured on server.' };
  }
  if (!senderEmail || !toEmail || !subject || !htmlContent) {
    throw new Error('Missing required email fields (senderEmail, toEmail, subject, htmlContent).');
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: toEmail, ...(toName ? { name: toName } : {}) }],
      subject,
      htmlContent,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Brevo API error (${response.status})`);
  }
  return { sent: true, messageId: data.messageId || '' };
}

export async function createRazorpayOrder({ keyId, keySecret, amountPaise, currency = 'INR', receipt }) {
  if (!keyId || !keySecret) {
    return { skipped: true, reason: 'Server Razorpay credentials are not configured.' };
  }
  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ amount: amountPaise, currency, receipt }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error?.description || `Razorpay order creation failed (${response.status})`);
  }
  return data;
}

export async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}
