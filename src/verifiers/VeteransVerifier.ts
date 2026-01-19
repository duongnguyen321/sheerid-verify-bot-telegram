import { BaseVerifier, BaseVerifierOptions } from './BaseVerifier';
import { generateName, generateEmail } from '../data/names';
import { PROGRAM_IDS, VERIFICATION_STEPS, CHATGPT_API } from '../config';
import { VerificationResult, Organization } from '../types';
import { randomDelay } from '../core/AntiDetect';

interface VeteransVerifierOptions extends BaseVerifierOptions {
  chatGptAccessToken?: string;
}

export class VeteransVerifier extends BaseVerifier {
  private chatGptAccessToken: string;

  constructor(options: VeteransVerifierOptions) {
    // Pass empty URL to BaseVerifier since we generate session dynamically
    super('', options);
    this.chatGptAccessToken = options.chatGptAccessToken || '';
    this.programId = PROGRAM_IDS.veterans;
  }

  /**
   * Step 1: Create verification session via ChatGPT API
   */
  private async createVerificationSession(): Promise<string | null> {
    if (!this.chatGptAccessToken) {
      console.log('   [WARN] No ChatGPT Access Token provided. Cannot init session.');
      return null;
    }

    console.log('   -> Creating verification request via ChatGPT API...');
    
    try {
      // Use native fetch to avoid SheerID headers pollution
      const resp = await fetch(`${CHATGPT_API}/veterans/create_verification`, {
        method: 'POST',
        headers: {
            'authorization': `Bearer ${this.chatGptAccessToken}`,
            'content-type': 'application/json',
            'user-agent': this.client.getUserAgent(), // Use consistent UA
            'origin': 'https://chatgpt.com',
            'referer': 'https://chatgpt.com/',
        },
        body: JSON.stringify({ program_id: this.programId })
      });

      if (!resp.ok) {
        console.log(`   [ERROR] ChatGPT API failed: ${resp.status} ${resp.statusText}`);
        if (resp.status === 403 || resp.status === 401) {
             console.log('     Please provide a valid fresh Access Token.');
        }
        return null;
      }

      const data = await resp.json() as { verification_id?: string };
      return data.verification_id || null;

    } catch (e) {
      console.log(`   [ERROR] ChatGPT API connection failed: ${e}`);
      return null;
    }
  }

  async verify(): Promise<VerificationResult> {
    // 1. Init Session if needed
    if (!this.verificationId) {
        const vid = await this.createVerificationSession();
        if (!vid) {
            return { success: false, error: 'Failed to create verification session (Token invalid?)' };
        }
        this.verificationId = vid;
        console.log(`   ✅ Verification ID created: ${this.verificationId}`);
    }

    try {
      // 2. Setup Identity (US Veteran)
      const { firstName, lastName } = generateName();
      // Hardcode active military or veteran org (Army)
      this.organization = {
          id: 4070,
          idExtended: '4070',
          name: 'Army',
          type: 'MILITARY'
      } as unknown as Organization; 
      
      const email = generateEmail(firstName, lastName, 'gmail.com');
      const dob = '1990-05-15'; // Hardcode older for veteran realism
      const dischargeDate = '2023-01-01'; // Recently discharged

      console.log(`\n   🪖 Veteran: ${firstName} ${lastName}`);
      console.log(`   🛡️ Branch: ${this.organization.name}`);
      console.log(`   🎂 DOB: ${dob}`);

      // 3. Submit Military Status
      console.log('\n   ▶ Step 1/3: Submitting Status (VETERAN)...');
      
      // Corrected: request calls takes (method, endpoint, body)
      const statusResp = await this.client.request(
          'POST',
          `/verification/${this.verificationId}/step/collectMilitaryStatus`,
          { status: 'VETERAN' }
      );
      
      if (statusResp.status !== 200) {
          const errorMsg = statusResp.data.errorIds?.join(', ') || 'Unknown error';
          return { success: false, error: `Status submit failed: ${statusResp.status} (${errorMsg})` };
      }
      console.log('     [OK] Status submitted');

      await randomDelay();

      // 4. Submit Personal Info
      // Step name: collectInactiveMilitaryPersonalInfo
      const currentStep = statusResp.data.currentStep || VERIFICATION_STEPS.collectInactiveMilitaryPersonalInfo;
      
      if (currentStep === VERIFICATION_STEPS.collectInactiveMilitaryPersonalInfo) {
         console.log('   ▶ Step 2/3: Submitting Personal Info...');
         
         const payload = {
            firstName,
            lastName,
            birthDate: dob,
            email,
            phoneNumber: '',
            organization: this.organization!,
            dischargeDate: dischargeDate,
            deviceFingerprintHash: this.fingerprint,
            locale: 'en-US',
            country: 'US',
            metadata: {
                marketConsentValue: false,
                verificationId: this.verificationId,
                refererUrl: `https://services.sheerid.com/verify/${this.programId}/?verificationId=${this.verificationId}`,
                submissionOptIn: 'By submitting...',
            }
         };

         // Corrected: request calls takes (method, endpoint, body)
         const infoResp = await this.client.request(
             'POST',
             `/verification/${this.verificationId}/step/${currentStep}`,
             payload as unknown as Record<string, unknown>
         );

         if (infoResp.status !== 200) {
             const errorMsg = infoResp.data.errorIds?.join(', ') || 'Unknown error';
             return { success: false, error: `Info submit failed: ${infoResp.status} (${errorMsg})` };
         }

         const nextStep = infoResp.data.currentStep;
         
         if (nextStep === 'emailLoop' || nextStep === 'success') {
             return {
                 success: true,
                 message: 'Verification submitted! Please check your email.',
                 emailLoop: true,
                 verificationLink: `https://services.sheerid.com/verify/${this.programId}/?verificationId=${this.verificationId}`,
                 student: `${firstName} ${lastName}`,
                 email,
             };
         }
         
         return { success: false, error: `Unexpected next step: ${nextStep}` };
      }

      return { success: false, error: `Flow mismatch (Step: ${currentStep})` };

    } catch (e) {
      return { success: false, error: e instanceof Error ? e.message : String(e) };
    }
  }
}
