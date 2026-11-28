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

async function resilientFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fetch(input, init);
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 350));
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
