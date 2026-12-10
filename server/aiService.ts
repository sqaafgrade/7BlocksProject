// ============================================================
// server/aiService.ts
// Server-side Gemini AI advisory gateway with deterministic <10ms heuristic fallback
// Per SECURITY.md §1: API key never leaves server environment
// ============================================================

import { GoogleGenerativeAI } from '@google/generative-ai';
import type { ValidatedAdviceInput } from './validators';

export interface AdviceResult {
  summary: string;
  costTips: string[];
  safetyChecklist: string[];
  source: 'gemini' | 'heuristic';
  cached: boolean;
}

function buildHeuristicAdvice(input: ValidatedAdviceInput): AdviceResult {
  const total = input.pricePerDay * input.days;
  const groupShare = Math.round(total / 2);
  return {
    summary: `For ${input.days} day(s) of ${input.intendedUse} in ${input.village}, ${input.equipmentTitle} totals ${total} INR before delivery.`,
    costTips: [
      `Coordinate with a neighboring plot in ${input.village} to split daily rental (${groupShare} INR each) and share transport.`,
      'Confirm fuel responsibility (full-to-full vs. dry rate) before accepting handoff.',
    ],
    safetyChecklist: [
      `Inspect ${input.equipmentType} PTO guards, tires/hoses, and hydraulic linkages at pickup.`,
      'Record pre-rental meter reading and condition photos inside your booking notes.',
    ],
    source: 'heuristic',
    cached: false,
  };
}

function buildPrompt(input: ValidatedAdviceInput): string {
  return [
    'You are an agricultural equipment sharing advisor.',
    `Equipment: ${input.equipmentTitle} (${input.equipmentType}), ${input.pricePerDay} INR/day, ${input.days} days, village ${input.village}.`,
    `Intended use: ${input.intendedUse}. Language code: ${input.lang}.`,
    'Respond ONLY with strict JSON matching: {"summary":"...","costTips":["...","..."],"safetyChecklist":["...","..."]}.',
  ].join(' ');
}

export async function getEquipmentAdvice(input: ValidatedAdviceInput): Promise<AdviceResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== 'your_gemini_api_key_here') {
    try {
      const client = new GoogleGenerativeAI(apiKey);
      const model = client.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const res = await model.generateContent(buildPrompt(input));
      const match = res.response.text().match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]) as Partial<AdviceResult>;
        if (
          typeof parsed.summary === 'string' &&
          Array.isArray(parsed.costTips) &&
          Array.isArray(parsed.safetyChecklist)
        ) {
          return {
            summary: parsed.summary,
            costTips: parsed.costTips.slice(0, 3).map(String),
            safetyChecklist: parsed.safetyChecklist.slice(0, 3).map(String),
            source: 'gemini',
            cached: false,
          };
        }
      }
    } catch (err) {
      console.error('[AI GATEWAY] Heuristic fallback active:', err);
    }
  }
  return buildHeuristicAdvice(input);
}
