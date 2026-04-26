/**
 * reqtrace — Frontend per-page API call tracing + N+1 detection.
 *
 * Wraps the global fetch (or an axios instance) to count API calls per page,
 * detect N+1 patterns (same endpoint hit 3+ times), and store traces
 * to localStorage under key "reqtrace:logs".
 *
 * Wire:   import { installReqTrace } from '@/lib/reqtrace';
 *         installReqTrace();  // call once at app startup
 * Remove: delete the installReqTrace() call.
 */

const N1_THRESHOLD = 3;
const STORAGE_KEY = 'reqtrace:logs';
const MAX_LOGS = 500;

/** @type {Map<string, { url: string, count: number }[]>} */
const _pageTraces = new Map();

let _installed = false;

/**
 * Normalise a URL to a pattern by replacing path segments that look like IDs.
 * e.g. /api/v1/orders/42 → /api/v1/orders/:id
 */
function normaliseUrl(url) {
  try {
    const u = new URL(url, window.location.origin);
    const segments = u.pathname.split('/').map((seg) =>
      /^\d+$/.test(seg) || /^[0-9a-f-]{8,}$/i.test(seg) ? ':id' : seg
    );
    return `${u.origin}${segments.join('/')}`;
  } catch {
    return url;
  }
}

function currentPage() {
  return window.location.pathname + window.location.search;
}

function getPageCalls() {
  const page = currentPage();
  if (!_pageTraces.has(page)) {
    _pageTraces.set(page, []);
  }
  return _pageTraces.get(page);
}

function recordCall(method, url) {
  const pattern = `${method.toUpperCase()} ${normaliseUrl(url)}`;
  const calls = getPageCalls();
  const existing = calls.find((c) => c.url === pattern);
  if (existing) {
    existing.count++;
  } else {
    calls.push({ url: pattern, count: 1 });
  }
}

function detectN1() {
  const calls = getPageCalls();
  return calls.filter((c) => c.count >= N1_THRESHOLD);
}

function flushTrace(page, durationMs) {
  const calls = _pageTraces.get(page) || [];
  const totalCalls = calls.reduce((sum, c) => sum + c.count, 0);
  const n1 = calls.filter((c) => c.count >= N1_THRESHOLD);

  const record = {
    ts: new Date().toISOString(),
    page,
    total_api_calls: totalCalls,
    unique_patterns: calls.length,
    duration_ms: durationMs,
    n1_detected: n1.length > 0,
    n1_patterns: n1.map((c) => ({ pattern: c.url, count: c.count })),
  };

  // Store to localStorage
  try {
    const logs = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    logs.push(record);
    // Keep only the latest MAX_LOGS entries
    if (logs.length > MAX_LOGS) {
      logs.splice(0, logs.length - MAX_LOGS);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // storage full or unavailable — ignore
  }

  // Console warning for N+1
  if (n1.length > 0) {
    console.warn(
      `[reqtrace] N+1 detected on ${page}:`,
      n1.map((c) => `${c.url} (${c.count}x)`)
    );
  }

  _pageTraces.delete(page);
}

/**
 * Install reqtrace by monkey-patching window.fetch.
 * Call once at app startup (e.g. in main.jsx).
 */
export function installReqTrace() {
  if (_installed) return;
  _installed = true;

  const originalFetch = window.fetch;

  window.fetch = function reqtraceFetch(input, init) {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url || '';
    const method = init?.method || 'GET';
    recordCall(method, url);
    return originalFetch.apply(this, arguments);
  };

  // Also patch XMLHttpRequest for axios
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url) {
    this._reqtrace = { method, url: String(url) };
    return origOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function () {
    if (this._reqtrace) {
      recordCall(this._reqtrace.method, this._reqtrace.url);
    }
    return origSend.apply(this, arguments);
  };

  // Flush on page navigation (SPA route changes)
  let _currentPage = currentPage();
  let _pageStart = performance.now();

  const observer = new MutationObserver(() => {
    const newPage = currentPage();
    if (newPage !== _currentPage) {
      flushTrace(_currentPage, Math.round(performance.now() - _pageStart));
      _currentPage = newPage;
      _pageStart = performance.now();
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // Flush on unload
  window.addEventListener('beforeunload', () => {
    flushTrace(_currentPage, Math.round(performance.now() - _pageStart));
  });
}

/**
 * Get all stored trace logs.
 * @returns {Array} trace records
 */
export function getReqTraceLogs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

/**
 * Clear all stored trace logs.
 */
export function clearReqTraceLogs() {
  localStorage.removeItem(STORAGE_KEY);
}
