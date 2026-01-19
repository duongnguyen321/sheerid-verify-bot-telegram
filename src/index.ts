/**
 * SheerID Verification Service - TypeScript Implementation
 * 
 * A comprehensive verification service for Telegram bot integration
 * Supports: Spotify, YouTube, Gemini, Bolt.new, K12, and more
 * 
 * @author ThanhNguyxn
 * @license MIT
 */

import { VerificationService } from './services/VerificationService';
import { TelegramBot } from './bot/TelegramBot';

// Re-export for library usage
export { VerificationService } from './services/VerificationService';
export { StatsService } from './services/StatsService';
export { StudentVerifier, TeacherVerifier, K12Verifier } from './verifiers';
export * from './types';
export * from './config';

/**
 * Main entry point
 */
async function main() {
  console.log('\n🔐 SheerID Verification Service');
  console.log('━'.repeat(50));
  
  // Check for Telegram bot token
  const token = process.env.TELEGRAM_BOT_TOKEN;
  
  if (token) {
    // Start as Telegram bot
    console.log('📱 Running in Telegram Bot mode');
    
    const bot = new TelegramBot({
      token,
      proxy: process.env.PROXY_URL,
    });
    
    await bot.start();
  } else {
    // Run in CLI demo mode
    console.log('📋 Running in CLI demo mode');
    console.log('   Set TELEGRAM_BOT_TOKEN to run as a bot\n');
    
    const service = new VerificationService({
      proxy: process.env.PROXY_URL,
    });
    
    // Show service capabilities
    console.log('Available verification types:');
    console.log('  • verifyStudent(url, target)  - Spotify, YouTube, Gemini');
    console.log('  • verifyTeacher(url)          - Bolt.new');
    console.log('  • verifyK12(url)              - ChatGPT Plus K12\n');
    
    console.log('Example usage:');
    console.log('  const service = new VerificationService();');
    console.log('  const result = await service.verifyStudent({');
    console.log('    url: "https://services.sheerid.com/verify/...?verificationId=xxx",');
    console.log('    target: "spotify"');
    console.log('  });\n');
    
    // Show stats
    service.printStats();
    
    console.log('\n💡 To test verification, provide a URL:');
    console.log('   VERIFICATION_URL=<url> bun run start');
    
    // Check if a URL was provided via env
    const testUrl = process.env.VERIFICATION_URL;
    const testType = process.env.VERIFICATION_TYPE || 'gemini';
    
    if (testUrl) {
      console.log('\n' + '━'.repeat(50));
      console.log(`Running ${testType} verification...`);
      
      if (testType === 'spotify' || testType === 'youtube' || testType === 'gemini') {
        const result = await service.verifyStudent({
          url: testUrl,
          target: testType as 'spotify' | 'youtube' | 'gemini',
        });
        console.log('\nResult:', JSON.stringify(result, null, 2));
      } else if (testType === 'teacher' || testType === 'boltnew') {
        const result = await service.verifyTeacher({ url: testUrl });
        console.log('\nResult:', JSON.stringify(result, null, 2));
      } else if (testType === 'k12') {
        const result = await service.verifyK12({ url: testUrl });
        console.log('\nResult:', JSON.stringify(result, null, 2));
      }
    }
  }
}

// Run if executed directly
main().catch((error) => {
  console.error('❌ Error:', error);
  process.exit(1);
});
