// @vitest-environment node
import { describe, it, expect, afterEach, vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import handler from '../api/apex-advisor';

async function call(method: string, body: unknown) {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  await handler({ method, body } as VercelRequest, { status } as unknown as VercelResponse);
  return { status, json };
}

const valid = { currentHP: 94, recentLogs: [{ category: 'Transport', action: 'Car – Petrol', hpChange: -6 }] };

describe('APEX endpoint validation without real API requests', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('rejects non-POST requests', async () => {
    expect((await call('GET', valid)).status).toHaveBeenCalledWith(405);
  });

  it('rejects invalid, nonfinite and unrecognized activity input', async () => {
    for (const body of [
      { ...valid, currentHP: NaN },
      { ...valid, currentHP: 151 },
      { ...valid, recentLogs: [] },
      { ...valid, recentLogs: [{ ...valid.recentLogs[0], hpChange: Infinity }] },
      { ...valid, recentLogs: [{ ...valid.recentLogs[0], action: 'Unknown action' }] },
    ]) {
      expect((await call('POST', body)).status).toHaveBeenCalledWith(400);
    }
  });

  it('returns fallback status to client when providers are not configured', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    vi.stubEnv('GROQ_API_KEY', '');
    const result = await call('POST', valid);
    expect(result.status).toHaveBeenCalledWith(503);
    expect(result.json).toHaveBeenCalledWith(expect.objectContaining({ source: 'fallback' }));
  });
});
