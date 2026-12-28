// api/apex-advisor.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';

import { SYSTEM_PROMPT, buildUserPrompt } from '../src/utils/promptBuilder';
import { sanitize } from '../src/utils/sanitizer';
import { EMISSION_FACTORS } from '../src/constants/emissionFactors';
import type { Category } from '../src/types';

function isValidRequest(currentHP: unknown, recentLogs: unknown): boolean {
  if (typeof currentHP !== 'number' || !Number.isFinite(currentHP)) return false;
  if (currentHP < 0 || currentHP > 150) return false;
  if (!Array.isArray(recentLogs)) return false;
  if (recentLogs.length === 0 || recentLogs.length > 3) return false;
  const validCats = ['Transport', 'Food', 'Energy', 'Offset'];
  return recentLogs.every((l: unknown) => {
    if (typeof l !== 'object' || l === null) return false;
    const log = l as Record<string, unknown>;
    return (
      typeof log.action === 'string' &&
      log.action.length <= 100 &&
      validCats.includes(log.category as string) &&
      EMISSION_FACTORS[log.category as Category].some((factor) => factor.label === log.action) &&
      typeof log.hpChange === 'number' && Number.isFinite(log.hpChange) && Math.abs(log.hpChange) <= 1250
    );
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { currentHP, recentLogs } = req.body ?? {};

  if (!isValidRequest(currentHP, recentLogs)) {
    console.warn('[APEX] Invalid payload rejected');
    return res.status(400).json({ error: 'Invalid request body' });
  }

  const userPrompt = buildUserPrompt(currentHP as number, recentLogs);

  // Attempt 1: Gemini
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const genAI = new GoogleGenerativeAI(geminiKey);
      const model = genAI.getGenerativeModel(
        { model: process.env.GEMINI_MODEL || 'gemini-1.5-flash' },
        { timeout: 10000 }
      );
      const chat = model.startChat({
        history: [
          { role: 'user', parts: [{ text: SYSTEM_PROMPT }] },
          { role: 'model', parts: [{ text: 'APEX online. Awaiting operator status report.' }] },
        ],
      });
      const result = await chat.sendMessage(userPrompt);
      const tip = sanitize(result.response.text());
      if (tip.length > 10) {
        return res.status(200).json({ tip, source: 'gemini' });
      }
    } catch (err) {
      console.error('[APEX] Gemini failed:', (err as Error).message);
    }
  }

  // Attempt 2: Groq
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const groq = new Groq({ apiKey: groqKey });
      const completion = await groq.chat.completions.create({
        model: process.env.GROQ_MODEL || 'llama3-8b-8192',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 120,
        temperature: 0.7,
      });
      const tip = sanitize(completion.choices[0]?.message?.content ?? '');
      if (tip.length > 10) {
        return res.status(200).json({ tip, source: 'groq' });
      }
    } catch (err) {
      console.error('[APEX] Groq failed:', (err as Error).message);
    }
  }

  // Attempt 3: Tell client to display its own offline fallback
  console.warn('[APEX] All providers failed — triggering client fallback');
  return res.status(503).json({ error: 'All AI providers unavailable', source: 'fallback' });
}
