import { HttpClient } from '../core/HttpClient';
import { generateFingerprint } from '../core/AntiDetect';
import { SHEERID_API_URL, VERIFICATION_STEPS } from '../config';
import type { 
  VerificationResult, 
  Organization, 
  SheerIDResponse,
  PersonalInfoPayload,
  DocUploadPayload
} from '../types';

export interface BaseVerifierOptions {
  proxy?: string;
  onStats?: any;
}

/**
 * Abstract base class for all verification types
 * Implements common SheerID API interaction patterns
 */
export abstract class BaseVerifier {
  protected originalUrl: string;
  protected verificationId: string; // Changed to always be a string, empty if not found
  protected client: HttpClient;
  protected fingerprint: string;
  protected organization: Organization | null = null;
  protected programId?: string;
  protected tryAutoRecover = false; // Default to false, set to true if programId is found without verificationId
  protected onStats?: (stats: any) => void;
  
  constructor(url: string, options: BaseVerifierOptions = {}) {
    this.originalUrl = url;
    this.verificationId = this.extractVerificationId(url) || '';
    this.client = new HttpClient({ proxy: options.proxy });
    this.onStats = options.onStats;
    this.fingerprint = generateFingerprint();
    
    // If we have a program ID, store it and enable auto-recovery capability
    const programId = this.getProgramIdFromUrl(url);
    if (programId) {
        this.programId = programId;
        this.tryAutoRecover = true;                                                                                                                                                                                                               
    }
  }
  
  /**
   * Extract verification ID from URL
   */
  protected extractVerificationId(url: string): string | null {
    // Format 1: verificationId=XXX (query param)
    const match = url.match(/verificationId=([a-f0-9]+)/i);
    if (match) return match[1];
    
    // Format 2: /verification/XXX (path)
    const pathMatch = url.match(/\/verification\/([a-f0-9]+)/i);
    if (pathMatch) return pathMatch[1];
    
    return null;
  }
  
  /**
   * Extract Program ID from URL
   */
  private getProgramIdFromUrl(url: string): string | null {
    // Matches /verify/<PROGRAM_ID>/
    const match = url.match(/\/verify\/([a-f0-9]{24})/);
    return match ? match[1] : null;
  }
  
  /**
   * Check if verification link is valid
   */
  async checkLink(): Promise<{ valid: boolean; step?: string; error?: string }> {
    if (!this.verificationId) {
      // If no verificationId, but we can auto-recover, try that first
      if (this.tryAutoRecover) {
        console.log('   ⚠️  No verification ID found in URL. Attempting auto-recovery...');
        return this.attemptAutoRecovery();
      }
      return { valid: false, error: 'Invalid URL - no verification ID found' };
    }
    
    try {
      const { data, status } = await this.client.get(
        `/verification/${this.verificationId}`
      );
      
      // If 404/NotFound, try to auto-recover if we have a programId from the URL
      if (status === 404) {
        if (this.tryAutoRecover) {
          console.log('   ⚠️  ID not found or expired. Attempting auto-recovery...');
          return this.attemptAutoRecovery();
        }
        return { valid: false, error: `HTTP ${status} - Not Found` };
      }
      
      if (status !== 200) {
        return { valid: false, error: `HTTP ${status}` };
      }
      
      const step = data.currentStep || '';
      
      // Valid starting steps
      const validSteps = [
        VERIFICATION_STEPS.collectStudentPersonalInfo,
        VERIFICATION_STEPS.collectTeacherPersonalInfo,
        VERIFICATION_STEPS.docUpload,
        VERIFICATION_STEPS.sso,
      ];
      
      if ((validSteps as string[]).includes(step)) {
        return { valid: true, step };
      }
      
      if (step === VERIFICATION_STEPS.success) {
        return { valid: false, error: 'Already verified' };
      }
      
      if (step === VERIFICATION_STEPS.pending) {
        return { valid: false, error: 'Already pending review' };
      }
      
      if (step === 'error') {
        const errorIds = data.errorIds?.join(', ') || 'Unknown error';
        console.log(`   ❌ API Error Response:`, JSON.stringify(data, null, 2));
        
        if (errorIds.includes('fraudRulesReject')) {
          console.log('\n   ⚠️  CRITICAL: This Verification ID is now FLAGGED/BURNED.');
          this.client.removeActiveProxy();
          
          if (this.tryAutoRecover) {
            console.log('   🔄 Attempting to generate a FRESH verification session...');
            return this.attemptAutoRecovery();
          }
          
          console.log('   🛑 You MUST generate a FRESH verification link to try again.');
          console.log('   🔄 Retrying with this same link will ALWAYS fail.\n');
        } else if (errorIds.includes('invalidOrganization')) {
          console.log('\n   ⚠️  Proxy Geo-Mismatch Detected (Non-US IP).');
          this.client.removeActiveProxy();
        }
        
        return { valid: false, error: `API Error: ${errorIds}` };
      }

      return { valid: false, error: `Invalid step: ${step}` };
    } catch (error) {
      return { 
        valid: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  /**
   * Attempt to auto-create a new verification session
   */
  private async attemptAutoRecovery(): Promise<{ valid: boolean; step?: string; error?: string }> {
    const programId = this.getProgramIdFromUrl(this.originalUrl);
    if (!programId) {
      return { valid: false, error: 'Could not recover: Program ID not found in URL' };
    }

    try {
      console.log(`   🔨 creating new session for Program: ${programId}`);
      const { data, status } = await this.client.post('/verification', { programId });
      
      if (status === 200 && data.verificationId) {
        console.log(`   ✅ GENERATED NEW ID: ${data.verificationId}`);
        // Update this verifier to use the new ID
        this.verificationId = data.verificationId;
        return { valid: true, step: data.currentStep || 'unknown' };
      }
      return { valid: false, error: `Recovery failed: HTTP ${status}` };
    } catch (error) {
      return { valid: false, error: `Recovery failed: ${error instanceof Error ? error.message : 'Unknown'}` };
    }
  }

  /**
   * Create a new verification session directly
   */
  async submitVerificationCreation(programId: string): Promise<string> {
    const { data } = await this.client.post('/verification', { programId });
    if (!data.verificationId) throw new Error('Failed to generate verification ID');
    return data.verificationId;
  }
  
  /**
   * Submit personal info to SheerID
   */
  protected async submitPersonalInfo(
    payload: PersonalInfoPayload,
    step: string
  ): Promise<{ data: SheerIDResponse; status: number }> {
    return this.client.post(
      `/verification/${this.verificationId}/step/${step}`,
      payload as unknown as Record<string, unknown>
    );
  }
  
  /**
   * Skip SSO step if required
   */
  protected async skipSSO(): Promise<void> {
    await this.client.delete(`/verification/${this.verificationId}/step/sso`);
  }
  
  /**
   * Request document upload URL
   */
  protected async requestUploadUrl(
    fileName: string,
    mimeType: string,
    fileSize: number
  ): Promise<{ uploadUrl: string | null; error?: string }> {
    const payload: DocUploadPayload = {
      files: [{ fileName, mimeType, fileSize }],
    };
    
    const { data, status } = await this.client.post(
      `/verification/${this.verificationId}/step/docUpload`,
      payload as unknown as Record<string, unknown>
    );
    
    if (status !== 200 || !data.documents || data.documents.length === 0) {
      return { uploadUrl: null, error: 'Failed to get upload URL' };
    }
    
    return { uploadUrl: data.documents[0].uploadUrl };
  }
  
  /**
   * Upload document to S3
   */
  protected async uploadDocument(
    uploadUrl: string,
    document: Buffer,
    mimeType = 'image/png'
  ): Promise<boolean> {
    return this.client.uploadToS3(uploadUrl, document, mimeType);
  }
  
  /**
   * Complete document upload
   */
  protected async completeUpload(): Promise<SheerIDResponse> {
    const { data } = await this.client.post(
      `/verification/${this.verificationId}/step/completeDocUpload`
    );
    return data;
  }
  
  /**
   * Main verification method - to be implemented by subclasses
   */
  abstract verify(): Promise<VerificationResult>;
  
  /**
   * Get the current step of verification
   */
  protected async getCurrentStep(): Promise<string> {
    const { data, status } = await this.client.get(
      `/verification/${this.verificationId}`
    );
    
    if (status !== 200) {
      return '';
    }
    
    return data.currentStep || '';
  }
}
