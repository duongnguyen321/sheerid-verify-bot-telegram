import { ProxyAgent, fetch as undiciFetch } from 'undici';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { getHeaders, randomDelay, getRandomUserAgent } from './AntiDetect';
import { REQUEST_TIMEOUT, S3_UPLOAD_TIMEOUT, SHEERID_API_URL } from '../config';
import type { SheerIDResponse } from '../types';

interface RequestOptions {
  proxy?: string;
  proxyListPath?: string;
}

/**
 * Load and parse proxy list from file
 */
function loadProxies(filePath: string): string[] {
  if (!existsSync(filePath)) return [];
  
  const content = readFileSync(filePath, 'utf-8');
  const proxies = content
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'));
    
  // Fisher-Yates shuffle
  for (let i = proxies.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [proxies[i], proxies[j]] = [proxies[j], proxies[i]];
  }
  
  return proxies;
}

/**
 * HTTP Client wrapper for SheerID API calls
 * Supports proxy rotation from a list (shuffled on load)
 */
export class HttpClient {
  private proxies: string[] = [];
  private currentProxyIndex = 0;
  private activeProxy?: string;
  private userAgent: string;
  
  constructor(options: RequestOptions = {}) {
    // 1. Generate consistent User-Agent for this client instance
    this.userAgent = getRandomUserAgent();

    // 2. Load proxies from list file (shuffled)
    const proxyListPath = options.proxyListPath || join(process.cwd(), 'proxies.txt');
    this.proxies = loadProxies(proxyListPath);
    
    // Also add single proxy from options if provided
    if (options.proxy && !this.proxies.includes(options.proxy)) {
      this.proxies.unshift(options.proxy);
    }
    
    if (this.proxies.length > 0) {
      console.log(`     🌐 Loaded ${this.proxies.length} proxies for rotation`);
    }
  }

  /**
   * Get the consistent User-Agent used by this client
   */
  public getUserAgent(): string {
    return this.userAgent;
  }
  
  /**
   * Remove the currently active proxy from the list and file
   */
  public removeActiveProxy(): void {
    if (!this.activeProxy) return;
    
    const proxyToRemove = this.activeProxy;
    console.log(`     🗑️ Removing bad proxy: ${proxyToRemove.replace(/:[^:@]+@/, ':****@')}`);
    
    // Remove from active list
    this.proxies = this.proxies.filter(p => p !== proxyToRemove);
    
    // Remove from file
    try {
      const proxyListPath = join(process.cwd(), 'proxies.txt');
      if (existsSync(proxyListPath)) {
        import('fs').then(fs => {
          const content = fs.readFileSync(proxyListPath, 'utf-8');
          const lines = content.split('\n');
          const newContent = lines
            .filter(line => line.trim() !== proxyToRemove && line.trim() !== '')
            .join('\n');
          fs.writeFileSync(proxyListPath, newContent);
        });
      }
    } catch (error) {
      console.error('Failed to update proxies.txt:', error);
    }
  }

  /**
   * Get the next proxy in rotation
   */
  private getNextProxy(): string | undefined {
    if (this.proxies.length === 0) return undefined;
    
    const proxy = this.proxies[this.currentProxyIndex];
    this.currentProxyIndex = (this.currentProxyIndex + 1) % this.proxies.length;
    return proxy;
  }
  
  /**
   * Create a proxy agent for the current proxy
   */
  private createProxyAgent(): ProxyAgent | undefined {
    const proxy = this.getNextProxy();
    this.activeProxy = proxy; // Track active proxy
    
    if (!proxy) return undefined;
    
    // Mask password in log
    const maskedProxy = proxy.replace(/:[^:@]+@/, ':****@');
    console.log(`     🔄 Using proxy: ${maskedProxy}`);
    
    return new ProxyAgent(proxy);
  }
  
  /**
   * Make a request to the SheerID API
   */
  async request<T = SheerIDResponse>(
    method: string,
    endpoint: string,
    body?: Record<string, unknown>
  ): Promise<{ data: T; status: number }> {
    await randomDelay();
    
    const url = endpoint.startsWith('http') 
      ? endpoint 
      : `${SHEERID_API_URL}${endpoint}`;
    
    // Pass consistent userAgent
    const headers = getHeaders({ forSheerID: true, userAgent: this.userAgent });
    const proxyAgent = this.createProxyAgent();
    
    const fetchOptions: Parameters<typeof undiciFetch>[1] = {
      method,
      headers: headers as unknown as Record<string, string>,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
      dispatcher: proxyAgent,
    };
    
    if (body && method !== 'GET' && method !== 'DELETE') {
      fetchOptions.body = JSON.stringify(body);
    }
    
    try {
      const response = await undiciFetch(url, fetchOptions);
      
      let data: T;
      try {
        data = await response.json() as T;
      } catch {
        // If JSON fails, return object with _text (and cast as T if possible or careful)
        // If T is specific, this might be unsafe, but valid for most usage.
        const text = await response.text();
        data = { _text: text } as unknown as T;
      }
      
      return { data, status: response.status };
    } catch (error) {
      throw new Error(`Request failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  
  /**
   * GET request
   */
  async get(endpoint: string): Promise<{ data: SheerIDResponse; status: number }> {
    return this.request<SheerIDResponse>('GET', endpoint);
  }
  
  /**
   * POST request
   */
  async post(
    endpoint: string,
    body?: Record<string, unknown>
  ): Promise<{ data: SheerIDResponse; status: number }> {
    return this.request<SheerIDResponse>('POST', endpoint, body);
  }
  
  /**
   * DELETE request
   */
  async delete(endpoint: string): Promise<{ data: SheerIDResponse; status: number }> {
    return this.request<SheerIDResponse>('DELETE', endpoint);
  }
  
  /**
   * Upload file to S3
   */
  async uploadToS3(uploadUrl: string, data: Buffer, mimeType = 'image/png'): Promise<boolean> {
    const proxyAgent = this.createProxyAgent();
    
    try {
      const fetchOptions: Parameters<typeof undiciFetch>[1] = {
        method: 'PUT',
        headers: { 'Content-Type': mimeType },
        body: data,
        signal: AbortSignal.timeout(S3_UPLOAD_TIMEOUT),
        dispatcher: proxyAgent,
      };
      
      const response = await undiciFetch(uploadUrl, fetchOptions);
      
      return response.status >= 200 && response.status < 300;
    } catch (error) {
      console.error(`S3 upload failed: ${error instanceof Error ? error.message : String(error)}`);
      return false;
    }
  }
}
