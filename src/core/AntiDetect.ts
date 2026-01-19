import { v4 as uuidv4 } from 'uuid';
import { createHash } from 'crypto';
import type { AntiDetectHeaders, NewRelicPayload, Platform } from '../types';
import { MIN_DELAY, MAX_DELAY } from '../config';

// ============ USER AGENTS ============

const USER_AGENTS = [
  // Chrome Windows
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  // Chrome Mac
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  // Firefox Windows
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:134.0) Gecko/20100101 Firefox/134.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  // Firefox Mac
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:134.0) Gecko/20100101 Firefox/134.0',
  // Edge
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36 Edg/132.0.0.0',
  // Safari Mac
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
];

// ============ SCREEN RESOLUTIONS ============

const RESOLUTIONS = [
  '1920x1080', '1366x768', '1536x864', '1440x900', '1280x720',
  '2560x1440', '1600x900', '1680x1050', '1280x800', '1024x768',
];

// ============ TIMEZONES ============

const TIMEZONES = [-8, -7, -6, -5, -4, -3, 0, 1, 2, 3, 5.5, 8, 9, 10];

// ============ LANGUAGES ============

const LANGUAGES = [
  'en-US,en;q=0.9',
  'en-US,en;q=0.9,es;q=0.8',
  'en-GB,en;q=0.9',
  'en-CA,en;q=0.9',
  'en-AU,en;q=0.9',
];

// ============ PLATFORMS ============

const PLATFORMS: Platform[] = [
  { name: 'Windows', quoted: '"Windows"', secChUa: '"Chromium";v="132", "Google Chrome";v="132"' },
  { name: 'Windows', quoted: '"Windows"', secChUa: '"Chromium";v="131", "Google Chrome";v="131"' },
  { name: 'macOS', quoted: '"macOS"', secChUa: '"Chromium";v="132", "Google Chrome";v="132"' },
  { name: 'Linux', quoted: '"Linux"', secChUa: '"Chromium";v="132", "Google Chrome";v="132"' },
];

// ============ UTILITY FUNCTIONS ============

/**
 * Get a random User-Agent string
 */
export function getRandomUserAgent(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

/**
 * Generate realistic browser fingerprint
 */
export function generateFingerprint(): string {
  const components = [
    Date.now().toString(),
    Math.random().toString(),
    RESOLUTIONS[Math.floor(Math.random() * RESOLUTIONS.length)],
    TIMEZONES[Math.floor(Math.random() * TIMEZONES.length)].toString(),
    LANGUAGES[Math.floor(Math.random() * LANGUAGES.length)].split(',')[0],
    ['Win32', 'MacIntel', 'Linux x86_64'][Math.floor(Math.random() * 3)],
    ['Google Inc.', 'Apple Computer, Inc.', ''][Math.floor(Math.random() * 3)],
    (Math.floor(Math.random() * 15) + 2).toString(),   // CPU cores (2-16)
    (Math.floor(Math.random() * 29) + 4).toString(),   // Device memory (4-32)
    Math.floor(Math.random() * 2).toString(),          // Touch support
    uuidv4(),                                          // Session ID
  ];
  
  return createHash('md5').update(components.join('|')).digest('hex');
}

/**
 * Generate NewRelic tracking headers required by SheerID API
 */
export function generateNewRelicHeaders(): NewRelicPayload {
  const traceId = (uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, '').slice(0, 8)).slice(0, 32);
  const spanId = uuidv4().replace(/-/g, '').slice(0, 16);
  const timestamp = Date.now();
  
  const payload = {
    v: [0, 1],
    d: {
      ty: 'Browser',
      ac: '364029',
      ap: '134291347',
      id: spanId,
      tr: traceId,
      ti: timestamp,
    },
  };
  
  return {
    newrelic: Buffer.from(JSON.stringify(payload)).toString('base64'),
    traceparent: `00-${traceId}-${spanId}-01`,
    tracestate: `364029@nr=0-1-364029-134291347-${spanId}----${timestamp}`,
  };
}

/**
 * Get browser-like headers with proper ordering
 */
export function getHeaders(options: {
  forSheerID?: boolean;
  withAuth?: string;
  userAgent?: string;
} = {}): AntiDetectHeaders {
  const { forSheerID = true, withAuth, userAgent } = options;
  
  const ua = userAgent || getRandomUserAgent();
  const platform = PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)];
  const language = LANGUAGES[Math.floor(Math.random() * LANGUAGES.length)];
  
  // Base headers (proper ordering like real browser)
  const headers: AntiDetectHeaders = {
    'accept': 'application/json, text/plain, */*',
    'accept-encoding': 'gzip, deflate, br, zstd',
    'accept-language': language,
    'cache-control': 'no-cache',
    'pragma': 'no-cache',
    'sec-ch-ua': platform.secChUa,
    'sec-ch-ua-mobile': '?0',
    'sec-ch-ua-platform': platform.quoted,
    'sec-fetch-dest': 'empty',
    'sec-fetch-mode': 'cors',
    'sec-fetch-site': 'same-origin',
    'user-agent': ua,
  };
  
  if (forSheerID) {
    const nrHeaders = generateNewRelicHeaders();
    Object.assign(headers, {
      'content-type': 'application/json',
      'clientversion': '2.158.0',
      'clientname': 'jslib',
      'origin': 'https://services.sheerid.com',
      'referer': 'https://services.sheerid.com/',
      ...nrHeaders,
    });
  }
  
  if (withAuth) {
    Object.assign(headers, {
      'authorization': `Bearer ${withAuth}`,
      'origin': 'https://chatgpt.com',
      'referer': 'https://chatgpt.com/',
      'oai-device-id': uuidv4(),
      'oai-language': 'en-US',
    });
  }
  
  return headers;
}

/**
 * Random delay to avoid detection
 */
export async function randomDelay(minMs = MIN_DELAY, maxMs = MAX_DELAY): Promise<void> {
  const delay = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
  await new Promise(resolve => setTimeout(resolve, delay));
}
