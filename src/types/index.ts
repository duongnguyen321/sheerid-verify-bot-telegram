// ============ Type Definitions ============

export interface University {
  id: number;
  name: string;
  domain: string;
  weight: number;
  idExtended?: string;
}

export interface K12School {
  id: number;
  name: string;
  city: string;
  weight: number;
  type?: 'K12';
  idExtended?: string;
}

export interface MilitaryBranch {
  id: number;
  name: string;
}

export interface Organization {
  id: number;
  idExtended: string;
  name: string;
  type?: string;
}

// ============ Verification Types ============

export type VerificationType = 
  | 'student'      // Spotify, YouTube, Gemini
  | 'teacher'      // Bolt.new, Canva
  | 'k12'          // K12 Teacher (ChatGPT)
  | 'veterans'     // Military (ChatGPT)
  | 'perplexity';  // Perplexity Pro

export type VerificationTarget = 
  | 'spotify' 
  | 'youtube' 
  | 'gemini' 
  | 'boltnew' 
  | 'canva' 
  | 'chatgpt' 
  | 'perplexity';

export interface VerificationRequest {
  url: string;
  proxy?: string;
}

export interface StudentVerificationRequest extends VerificationRequest {
  target: 'spotify' | 'youtube' | 'gemini';
}

export interface TeacherVerificationRequest extends VerificationRequest {
  // No additional fields needed
}

export interface K12VerificationRequest extends VerificationRequest {
  // No additional fields needed
}

export interface VeteransVerificationRequest extends VerificationRequest {
  firstName?: string;
  lastName?: string;
  branch?: string;
  birthDate?: string;
  dischargeDate?: string;
  accessToken?: string;
  email?: string;
}

export interface PerplexityVerificationRequest extends VerificationRequest {
  // Uses Groningen bypass strategy
}

// ============ Verification Result ============

export interface VerificationResult {
  success: boolean;
  message?: string;
  error?: string;
  
  // Success data
  student?: string;
  teacher?: string;
  email?: string;
  school?: string;
  redirectUrl?: string;
  document?: any; // Buffer type
  verificationLink?: string;
  
  // Special flags
  autoPass?: boolean;     // K12 auto-approval
  emailLoop?: boolean;    // Veterans email verification required
  skip?: boolean;         // Veterans: data already used
}

// ============ API Types ============

export interface SheerIDResponse {
  verificationId?: string;
  currentStep?: string;
  errorIds?: string[];
  documents?: SheerIDDocument[]; // Restored
  systemErrorMessage?: string;
  redirectUrl?: string; // For 200 OK responses with redirect logic
  submissionUrl?: string; // Where to post the next step
  _text?: string; // Raw text if JSON parsing fails
  [key: string]: unknown;
}

export interface SheerIDDocument {
  uploadUrl: string;
  documentId: string;
}

export interface PersonalInfoPayload {
  firstName: string;
  lastName: string;
  birthDate: string;
  email: string;
  phoneNumber: string;
  organization: Organization;
  deviceFingerprintHash: string;
  locale: string;
  metadata: Record<string, unknown>;
}

export interface DocUploadPayload {
  files: Array<{
    fileName: string;
    mimeType: string;
    fileSize: number;
  }>;
}

// ============ Anti-Detection Types ============

export interface AntiDetectHeaders {
  'accept': string;
  'accept-encoding': string;
  'accept-language': string;
  'cache-control': string;
  'pragma': string;
  'sec-ch-ua': string;
  'sec-ch-ua-mobile': string;
  'sec-ch-ua-platform': string;
  'sec-fetch-dest': string;
  'sec-fetch-mode': string;
  'sec-fetch-site': string;
  'user-agent': string;
  'content-type'?: string;
  'clientversion'?: string;
  'clientname'?: string;
  'origin'?: string;
  'referer'?: string;
  'newrelic'?: string;
  'traceparent'?: string;
  'tracestate'?: string;
  'authorization'?: string;
}

export interface NewRelicPayload {
  newrelic: string;
  traceparent: string;
  tracestate: string;
}

export interface Platform {
  name: string;
  quoted: string;
  secChUa: string;
}

// ============ Stats Types ============

export interface StatsData {
  total: number;
  success: number;
  failed: number;
  orgs: Record<string, OrgStats>;
}

export interface OrgStats {
  success: number;
  failed: number;
}

// ============ Config Types ============

export interface ServiceConfig {
  proxy?: string;
  statsFile?: string;
  chatGptAccessToken?: string;
}

export interface BotConfig {
  token: string;
  proxy?: string;
  chatGptAccessToken?: string;
}
