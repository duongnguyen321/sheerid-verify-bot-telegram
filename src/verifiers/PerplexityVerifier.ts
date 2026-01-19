import { BaseVerifier } from './BaseVerifier';
import { generateGroningenInvoice } from '../core/DocumentGenerator';
import { generateName, generateEmail, generateStudentBirthDate } from '../data/names';
import { GRONINGEN, VERIFICATION_STEPS } from '../config';
import { VerificationResult } from '../types';

export class PerplexityVerifier extends BaseVerifier {
  
  async verify(): Promise<VerificationResult> {
    if (!this.verificationId) {
      // Try internal recovery if configured
      const check = await this.checkLink();
      if (!check.valid) {
        return { success: false, error: check.error || 'Invalid verification URL' };
      }
    }
    
    try {
      // 1. Setup Identity (Force Groningen)
      const { firstName, lastName } = generateName();
      this.organization = {
          id: GRONINGEN.id,
          idExtended: String(GRONINGEN.id),
          name: GRONINGEN.name
      };
      
      const email = generateEmail(firstName, lastName, GRONINGEN.domain);
      const dob = generateStudentBirthDate();
      
      console.log(`\n   🎓 Student: ${firstName} ${lastName}`);
      console.log(`   📧 Email: ${email}`);
      console.log(`   🏫 School: ${this.organization.name}`);
      console.log(`   🎂 DOB: ${dob}`);
      console.log('   🇳🇱 Strategy: Groningen Bypass');

      // 2. Generate Invoice
      console.log('\n   ▶ Step 1/3: Generating Groningen Invoice...');
      const doc = await generateGroningenInvoice({
        firstName,
        lastName,
        dob
      });
      console.log(`     📄 Size: ${(doc.length / 1024).toFixed(1)} KB`);

      // Regex to extract programId from URL
      const match = this.originalUrl.match(/\/verify\/([a-f0-9]{24})/);
      const extractedProgramId = match ? match[1] : '';

      // Get current step
      let currentStep = await this.getCurrentStep();

      // 3. Submit Personal Info
      if (currentStep === VERIFICATION_STEPS.collectStudentPersonalInfo) {
         console.log('   ▶ Step 2/3: Submitting info...');
         
         const payload = {
            firstName,
            lastName,
            birthDate: dob,
            email,
            phoneNumber: '',
            organization: this.organization!,
            deviceFingerprintHash: this.fingerprint,
            locale: 'en-US',
            metadata: {
                marketConsentValue: false,
                verificationId: this.verificationId,
                refererUrl: `https://services.sheerid.com/verify/${extractedProgramId}/?verificationId=${this.verificationId}`,
                submissionOptIn: 'By submitting the personal information above...',
            }
         };

         const { data, status } = await this.submitPersonalInfo(payload, currentStep);
         if (status !== 200) return { success: false, error: `Submit failed: ${status}` };
         currentStep = data.currentStep || '';
      }
      
      // 4. Skip SSO
      if (currentStep === VERIFICATION_STEPS.sso) {
          console.log('   ▶ Step 3/4: Skipping SSO (Bypass)...');
          await this.skipSSO();
          // After skipping SSO, we usually proceed to docUpload
      }

      // 5. Upload Document
      console.log('   ▶ Step 4/5: Uploading document...');
      const { uploadUrl, error: uploadError } = await this.requestUploadUrl(
          'tuition_invoice.png', 
          'image/png', 
          doc.length
      );
      
      if (!uploadUrl) return { success: false, error: uploadError || 'No upload URL' };
      
      const uploadSuccess = await this.uploadDocument(uploadUrl, doc);
      if (!uploadSuccess) return { success: false, error: 'Upload failed' };
      
      console.log('     ✅ Document uploaded!');
      
      // 6. Complete
      console.log('   ▶ Step 5/5: Completing values...');
      const completeData = await this.completeUpload();
      
      return {
        success: true,
        message: 'Verification submitted! Wait 24-48h for review.',
        student: `${firstName} ${lastName}`,
        email,
        school: this.organization!.name,
        document: doc,
        verificationLink: `https://services.sheerid.com/verify/${extractedProgramId}/?verificationId=${this.verificationId}`
      };

    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : String(e) };
    }
  }
}
