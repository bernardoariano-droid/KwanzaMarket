export function getGoogleMapsApiKey(): string {
  const viteKey = (import.meta.env?.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';
  const processKey =
    (typeof process !== 'undefined' &&
      (process.env?.GOOGLE_MAPS_API_KEY as string | undefined)) ||
    '';
  const globalKey =
    (globalThis as unknown as { GOOGLE_MAPS_API_KEY?: string }).GOOGLE_MAPS_API_KEY || '';

  return viteKey || processKey || globalKey;
}

export function reportPossibleQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const status = (err as { status?: unknown; code?: unknown })?.status;
  const code = (err as { code?: unknown })?.code;

  if (
    status === 429 ||
    code === 429 ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OverQuotaMapError') ||
    msg.includes('QuotaExceededError')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return true;
  }
  return false;
}
