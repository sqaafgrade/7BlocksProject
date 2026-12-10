// ============================================================
// server.ts
// Production and development entry point for Express 5 backend gateway
// ============================================================

import 'dotenv/config';
import { createApp } from './server/app';

const PORT = Number(process.env.PORT) || 3001;
const app = createApp();

app.listen(PORT, () => {
  console.log(`[AgriShare Local] Express 5 server listening on http://localhost:${PORT}`);
});
