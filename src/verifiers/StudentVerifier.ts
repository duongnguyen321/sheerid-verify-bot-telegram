import { BaseVerifier } from './BaseVerifier';
import { generateStudentId, generateTranscript } from '../core/DocumentGenerator';
import { generateName, generateEmail, generateStudentBirthDate } from '../data/names';
import { UNIVERSITIES, US_UNIVERSITIES } from '../data/universities';
import { VERIFICATION_STEPS, PROGRAM_IDS } from '../config';
import type { VerificationResult, University, Organization } from '../types';

/**
 * Student Verifier for Spotify, YouTube, and Gemini
 * Uses weighted university selection and generates Student ID or Transcript documents
 */
export class StudentVerifier extends BaseVerifier {
  private target: 'spotify' | 'youtube' | 'gemini';
  private statsCallback?: (org: string, success: boolean) => void;
  
  constructor(
    url: string,
    target: 'spotify' | 'youtube' | 'gemini' = 'spotify',
    options: { proxy?: string; onStats?: (org: string, success: boolean) => void } = {}
  ) {
    super(url, { proxy: options.proxy, onStats: options.onStats });
    this.target = target;
    this.statsCallback = options.onStats;
  }
  
  /**
   * Select university with weighted random selection
   * Gemini requires US universities only
   */
  private selectUniversity(successRates: Record<string, number> = {}): Organization {
    // Gemini is US-only as of Jan 2026
    const universities = this.target === 'gemini' ? US_UNIVERSITIES : UNIVERSITIES;
    
    const weights: number[] = [];
    
    for (const uni of universities) {
      const successRate = successRates[uni.name] ?? 50;
      const weight = uni.weight * (successRate / 50);
      weights.push(Math.max(1, weight));
    }
    
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    
    for (let i = 0; i < universities.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        const uni = universities[i];
        return {
          id: uni.id,
          idExtended: String(uni.id),
          name: uni.name,
        };
      }
    }
    
    // Fallback to first university
    const first = universities[0];
    return {
      id: first.id,
      idExtended: String(first.id),
      name: first.name,
    };
  }
  
  /**
   * Run full student verification
   */
  async verify(): Promise<VerificationResult> {
    if (!this.verificationId) {
      return { success: false, error: 'Invalid verification URL' };
    }
    
    try {
      // Get current step
      let currentStep = await this.getCurrentStep();
      
      // Generate identity
      const { firstName, lastName } = generateName();
      this.organization = this.selectUniversity();
      
      // Find university domain (search in appropriate array)
      const universities = this.target === 'gemini' ? US_UNIVERSITIES : UNIVERSITIES;
      const university = universities.find(u => u.id === this.organization?.id);
      const domain = university?.domain || 'edu';
      
      const email = generateEmail(firstName, lastName, domain);
      const dob = generateStudentBirthDate();
      
      console.log(`\n   🎓 Student: ${firstName} ${lastName}`);
      console.log(`   📧 Email: ${email}`);
      console.log(`   🏫 School: ${this.organization.name}`);
      console.log(`   🎂 DOB: ${dob}`);
      console.log(`   🔑 ID: ${this.verificationId.slice(0, 20)}...`);
      
      // Step 1: Generate document (70% transcript, 30% student ID)
      const useTranscript = Math.random() < 0.7;
      let doc: Buffer;
      let fileName: string;
      
      if (useTranscript) {
        console.log('\n   ▶ Step 1/3: Generating academic transcript...');
        doc = await generateTranscript({ 
          firstName, 
          lastName, 
          school: this.organization.name,
          dob,
          universityId: this.organization.id,
        });
        fileName = 'transcript.png';
      } else {
        console.log('\n   ▶ Step 1/3: Generating student ID...');
        doc = await generateStudentId({ 
          firstName, 
          lastName, 
          school: this.organization.name,
        });
        fileName = 'student_card.png';
      }
      console.log(`     📄 Size: ${(doc.length / 1024).toFixed(1)} KB`);
      
      // Step 2: Submit info (if needed)
      if (currentStep === VERIFICATION_STEPS.collectStudentPersonalInfo) {
        console.log('   ▶ Step 2/3: Submitting student info...');
        
        const programId = this.programId || PROGRAM_IDS[this.target];
        
        const payload = {
          firstName,
          lastName,
          birthDate: dob,
          email,
          phoneNumber: '',
          organization: this.organization,
          deviceFingerprintHash: this.fingerprint,
          locale: 'en-US',
          metadata: {
            marketConsentValue: false,
            verificationId: this.verificationId,
            refererUrl: `https://services.sheerid.com/verify/${programId}/?verificationId=${this.verificationId}`,
            flags: '{"collect-info-step-email-first":"default","doc-upload-considerations":"default","doc-upload-may24":"default","doc-upload-redesign-use-legacy-message-keys":false,"docUpload-assertion-checklist":"default","font-size":"default","include-cvec-field-france-student":"not-labeled-optional"}',
            submissionOptIn: 'By submitting the personal information above, I acknowledge that my personal information is being collected under the privacy policy of the business from which I am seeking a discount',
          },
        };
        
        const { data, status } = await this.submitPersonalInfo(
          payload,
          VERIFICATION_STEPS.collectStudentPersonalInfo
        );
        
        if (status !== 200) {
          this.statsCallback?.(this.organization.name, false);
          
          // Log which org caused the error
          const errorIds = data.errorIds || [];
          console.log(`     ❗ Response body: ${JSON.stringify(data, null, 2)}`);
          
          if (errorIds.includes('invalidOrganization')) {
            console.log(`     ❌ INVALID ORGANIZATION: ${this.organization.name} (ID: ${this.organization.id})`);
            console.log(`        This usually means the proxy IP is not in the correct country for this school.`);
          }
          
          return { 
            success: false, 
            error: `Submit failed: HTTP ${status}${errorIds.length ? ` [${errorIds.join(', ')}]` : ''} - School: ${this.organization.name}`,
            student: `${firstName} ${lastName}`,
            email,
            school: this.organization.name,
            document: doc,
            verificationLink: `https://services.sheerid.com/verify/${this.programId || PROGRAM_IDS[this.target]}/?verificationId=${this.verificationId}`,
          };
        }
        
        if (data.currentStep === VERIFICATION_STEPS.error) {
          this.statsCallback?.(this.organization.name, false);
          return { 
            success: false, 
            error: `Error: ${data.errorIds?.join(', ')} - School: ${this.organization.name}`,
            student: `${firstName} ${lastName}`,
            email,
            school: this.organization.name,
            document: doc,
            verificationLink: `https://services.sheerid.com/verify/${this.programId || PROGRAM_IDS[this.target]}/?verificationId=${this.verificationId}`,
          };
        }
        
        currentStep = data.currentStep || '';
        console.log(`     📍 Current step: ${currentStep}`);
        
        // Check for instant success
        if (currentStep === VERIFICATION_STEPS.success) {
          console.log('   ✅ Instant verification via authoritative data!');
          this.statsCallback?.(this.organization.name, true);
          return {
            success: true,
            message: 'Instant verification!',
            student: `${firstName} ${lastName}`,
            email,
            school: this.organization.name,
          };
        }
      }
      
      // Step 3: Skip SSO if needed
      if (currentStep === VERIFICATION_STEPS.sso || currentStep === VERIFICATION_STEPS.collectStudentPersonalInfo) {
        console.log('   ▶ Step 3/4: Skipping SSO...');
        await this.skipSSO();
        
        // Refresh current step
        currentStep = await this.getCurrentStep();
      }
      
      // Step 4: Upload document
      console.log('   ▶ Step 4/5: Uploading document...');
      
      const { uploadUrl, error: uploadError } = await this.requestUploadUrl(
        fileName,
        'image/png',
        doc.length
      );
      
      if (!uploadUrl) {
        this.statsCallback?.(this.organization.name, false);
        return { success: false, error: uploadError || 'No upload URL' };
      }
      
      const uploadSuccess = await this.uploadDocument(uploadUrl, doc);
      if (!uploadSuccess) {
        this.statsCallback?.(this.organization.name, false);
        return { success: false, error: 'Upload failed' };
      }
      
      console.log('     ✅ Document uploaded!');
      
      // Step 5: Complete upload
      console.log('   ▶ Step 5/5: Completing upload...');
      const completeData = await this.completeUpload();
      console.log(`     ✅ Upload completed: ${completeData.currentStep || 'pending'}`);
      
      this.statsCallback?.(this.organization.name, true);
      
      return {
        success: true,
        message: 'Verification submitted! Wait 24-48h for review.',
        student: `${firstName} ${lastName}`,
        email,
        school: this.organization.name,
        redirectUrl: completeData.redirectUrl,
        document: doc,
        verificationLink: `https://services.sheerid.com/verify/${this.programId || PROGRAM_IDS[this.target]}/?verificationId=${this.verificationId}`,
      };
      
    } catch (error) {
      if (this.organization) {
        this.statsCallback?.(this.organization.name, false);
      }
      return { 
        success: false, 
        error: error instanceof Error ? error.message : String(error) 
      };
    }
  }
}
