import { StrictMode } from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, screen, cleanup } from '@testing-library/react';
import { GameProvider, useGameContext } from '../src/context/GameContext';
import DemoControls from '../src/components/DemoControls';
import { initState, saveState, loadState } from '../src/utils/storageManager';
import { ACTIONS } from '../src/types';
import type { LogEntry } from '../src/types';

const log: LogEntry = {
  id: 'live-1', timestamp: '2025-06-21T12:00:00Z', category: 'Food',
  action: 'Vegan Meal', hpChange: -1, aiTip: 'Original tip', tipSource: 'fallback',
};

function SessionProbe() {
  const { state, dispatch } = useGameContext();
  return <>
    <DemoControls />
    <output data-testid="health">{state.baseHealth}</output>
    <output data-testid="logs">{state.logs.map((entry) => entry.id).join(',')}</output>
    <button onClick={() => dispatch({
      type: ACTIONS.LOG_ACTIVITY,
      payload: {
        logEntry: { ...log, id: 'demo-extra' },
        newHP: 61, newStreak: 0, newTodayNetHP: -1,
        newLastActiveDate: '2025-06-21',
      },
    })}>Log demo activity</button>
    <button onClick={() => dispatch({
      type: ACTIONS.SET_AI_TIP, payload: { logId: 'live-1', tip: 'Delayed live tip', tipSource: 'fallback' },
    })}>Resolve live tip</button>
  </>;
}

describe('game session persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    saveState({ ...initState(), baseHealth: 90, logs: [log] });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('restores saved state on initial render and isolates demo logs', () => {
    render(<StrictMode><GameProvider><SessionProbe /></GameProvider></StrictMode>);
    expect(screen.getByTestId('health')).toHaveTextContent('90');
    const original = localStorage.getItem('eco_ops_v1');
    fireEvent.click(screen.getByRole('button', { name: 'Load demo mode' }));
    expect(screen.getByTestId('health')).toHaveTextContent('62');
    fireEvent.click(screen.getByRole('button', { name: 'Log demo activity' }));
    expect(screen.getByTestId('logs')).toHaveTextContent('demo-extra');
    expect(localStorage.getItem('eco_ops_v1')).toBe(original);
    fireEvent.click(screen.getByRole('button', { name: 'Exit demo mode' }));
    expect(screen.getByTestId('health')).toHaveTextContent('90');
    expect(screen.getByTestId('logs')).toHaveTextContent('live-1');
    expect(screen.getByTestId('logs')).not.toHaveTextContent('demo-extra');
    expect(localStorage.getItem('eco_ops_v1')).toBe(original);
  });

  it('routes a delayed live tip to its saved log during demo', () => {
    render(<GameProvider><SessionProbe /></GameProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Load demo mode' }));
    fireEvent.click(screen.getByRole('button', { name: 'Resolve live tip' }));
    expect(loadState()?.logs[0].aiTip).toBe('Delayed live tip');
    expect(loadState()?.logs[0].id).toBe('live-1');
    fireEvent.click(screen.getByRole('button', { name: 'Exit demo mode' }));
    expect(screen.getByTestId('logs')).toHaveTextContent('live-1');
  });

  it('does not reset live history without explicit confirmation', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<GameProvider><SessionProbe /></GameProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Reset saved base' }));
    expect(loadState()?.baseHealth).toBe(90);
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Reset saved base' }));
    expect(loadState()?.baseHealth).toBe(100);
    expect(loadState()?.logs).toEqual([]);
  });
});
