const KEY = "signupLog";
const MAX = 3;
const WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours

// keeps only the sign-ups from the last 24 hours
function readLog() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY)) || [];
    const now = Date.now();
    return list.filter((t) => now - t < WINDOW_MS);
  } catch {
    return [];
  }
}

export function canSignUp() {
  return readLog().length < MAX;
}

export function recordSignUp() {
  const list = readLog();
  list.push(Date.now());
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage is blocked, ignore */
  }
}

// text like "5h 12m" for the message
export function waitText() {
  const list = readLog();
  if (list.length < MAX) return "";
  const ms = list[list.length - MAX] + WINDOW_MS - Date.now();
  const h = Math.floor(ms / 3600000);
  const m = Math.ceil((ms % 3600000) / 60000);
  return `${h}h ${m}m`;
}
export { canSignUp, recordSignUp, waitText };
