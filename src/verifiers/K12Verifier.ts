import { BaseVerifier } from './BaseVerifier';
import { generateTeacherBadge } from '../core/DocumentGenerator';
import { generateName, generatePersonalEmail, generateTeacherBirthDate } from '../data/names';
import { K12_SCHOOLS } from '../data/k12Schools';
import { VERIFICATION_STEPS, PROGRAM_IDS } from '../config';
import type { VerificationResult, Organization } from '../types';

/**
 * K12 Teacher Verifier for ChatGPT Plus
 * Targets US K12 High Schools
 * Often auto-approves without document upload if school/teacher info matches
 */
export class K12Verifier extends BaseVerifier {
  private statsCallback?: (org: string, success: boolean) => void;
  
  constructor(
    url: string,
    options: { proxy?: string; onStats?: (org: string, success: boolean) => void } = {}
  ) {
    super(url, { proxy: options.proxy, onStats: options.onStats });
    this.statsCallback = options.onStats;
  }
  
  /**
   * Select K12 school with weighted random selection
   */
  private selectSchool(): Organization {
    const weights = K12_SCHOOLS.map(s => s.weight);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    
    for (let i = 0; i < K12_SCHOOLS.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        const school = K12_SCHOOLS[i];
        return {
          id: school.id,
          idExtended: school.id.toString(),
          name: school.name,
          type: 'K12',
        };
      }
    }
    
    const first = K12_SCHOOLS[0];
    return {
      id: first.id,
      idExtended: first.id.toString(),
      name: first.name,
      type: 'K12',
    };
  }
  
  /**
   * Run full K12 teacher verification
   */
  async verify(): Promise<VerificationResult> {
    if (!this.verificationId) {
      return { success: false, error: 'Invalid verification URL' };
    }
    
    try {
      // Generate identity
      const { firstName, lastName } = generateName();
      this.organization = this.selectSchool();
      const email = generatePersonalEmail(firstName, lastName);
      const dob = generateTeacherBirthDate();
      
      console.log(`\n   👨‍🏫 Teacher: ${firstName} ${lastName}`);
      console.log(`   📧 Email: ${email}`);
      console.log(`   🏫 School: ${this.organization.name}`);
      console.log(`   🎂 Birth Date: ${dob}`);
      console.log(`   🔑 Verification ID: ${this.verificationId}`);
      
      // Step 1: Generate teacher badge
      console.log('\n   ▶ Step 1/4: Generating teacher badge...');
      const doc = await generateTeacherBadge({
        firstName,
        lastName,
        school: this.organization.name,
      });
      console.log(`     📄 Size: ${(doc.length / 1024).toFixed(2)} KB`);
      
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
          submissionOptIn: 'By submitting the personal information above, I acknowledge that my personal information is being collected under the privacy policy of the business from which I am seeking a discount',
        },
      };
      
      const { data, status } = await this.submitPersonalInfo(
        payload,
        VERIFICATION_STEPS.collectTeacherPersonalInfo
      );
      
      if (status !== 200) {
        return { success: false, error: `Step 2 failed: ${status}` };
      }
      
      if (data.currentStep === VERIFICATION_STEPS.error) {
        return { success: false, error: `Step 2 error: ${data.errorIds?.join(', ')}` };
      }
      
      let currentStep = data.currentStep || '';
      console.log(`     📍 Current step: ${currentStep}`);
      
      // Check for auto-pass (K12 often doesn't need upload!)
      if (currentStep === VERIFICATION_STEPS.success) {
        console.log('   ✅ AUTO-PASS! No upload needed!');
        return {
          success: true,
          message: 'Verification auto-approved! No document needed.',
          teacher: `${firstName} ${lastName}`,
          email,
          school: this.organization.name,
          autoPass: true,
          document: doc,
          verificationLink: `https://services.sheerid.com/verify/${PROGRAM_IDS.k12}/?verificationId=${this.verificationId}`,
        };
      }
      
      // Step 3: Skip SSO if needed
      if (currentStep === VERIFICATION_STEPS.sso || 
          currentStep === VERIFICATION_STEPS.collectTeacherPersonalInfo) {
        console.log('   ▶ Step 3/5: Skipping SSO...');
        const { data: ssoData } = await this.client.delete(
          `/verification/${this.verificationId}/step/sso`
        );
        currentStep = ssoData.currentStep || '';
        
        // Check again for auto-pass after SSO skip
        if (currentStep === VERIFICATION_STEPS.success) {
          console.log('   ✅ AUTO-PASS after SSO skip!');
          return {
            success: true,
            message: 'Verification auto-approved!',
            teacher: `${firstName} ${lastName}`,
            email,
            school: this.organization.name,
            autoPass: true,
            document: doc,
            verificationLink: `https://services.sheerid.com/verify/${PROGRAM_IDS.k12}/?verificationId=${this.verificationId}`,
          };
        }
      }
      
      // Handle emailLoop step
      if (currentStep === VERIFICATION_STEPS.emailLoop) {
        console.log(`\n   ⚠️  emailLoop triggered for: ${this.organization.name}`);
        console.log('      This school/data combo requires email verification');
        return {
          success: false,
          emailLoop: true,
          school: this.organization.name,
          teacher: `${firstName} ${lastName}`,
          error: 'emailLoop - need new verification link',
        };
      }
      
      // Step 4: Upload document
      console.log('   ▶ Step 4/4: Uploading teacher badge...');
      
      const { uploadUrl, error: uploadError } = await this.requestUploadUrl(
        'teacher_badge.png',
        'image/png',
        doc.length
      );
      
      if (!uploadUrl) {
        console.log(`   [ERROR] Upload init failed`);
        return { success: false, error: uploadError || 'Failed to get upload URL' };
      }
      
      const uploadSuccess = await this.uploadDocument(uploadUrl, doc);
      if (!uploadSuccess) {
        return { success: false, error: 'S3 upload failed' };
      }
      
      console.log('     ✅ Document uploaded!');
      
      // Step 5: Complete document upload
      console.log('   ▶ Step 5/5: Completing upload...');
      const completeData = await this.completeUpload();
      console.log(`     ✅ Upload completed: ${completeData.currentStep || 'pending'}`);
      
      return {
        success: true,
        message: 'Verification submitted! Wait for review.',
        teacher: `${firstName} ${lastName}`,
        email,
        school: this.organization.name,
        autoPass: false,
        document: doc,
        verificationLink: `https://services.sheerid.com/verify/${PROGRAM_IDS.k12}/?verificationId=${this.verificationId}`,
      };
      
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : String(error) 
      };
    }
  }
}
