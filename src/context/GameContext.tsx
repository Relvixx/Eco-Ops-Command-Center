// Game session: keep persistent activity separate from the ephemeral demo.
import { createContext, useContext, useReducer, useEffect } from 'react';
import type { ReactNode, Dispatch } from 'react';
import type { GameState, GameAction } from '../types';
import { ACTIONS } from '../types';
import { getDemoState } from '../constants/demoData';
import { loadState, saveState, initState, pruneLogsIfNeeded } from '../utils/storageManager';

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case ACTIONS.LOG_ACTIVITY: {
      const p = action.payload;
      return pruneLogsIfNeeded({
        ...state,
        baseHealth: p.newHP,
        streak: p.newStreak,
        todayNetHP: p.newTodayNetHP,
        lastActiveDate: p.newLastActiveDate,
        logs: [p.logEntry, ...state.logs],
      });
    }

    case ACTIONS.SET_AI_TIP: {
      const p = action.payload;
      if (!state.logs.some((log) => log.id === p.logId)) return state;
      return {
        ...state,
        logs: state.logs.map((log) =>
          log.id === p.logId ? { ...log, aiTip: p.tip, tipSource: p.tipSource } : log
        ),
      };
    }

    case ACTIONS.LOAD_DEMO:
      return pruneLogsIfNeeded(action.payload.demoState);
    case ACTIONS.RESET_BASE:
      return initState();
    default:
      return state;
  }
}

interface Session {
  live: GameState;
  demo: GameState | null;
}

type SessionAction = GameAction | { type: 'ENTER_DEMO' } | { type: 'EXIT_DEMO' };

function sessionReducer(session: Session, action: SessionAction): Session {
  if (action.type === 'ENTER_DEMO') {
    return session.demo ? session : { ...session, demo: getDemoState() };
  }
  if (action.type === 'EXIT_DEMO') {
    return { ...session, demo: null };
  }
  // The matching log ID routes delayed AI responses to their original session.
  if (action.type === ACTIONS.SET_AI_TIP) {
    return {
      live: gameReducer(session.live, action),
      demo: session.demo ? gameReducer(session.demo, action) : null,
    };
  }
  return session.demo
    ? { ...session, demo: gameReducer(session.demo, action) }
    : { ...session, live: gameReducer(session.live, action) };
}

interface GameContextType {
  state: GameState;
  dispatch: Dispatch<GameAction>;
  isDemoMode: boolean;
  enterDemo: () => void;
  exitDemo: () => void;
}

const GameContext = createContext<GameContextType | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [session, dispatch] = useReducer(sessionReducer, undefined, () => ({
    live: loadState() ?? initState(),
    demo: null,
  }));

  // Only live state is persisted, including any delayed live advisor response.
  useEffect(() => {
    saveState(session.live);
  }, [session.live]);

  return (
    <GameContext.Provider value={{
      state: session.demo ?? session.live,
      dispatch,
      isDemoMode: session.demo !== null,
      enterDemo: () => dispatch({ type: 'ENTER_DEMO' }),
      exitDemo: () => dispatch({ type: 'EXIT_DEMO' }),
    }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGameContext(): GameContextType {
  const context = useContext(GameContext);
  if (!context) throw new Error('useGameContext must be used within a GameProvider');
  return context;
}
