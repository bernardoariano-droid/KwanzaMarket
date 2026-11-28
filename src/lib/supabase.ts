import { createClient } from '@supabase/supabase-js';

function stripQuotesAndWhitespace(value: string): string {
  return value.trim().replace(/^["'`]+|["'`]+$/g, '').trim();
}

function normalizeSupabaseUrl(rawUrl: string): string {
  const cleaned = stripQuotesAndWhitespace(rawUrl);
  if (!cleaned) return '';

  const withProtocol = /^https?:\/\//i.test(cleaned)
    ? cleaned
    : `https://${cleaned}`;

  try {
    const parsed = new URL(withProtocol);
    return parsed.origin;
  } catch {
    return withProtocol
      .replace(/\/(rest|auth|storage|functions)\/v1.*$/i, '')
      .replace(/\/+$/, '');
  }
}

function normalizeSupabaseKey(rawKey: string): string {
  return stripQuotesAndWhitespace(rawKey).replace(/[\r\n]+/g, '');
}

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
const rawSupabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';

export const SUPABASE_BASE_URL = normalizeSupabaseUrl(rawSupabaseUrl);
export const SUPABASE_ANON_KEY = normalizeSupabaseKey(rawSupabaseAnonKey);

let isValidUrl = false;
try {
  if (SUPABASE_BASE_URL) {
    const parsed = new URL(SUPABASE_BASE_URL);
    isValidUrl = parsed.protocol === 'https:' || parsed.protocol === 'http:';
  }
} catch {
  isValidUrl = false;
}

export const isSupabaseConfigured = Boolean(isValidUrl && SUPABASE_ANON_KEY);

let preferSameOriginProxy = false;

function getProxyUrl(targetUrl: string): string | null {
  if (typeof window === 'undefined' || !window.location?.origin) return null;
  if (!SUPABASE_BASE_URL || !targetUrl.startsWith(SUPABASE_BASE_URL)) return null;
  const suffix = targetUrl.slice(SUPABASE_BASE_URL.length);
  return `${window.location.origin}/api/supabase${suffix}`;
}

function isHtmlFallbackResponse(res: Response): boolean {
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  return ct.includes('text/html');
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 12000
): Promise<Response> {
  if (init.signal) {
    return globalThis.fetch(url, init);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await globalThis.fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function resilientFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const urlStr =
    typeof input === 'string'
      ? input
      : input instanceof URL
      ? input.toString()
      : input.url;

  const baseInit: RequestInit =
    input instanceof Request
      ? {
          method: init?.method ?? input.method,
          headers: init?.headers ?? input.headers,
          body: init?.body ?? (input.method !== 'GET' && input.method !== 'HEAD' ? await input.clone().arrayBuffer() : undefined),
          signal: init?.signal ?? input.signal,
          credentials: init?.credentials ?? input.credentials,
          mode: init?.mode ?? input.mode,
        }
      : { ...(init || {}) };

  const proxyUrl = getProxyUrl(urlStr);
  const targets: string[] = [];

  if (proxyUrl) {
    if (preferSameOriginProxy) {
      targets.push(proxyUrl, urlStr);
    } else {
      targets.push(urlStr, proxyUrl);
    }
  } else {
    targets.push(urlStr, urlStr);
  }

  let lastError: unknown;

  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    const isProxyTarget = Boolean(proxyUrl && target === proxyUrl);
    try {
      const response = await fetchWithTimeout(target, baseInit, isProxyTarget ? 15000 : 7000);
      // If a static host served index.html (SPA fallback) or 404 for /api/supabase, try direct instead
      if (isProxyTarget && (response.status === 404 || isHtmlFallbackResponse(response))) {
        preferSameOriginProxy = false;
        continue;
      }
      if (isProxyTarget) {
        preferSameOriginProxy = true;
      }
      return response;
    } catch (err) {
      lastError = err;
      if (i === 0 && target === urlStr && proxyUrl) {
        preferSameOriginProxy = true;
      }
      if (i < targets.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    }
  }

  throw lastError;
}

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_BASE_URL, SUPABASE_ANON_KEY, {
      global: {
        fetch: resilientFetch,
      },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
