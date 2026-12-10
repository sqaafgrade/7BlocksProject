import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createRazorpayOrder, readJsonBody, sendBrevoEmail } from './server/api.mjs';

function farmlyApiPlugin() {
  return {
    name: 'farmly-api-middleware',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      server.middlewares.use('/api/send-email', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const result = await sendBrevoEmail({
            apiKey: env.BREVO_API_KEY || process.env.BREVO_API_KEY || '',
            senderEmail: env.BREVO_SENDER_EMAIL || process.env.BREVO_SENDER_EMAIL || 'vinay123bhadane@gmail.com',
            senderName: 'Farmly',
            toEmail: body.toEmail,
            toName: body.toName,
            subject: body.subject,
            htmlContent: body.htmlContent,
          });
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Email dispatch failed' }));
        }
      });

      server.middlewares.use('/api/razorpay-order', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const result = await createRazorpayOrder({
            keyId: env.VITE_RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || '',
            keySecret: env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_KEY_SECRET || '',
            amountPaise: Number(body.amount),
            currency: body.currency || 'INR',
            receipt: String(body.receipt || ''),
          });
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Razorpay order failed' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), farmlyApiPlugin()],
  build: {
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/firebase')) return 'firebase';
          if (id.includes('node_modules/lucide-react')) return 'icons';
          if (id.includes('node_modules/react')) return 'react-vendor';
        },
      },
    },
  },
});
