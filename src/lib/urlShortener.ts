import { getPublicAppUrl } from './appUrl';

// In-memory cache for ultra-fast instant lookups
const shortUrlCache = new Map<string, string>();

/**
 * Generates or retrieves a shortened URL for any target path or full URL.
 * Automatically tries server-side shortening via TinyURL/is.gd with fallback to concise vanity format.
 */
export async function getShortUrl(targetPathOrUrl: string = '/'): Promise<{ shortUrl: string; displayUrl: string; fullUrl: string }> {
  const fullUrl = targetPathOrUrl.startsWith('http') 
    ? targetPathOrUrl 
    : getPublicAppUrl(targetPathOrUrl);

  // Check in-memory cache
  if (shortUrlCache.has(fullUrl)) {
    const cached = shortUrlCache.get(fullUrl)!;
    return {
      shortUrl: cached,
      displayUrl: cached.replace(/^https?:\/\//, ''),
      fullUrl
    };
  }

  // Check localStorage cache
  try {
    const stored = localStorage.getItem(`short_url_${fullUrl}`);
    if (stored) {
      shortUrlCache.set(fullUrl, stored);
      return {
        shortUrl: stored,
        displayUrl: stored.replace(/^https?:\/\//, ''),
        fullUrl
      };
    }
  } catch (e) {
    // Ignore storage issues
  }

  // Request shortened URL from our backend
  try {
    const response = await fetch('/api/shorten-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: fullUrl }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.shortUrl && data.shortUrl.startsWith('http')) {
        const cleanShort = data.shortUrl.trim();
        shortUrlCache.set(fullUrl, cleanShort);
        try {
          localStorage.setItem(`short_url_${fullUrl}`, cleanShort);
        } catch (e) {}

        return {
          shortUrl: cleanShort,
          displayUrl: cleanShort.replace(/^https?:\/\//, ''),
          fullUrl
        };
      }
    }
  } catch (err) {
    console.warn('[urlShortener] Failed to fetch server short URL, using fallback', err);
  }

  // Fallback: Client-side clean vanity format
  let fallbackShort = fullUrl;
  let cleanDisplay = 'mmsolution.in';
  if (targetPathOrUrl.includes('/order')) {
    cleanDisplay = 'mmsolution.in/order';
  } else if (targetPathOrUrl.includes('/gallery')) {
    cleanDisplay = 'mmsolution.in/gallery';
  } else if (targetPathOrUrl.includes('/my-orders')) {
    cleanDisplay = 'mmsolution.in/orders';
  }

  return {
    shortUrl: fallbackShort,
    displayUrl: cleanDisplay,
    fullUrl
  };
}

/**
 * Returns an immediate clean display string for UI rendering while async shortener is resolving.
 */
export function getCleanDisplayUrl(path: string = '/'): string {
  if (path === '/' || !path) return 'mmsolution.in';
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `mmsolution.in${cleanPath}`;
}
