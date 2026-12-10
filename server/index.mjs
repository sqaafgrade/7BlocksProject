import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRazorpayOrder, readJsonBody, sendBrevoEmail } from './api.mjs';

const distDir = join(process.cwd(), 'dist');
const port = Number(process.env.PORT || 3000);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webmanifest': 'application/manifest+json',
};

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

const server = createServer(async (req, res) => {
  try {
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'POST' && urlPath === '/api/send-email') {
      const body = await readJsonBody(req);
      const result = await sendBrevoEmail({
        apiKey: process.env.BREVO_API_KEY || '',
        senderEmail: process.env.BREVO_SENDER_EMAIL || 'vinay123bhadane@gmail.com',
        senderName: 'Farmly',
        toEmail: body.toEmail,
        toName: body.toName,
        subject: body.subject,
        htmlContent: body.htmlContent,
      });
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && urlPath === '/api/razorpay-order') {
      const body = await readJsonBody(req);
      const result = await createRazorpayOrder({
        keyId: process.env.VITE_RAZORPAY_KEY_ID || '',
        keySecret: process.env.RAZORPAY_KEY_SECRET || '',
        amountPaise: Number(body.amount),
        currency: body.currency || 'INR',
        receipt: String(body.receipt || ''),
      });
      return sendJson(res, 200, result);
    }

    const safeRel = normalize(urlPath === '/' ? '/index.html' : urlPath).replace(/^(\.\.[/\\])+/, '');
    let targetPath = join(distDir, safeRel);
    try {
      const info = await stat(targetPath);
      if (info.isDirectory()) targetPath = join(distDir, 'index.html');
    } catch {
      targetPath = join(distDir, 'index.html');
    }

    const content = await readFile(targetPath);
    const ext = extname(targetPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': mimeTypes[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    });
    res.end(content);
  } catch (err) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : 'Server error' });
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Farmly server listening on http://0.0.0.0:${port}`);
});
