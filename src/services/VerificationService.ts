import { StudentVerifier, TeacherVerifier, K12Verifier, CanvaVerifier, PerplexityVerifier, VeteransVerifier } from '../verifiers';
import { StatsService } from './StatsService';
import type { 
  ServiceConfig, 
  VerificationResult,
  VerificationRequest,
  StudentVerificationRequest,
  TeacherVerificationRequest,
  K12VerificationRequest,
  VeteransVerificationRequest,
  PerplexityVerificationRequest,
} from '../types';

/**
 * Main Verification Service
 * Provides a unified interface for all verification types
 */
export class VerificationService {
  private stats: StatsService;
  private config: ServiceConfig;
  
  constructor(config: ServiceConfig = {}) {
    this.config = config;
    this.stats = new StatsService(config.statsFile);
  }
  
  /**
   * Verify student status (Spotify, YouTube, Gemini)
   */
  async verifyStudent(request: StudentVerificationRequest): Promise<VerificationResult> {
    const { url, target, proxy } = request;
    
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log(`║  🎵 ${target.charAt(0).toUpperCase() + target.slice(1)} Student Verification`.padEnd(57) + '║');
    console.log('╚════════════════════════════════════════════════════════╝');
    console.log('\n   ⏳ Processing...');
    
    const verifier = new StudentVerifier(url, target, {
      onStats: (org, success) => this.stats.record(org, success),
    });
    
    // Check link first
    const check = await verifier.checkLink();
    if (!check.valid) {
      console.log(`\n   ❌ Link Error: ${check.error}`);
      return { success: false, error: check.error };
    }
    
    const result = await verifier.verify();
    
    this.printResult(result);
    this.stats.printStats();
    
    return result;
  }
  
  /**
   * Verify teacher status (Bolt.new)
   */
  async verifyTeacher(request: TeacherVerificationRequest): Promise<VerificationResult> {
    const { url, proxy } = request;
    
    console.log('\n═════════════════════════════════════════════════════════');
    console.log('   🎓 Bolt.new Teacher Verification');
    console.log('   SheerID Teacher Verification');
    console.log('═════════════════════════════════════════════════════════');
    console.log('\n   ⏳ Processing...');
    
    const verifier = new TeacherVerifier(url, {
      onStats: (org, success) => this.stats.record(org, success),
    });
    
    // Check link first
    const check = await verifier.checkLink();
    if (!check.valid) {
      console.log(`\n   ❌ Link Error: ${check.error}`);
      return { success: false, error: check.error };
    }
    
    const result = await verifier.verify();
    
    this.printResult(result, 'teacher');
    
    return result;
  }
  
  /**
   * Verify K12 teacher status (ChatGPT Plus)
   */
  async verifyK12(request: K12VerificationRequest): Promise<VerificationResult> {
    const { url, proxy } = request;
    
    console.log('\n═════════════════════════════════════════════════════════');
    console.log('   🏫 K12 Teacher Verification Tool');
    console.log('   SheerID K12 Teacher Verification (High School)');
    console.log('═════════════════════════════════════════════════════════');
    console.log('\n   ⏳ Processing...');
    
    const verifier = new K12Verifier(url, {
      onStats: (org, success) => this.stats.record(org, success),
    });
    
    // Check link first
    const check = await verifier.checkLink();
    if (!check.valid) {
      console.log(`\n   ❌ Link Error: ${check.error}`);
      return { success: false, error: check.error };
    }
    
    const result = await verifier.verify();
    
    this.printK12Result(result);
    
    return result;
  }

  /**
   * Verify Canva (Document Generation)
   */
  async verifyCanva(request: VerificationRequest): Promise<VerificationResult> {
    console.log('\n═════════════════════════════════════════════════════════');
    console.log('   🎨 Canva Teacher Verification (Doc Gen)');
    console.log('═════════════════════════════════════════════════════════');
    
    const verifier = new CanvaVerifier();
    const result = await verifier.verify();
    
    this.printResult(result, 'teacher');
    return result;
  }

  /**
   * Verify Perplexity Pro
   */
  async verifyPerplexity(request: PerplexityVerificationRequest): Promise<VerificationResult> {
    const { url, proxy } = request;
    
    console.log('\n═════════════════════════════════════════════════════════');
    console.log('   🧠 Perplexity Pro Student Verification');
    console.log('   Strategy: Groningen Bypass (NL Proxy)');
    console.log('═════════════════════════════════════════════════════════');
    
    const verifier = new PerplexityVerifier(url, {
      proxy,
      onStats: (org: string, success: boolean) => this.stats.record(org, success),
    });
    
    const result = await verifier.verify();
    this.printResult(result, 'student');
    return result;
  }

  /**
   * Verify Veterans (ChatGPT)
   */
  async verifyVeterans(request: VeteransVerificationRequest): Promise<VerificationResult> {
      console.log('\n═════════════════════════════════════════════════════════');
      console.log('   🪖 ChatGPT Plus Veterans Verification');
      console.log('═════════════════════════════════════════════════════════');

      const verifier = new VeteransVerifier({
          proxy: request.proxy,
          onStats: (org: string, success: boolean) => this.stats.record(org, success),
          chatGptAccessToken: this.config.chatGptAccessToken || request.accessToken,
      });

      const result = await verifier.verify();
      
      this.printK12Result(result); // Reuse K12 print style (email loop handling)
      return result;
  }
  
  /**
   * Print verification result
   */
  private printResult(result: VerificationResult, type: 'student' | 'teacher' = 'student'): void {
    console.log('\n' + '─'.repeat(58));
    
    if (result.success) {
      console.log('   🎉 SUCCESS!');
      console.log(`   👤 ${result.student || result.teacher}`);
      console.log(`   📧 ${result.email}`);
      console.log(`   🏫 ${result.school}`);
      console.log();
      console.log('   ⏳ Wait 24-48 hours for manual review');
    } else {
      console.log(`   ❌ FAILED: ${result.error}`);
    }
    
    console.log('─'.repeat(58));
  }
  
  /**
   * Print K12 verification result (includes auto-pass and emailLoop handling)
   */
  private printK12Result(result: VerificationResult): void {
    console.log('\n' + '─'.repeat(55));
    
    if (result.success) {
      console.log('   ✅ [SUCCESS] Verification submitted!');
      console.log(`   Teacher: ${result.teacher || result.student}`); // Handles veterans too
      console.log(`   Email: ${result.email}`);
      
      if (result.autoPass) {
        console.log('   🚀 AUTO-PASS: No document review needed!');
      }
    } else if (result.emailLoop) {
      console.log('   ⚠️  EMAIL VERIFICATION REQUIRED');
      console.log('─'.repeat(55));
      console.log(`   School/Branch: ${result.school}`);
      console.log(`   Name: ${result.teacher || result.student}`);
      console.log();
      console.log('   This verification detected an Email Loop.');
      console.log('   Please check your email to complete verification.');
    } else {
      console.log(`   ❌ [FAILED] ${result.error}`);
    }
    
    console.log('─'.repeat(55));
  }
  
  /**
   * Get verification statistics
   */
  getStats() {
    return this.stats.getSummary();
  }
  
  /**
   * Get top performing organizations
   */
  getTopOrgs(limit = 5) {
    return this.stats.getTopOrgs(limit);
  }
  
  /**
   * Print current statistics
   */
  printStats(): void {
    this.stats.printStats();
  }
}
