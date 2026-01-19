import { BaseVerifier } from './BaseVerifier';
import { generateTeacherCertificate } from '../core/DocumentGenerator';
import { generateName, generateEmail, generateTeacherBirthDate } from '../data/names';
import { UNIVERSITIES } from '../data/universities';
import { VERIFICATION_STEPS, PROGRAM_IDS } from '../config';
import type { VerificationResult, Organization } from '../types';

/**
 * Teacher Verifier for Bolt.new
 * Uses university organizations and generates Employment Certificate documents
 * Age range: 25-55 years (teacher demographic)
 */
export class TeacherVerifier extends BaseVerifier {
  private statsCallback?: (org: string, success: boolean) => void;
  
  constructor(
    url: string,
    options: { proxy?: string; onStats?: (org: string, success: boolean) => void } = {}
  ) {
    super(url, { proxy: options.proxy, onStats: options.onStats });
    this.statsCallback = options.onStats;
  }
  
  /**
   * Select university with weighted random selection
   */
  private selectUniversity(): Organization {
    const weights = UNIVERSITIES.map(u => u.weight);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    
    for (let i = 0; i < UNIVERSITIES.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        const uni = UNIVERSITIES[i];
        return {
          id: uni.id,
          idExtended: uni.id.toString(),
          name: uni.name,
        };
      }
    }
    
    const first = UNIVERSITIES[0];
    return {
      id: first.id,
      idExtended: first.id.toString(),
      name: first.name,
    };
  }
  
  /**
   * Run full teacher verification
   */
  async verify(): Promise<VerificationResult> {
    if (!this.verificationId) {
      return { success: false, error: 'Invalid verification URL' };
    }
    
    try {
      // Generate identity
      const { firstName, lastName } = generateName();
      this.organization = this.selectUniversity();
      
      // Find university domain
      const university = UNIVERSITIES.find(u => u.id === this.organization?.id);
      const domain = university?.domain || 'edu';
      
      const email = generateEmail(firstName, lastName, domain);
      const dob = generateTeacherBirthDate();
      
      console.log(`\n   👨‍🏫 Teacher: ${firstName} ${lastName}`);
      console.log(`   📧 Email: ${email}`);
      console.log(`   🏫 School: ${this.organization.name}`);
      console.log(`   🎂 DOB: ${dob}`);
      console.log(`   🔑 ID: ${this.verificationId.slice(0, 20)}...`);
      
      // Step 1: Generate document
      console.log('\n   ▶ Step 1/4: Generating teacher document...');
      const doc = await generateTeacherCertificate({
        firstName,
        lastName,
        school: this.organization.name,
      });
      console.log(`     📄 Size: ${(doc.length / 1024).toFixed(1)} KB`);
      
      // Step 2: Submit teacher info
      console.log('   ▶ Step 2/4: Submitting teacher info...');
      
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
          refererUrl: `https://services.sheerid.com/verify/${PROGRAM_IDS.boltnew}/?verificationId=${this.verificationId}`,
          submissionOptIn: 'By submitting the personal information above, I acknowledge that my personal information is being collected under the privacy policy of the business from which I am seeking a discount',
        },
      };
      
      const { data, status } = await this.submitPersonalInfo(
        payload,
        VERIFICATION_STEPS.collectTeacherPersonalInfo
      );
      
      if (status !== 200) {
        this.statsCallback?.(this.organization.name, false);
        return { success: false, error: `Submit failed: HTTP ${status}` };
      }
      
      if (data.currentStep === VERIFICATION_STEPS.error) {
        this.statsCallback?.(this.organization.name, false);
        return { success: false, error: `Error: ${data.errorIds?.join(', ')}` };
      }
      
      let currentStep = data.currentStep || '';
      console.log(`     📍 Current step: ${currentStep}`);
      
      // Step 3: Skip SSO if needed
      if (currentStep === VERIFICATION_STEPS.sso || 
          currentStep === VERIFICATION_STEPS.collectTeacherPersonalInfo) {
        console.log('   ▶ Step 3/4: Skipping SSO...');
        await this.skipSSO();
      }
      
      // Step 4: Request upload URL and upload
      console.log('   ▶ Step 4/4: Requesting upload URL...');
      
      const { uploadUrl, error: uploadError } = await this.requestUploadUrl(
        'teacher_certificate.png',
        'image/png',
        doc.length
      );
      
      if (!uploadUrl) {
        this.statsCallback?.(this.organization.name, false);
        return { success: false, error: uploadError || 'Failed to get upload URL' };
      }
      
      // Upload to S3
      console.log('   ▶ Uploading document to S3...');
      const uploadSuccess = await this.uploadDocument(uploadUrl, doc);
      
      if (!uploadSuccess) {
        this.statsCallback?.(this.organization.name, false);
        return { success: false, error: 'S3 upload failed' };
      }
      
      console.log('     ✅ Document uploaded!');
      
      // Step 5: Complete upload
      console.log('   ▶ Step 5/5: Completing upload...');
      const completeData = await this.completeUpload();
      console.log(`     ✅ Upload completed: ${completeData.currentStep || 'pending'}`);
      
      this.statsCallback?.(this.organization.name, true);
      
      return {
        success: true,
        message: 'Verification submitted! Wait for review.',
        teacher: `${firstName} ${lastName}`,
        email,
        school: this.organization.name,
        redirectUrl: completeData.redirectUrl,
        document: doc,
        verificationLink: `https://services.sheerid.com/verify/${PROGRAM_IDS.boltnew}/?verificationId=${this.verificationId}`,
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
