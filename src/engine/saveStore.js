// LocalStorage persistence & recent-sessions log (Game-Anything continue/restart & session history support)

const SAVE_KEY = 'cs300_save_v1';
const HISTORY_KEY = 'cs300_sessions_v1';

export function loadSavedState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.regionId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function persistState(state) {
  try {
    const snapshot = {
      version: 1,
      savedAt: Date.now(),
      regionId: state.regionId,
      stratumIndex: state.stratumIndex,
      playerX: state.playerX,
      playerY: state.playerY,
      collectedShards: Array.from(state.collectedShards),
      talkedNpcs: Array.from(state.talkedNpcs),
      inspectedRelics: Array.from(state.inspectedRelics),
      visitedRegions: Array.from(state.visitedRegions),
      solvedPropositions: Array.from(state.solvedPropositions),
      simHistory: state.simHistory || {},
      epilogueViewed: !!state.epilogueViewed,
      stepsTaken: state.stepsTaken || 0,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota or headless storage restrictions
  }
}

export function clearSavedState() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {}
}

export function recordSessionSummary(entry) {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = [entry, ...(Array.isArray(list) ? list : [])].slice(0, 5);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function getRecentSessions() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
