/**
 * Utility to resolve publicly accessible, non-restricted URLs.
 * In development container environments (ais-dev-*), external mobile devices
 * scanning QR codes would hit developer auth walls ("Access Denied").
 * This utility resolves the publicly accessible preview origin (ais-pre-*)
 * so that any phone camera or QR scanner can access and download freely.
 */

export function getPublicAppUrl(path: string = ''): string {
  if (typeof window === 'undefined') {
    return 'https://mm.solution.com' + path;
  }

  let origin = window.location.origin;

  // If in dev container (ais-dev-*), automatically resolve the publicly shareable preview origin (ais-pre-*)
  if (origin.includes('ais-dev-')) {
    origin = origin.replace('ais-dev-', 'ais-pre-');
  }

  if (!path) return origin;

  // If path already starts with hash or query or slash
  if (path.startsWith('/#') || path.startsWith('#') || path.startsWith('/?') || path.startsWith('?')) {
    return `${origin}${path.startsWith('/') ? path : '/' + path}`;
  }

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${origin}${cleanPath}`;
}

