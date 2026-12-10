// ============================================================
// src/test/api.test.ts
// Tier 5: Express 5 HTTP API, OWASP validation, SHA-256 cache, and SPA fallback tests
// ============================================================

import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createApp } from '../../server/app';

let server: Server;
let baseUrl = '';

describe('Express 5 HTTP API & Security Validation', () => {
  beforeAll(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('GET /api/health returns 200 ok with security headers', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    const body = (await res.json()) as { status: string };
    expect(body.status).toBe('ok');
  });

  it('POST /api/equipment-advice validates input and serves cached hit', async () => {
    const payload = {
      equipmentId: 'eq-1', equipmentTitle: 'Mahindra 575 DI', equipmentType: 'Tractor',
      pricePerDay: 1800, days: 2, intendedUse: 'Deep plowing', village: 'Rampur', lang: 'en',
    };
    const res1 = await fetch(`${baseUrl}/api/equipment-advice`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    expect(res1.status).toBe(200);
    const json1 = (await res1.json()) as { cached: boolean; costTips: string[] };
    expect(json1.cached).toBe(false);
    expect(json1.costTips.length).toBeGreaterThan(0);

    const res2 = await fetch(`${baseUrl}/api/equipment-advice`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    const json2 = (await res2.json()) as { cached: boolean };
    expect(json2.cached).toBe(true);
  });

  it('POST /api/equipment-advice rejects invalid equipmentType and out-of-range days', async () => {
    const badType = await fetch(`${baseUrl}/api/equipment-advice`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ equipmentId: 'x', equipmentTitle: 'Y', equipmentType: 'Jet', pricePerDay: 100, days: 2, village: 'Rampur', lang: 'en' }),
    });
    expect(badType.status).toBe(400);

    const badDays = await fetch(`${baseUrl}/api/equipment-advice`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ equipmentId: 'x', equipmentTitle: 'Y', equipmentType: 'Tractor', pricePerDay: 100, days: 999, village: 'Rampur', lang: 'en' }),
    });
    expect(badDays.status).toBe(400);
  });

  it('GET Express 5 named wildcard route returns 200 fallback safely', async () => {
    const res = await fetch(`${baseUrl}/unknown-spa-route`);
    expect(res.status).toBe(200);
  });
});
