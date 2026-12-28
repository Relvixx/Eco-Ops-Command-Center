import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, screen, cleanup, waitFor } from '@testing-library/react';
import { GameProvider } from '../src/context/GameContext';
import ActivityIntelForm from '../src/components/ActivityIntelForm';
import { initState, saveState, loadState } from '../src/utils/storageManager';
import type { LogEntry } from '../src/types';

describe('activity to advisor integration', () => {
  beforeEach(() => {
    localStorage.clear();
    const logs: LogEntry[] = Array.from({ length: 4 }, (_, i) => ({
      id: `old-${i}`, timestamp: '2025-01-01T12:00:00Z', category: 'Transport',
      action: 'Car – Petrol', hpChange: -6, aiTip: 'Saved tip', tipSource: 'fallback',
    }));
    saveState({ ...initState(), baseHealth: 90, logs });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('sends updated HP and newest three summaries, without private log metadata', async () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(true);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true, json: async () => ({ tip: 'Review your activities. Pick a lower-impact option.', source: 'gemini' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<GameProvider><ActivityIntelForm /></GameProvider>);
    fireEvent.click(screen.getByRole('tab', { name: /food/i }));
    fireEvent.click(await screen.findByRole('radio', { name: /vegan meal/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, request] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/apex-advisor');
    const body = JSON.parse(request.body);
    expect(body.currentHP).toBe(89);
    expect(body.recentLogs).toEqual([
      { category: 'Food', action: 'Vegan Meal', hpChange: -1 },
      { category: 'Transport', action: 'Car – Petrol', hpChange: -6 },
      { category: 'Transport', action: 'Car – Petrol', hpChange: -6 },
    ]);
    await waitFor(() => expect(loadState()?.logs[0].tipSource).toBe('gemini'));
  });

  it('logs successfully offline and persists a fallback tip without fetching', async () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(<GameProvider><ActivityIntelForm /></GameProvider>);
    fireEvent.click(screen.getByRole('tab', { name: /food/i }));
    fireEvent.click(await screen.findByRole('radio', { name: /vegan meal/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Log activity' }));
    await waitFor(() => {
      expect(loadState()?.baseHealth).toBe(89);
      const persisted = JSON.parse(localStorage.getItem('eco_ops_v1')!);
      expect(persisted.logs[0].aiTip).not.toBe('');
      expect(persisted.logs[0].tipSource).toBe('fallback');
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
