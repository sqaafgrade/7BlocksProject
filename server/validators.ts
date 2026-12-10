// ============================================================
// server/validators.ts
// Strict boundary type guards, numeric range checks, and sanitization
// Per SECURITY.md §3-4: control character stripping and zero untrusted input
// ============================================================

export interface ValidatedAdviceInput {
  equipmentId: string;
  equipmentTitle: string;
  equipmentType: string;
  pricePerDay: number;
  days: number;
  intendedUse: string;
  village: string;
  lang: string;
}

const ALLOWED_TYPES = new Set([
  'Tractor',
  'Harvester',
  'Seed Drill',
  'Water Pump',
  'Rotavator',
  'Sprayer',
]);
const ALLOWED_LANGS = new Set(['en', 'hi', 'es', 'ar']);
const CONTROL_CHAR_RE = new RegExp(
  '[' + String.fromCharCode(0) + '-' + String.fromCharCode(31) + ']',
  'g'
);

export function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHAR_RE, '').trim().slice(0, maxLen);
}

export function validateAdvicePayload(body: unknown): ValidatedAdviceInput | null {
  if (typeof body !== 'object' || body === null) return null;
  const obj = body as Record<string, unknown>;
  const equipmentId = sanitizeText(obj.equipmentId, 40);
  const equipmentTitle = sanitizeText(obj.equipmentTitle, 80);
  const equipmentType = sanitizeText(obj.equipmentType, 30);
  const intendedUse = sanitizeText(obj.intendedUse, 240);
  const village = sanitizeText(obj.village, 60);
  const lang = sanitizeText(obj.lang, 8) || 'en';
  if (!equipmentId || !equipmentTitle || !ALLOWED_TYPES.has(equipmentType)) return null;
  if (!village || !ALLOWED_LANGS.has(lang)) return null;
  if (!isFiniteNumber(obj.pricePerDay) || obj.pricePerDay <= 0 || obj.pricePerDay > 100000) return null;
  if (!isFiniteNumber(obj.days) || !Number.isInteger(obj.days) || obj.days < 1 || obj.days > 90) return null;
  return {
    equipmentId,
    equipmentTitle,
    equipmentType,
    pricePerDay: obj.pricePerDay,
    days: obj.days,
    intendedUse: intendedUse || 'Seasonal agricultural field work',
    village,
    lang,
  };
}
