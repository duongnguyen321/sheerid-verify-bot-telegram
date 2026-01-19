// ============ SheerID API Configuration ============

export const SHEERID_API_URL = 'https://services.sheerid.com/rest/v2';
export const PYTHON_TLS_SERVICE_URL = 'http://127.0.0.1:8000';
export const SHEERID_BASE_URL = 'https://services.sheerid.com';

// Program IDs for different services
export const PROGRAM_IDS = {
  spotify: '67c8c14f5f17a83b745e3f82',
  youtube: '67c8c14f5f17a83b745e3f82', // Same as Spotify
  gemini: '67c8c14f5f17a83b745e3f82',  // Same as Spotify
  boltnew: '68cc6a2e64f55220de204448',
  k12: '68d47554aa292d20b9bec8f7',
  veterans: '690415d58971e73ca187d8c9',
  perplexity: '', // Parsed from URL
} as const;

// ============ Request Timing ============

export const MIN_DELAY = 300;  // ms
export const MAX_DELAY = 800;  // ms
export const REQUEST_TIMEOUT = 15000;  // 15 seconds
export const S3_UPLOAD_TIMEOUT = 15000;  // 15 seconds

// ============ Document Dimensions ============

export const DOCUMENT_SIZES = {
  studentId: { width: 650, height: 400 },
  transcript: { width: 850, height: 1100 },
  teacherBadge: { width: 500, height: 350 },
  teacherCertificate: { width: 800, height: 500 },
  groningenInvoice: { width: 595, height: 842 },  // A4 at 72 DPI
} as const;

// ============ Colors ============

export const COLORS = {
  headerBlue: { r: 0, g: 51, b: 102 },
  forestGreen: { r: 34, g: 139, b: 34 },
  rugRed: { r: 204, g: 0, b: 0 },
  black: { r: 0, g: 0, b: 0 },
  white: { r: 255, g: 255, b: 255 },
  gray: { r: 100, g: 100, b: 100 },
  lightGray: { r: 200, g: 200, b: 200 },
} as const;

// ============ Verification Steps ============

export const VERIFICATION_STEPS = {
  // Student verification
  collectStudentPersonalInfo: 'collectStudentPersonalInfo',
  
  // Teacher verification
  collectTeacherPersonalInfo: 'collectTeacherPersonalInfo',
  
  // Veterans verification
  collectMilitaryStatus: 'collectMilitaryStatus',
  collectInactiveMilitaryPersonalInfo: 'collectInactiveMilitaryPersonalInfo',
  
  // Common steps
  sso: 'sso',
  docUpload: 'docUpload',
  completeDocUpload: 'completeDocUpload',
  emailLoop: 'emailLoop',
  success: 'success',
  pending: 'pending',
  error: 'error',
} as const;

// ============ University Config ============

export const GRONINGEN = {
  id: 291085,
  name: 'University of Groningen',
  domain: 'rug.nl',
} as const;

// ============ ChatGPT API (Veterans) ============

export const CHATGPT_API = 'https://chatgpt.com/backend-api';
