import { Bot, Context, session, InputFile } from 'grammy';
import { VerificationService } from '../services/VerificationService';
import type { BotConfig } from '../types';
import { 
  SPOTIFY_HELP, 
  YOUTUBE_HELP, 
  GEMINI_HELP, 
  BOLTNEW_HELP, 
  K12_HELP, 
  PERPLEXITY_HELP,
  VETERANS_HELP
} from './HelpMessages';

interface SessionData {
  awaitingUrl?: string;
}

type BotContext = Context & { session: SessionData };

/**
 * Telegram Bot for SheerID Verification
 */
export class TelegramBot {
  private bot: Bot<BotContext>;
  private service: VerificationService;
  
  constructor(config: BotConfig) {
    this.bot = new Bot<BotContext>(config.token);
    this.service = new VerificationService({ proxy: config.proxy });
    
    // Session middleware
    this.bot.use(session({ 
      initial: (): SessionData => ({})
    }));
    
    this.setupCommands();
    this.setupHandlers();
  }
  
  /**
   * Setup bot commands
   */
  private setupCommands(): void {
    this.bot.api.setMyCommands([
      { command: 'start', description: 'Show main menu' },
      { command: 'spotify', description: 'Verify Spotify Premium Student' },
      { command: 'youtube', description: 'Verify YouTube Premium Student' },
      { command: 'gemini', description: 'Verify Google One AI Premium' },
      { command: 'boltnew', description: 'Verify Bolt.new Teacher Discount' },
      { command: 'k12', description: 'Verify ChatGPT Plus K12 Teacher' },
      { command: 'k12', description: 'Verify ChatGPT Plus K12 Teacher' },
      { command: 'canva', description: 'Canva Teacher (Doc Gen)' },
      { command: 'perplexity', description: 'Perplexity Pro (Student)' },
      { command: 'veterans', description: 'Verify ChatGPT Plus (Veterans)' },
      { command: 'stats', description: 'Show success rate statistics' },
      { command: 'help', description: 'Show help message' },
    ]);
  }

  /**
   * Get user-friendly error message
   */
  private getFriendlyErrorMessage(error: string): string {
    if (error.includes('fraudRulesReject')) {
      return `🛑 *CRITICAL ERROR: LINK BANNED*\n\n` +
             `This Verification link has been flagged by SheerID's anti-fraud system.\n\n` +
             `👉 *SOLUTION:*\n` +
             `1. Go back to the offer page\n` +
             `2. Generate a **FRESH** verification link\n` +
             `3. Send the NEW link here\n\n` +
             `_Note: Retrying this same link will ALWAYS fail._`;
    }
    
    if (error.includes('404') || error.includes('notFound')) {
      return `❌ *Link Expired or Invalid*\n\n` +
             `The verification link is invalid or has expired.\n` +
             `Please generate a new link and try again.`;
    }
    
    if (error.includes('invalidOrganization')) {
      return `⚠️ *Invalid Organization Error*\n\n` +
             `The selected school was rejected (likely due to VPN/Proxy geo-location).\n\n` +
             `💡 *Solutions:*\n` +
             `1. Use a **US residential proxy** for Gemini/Spotify/YouTube\n` +
             `2. Use a **Netherlands proxy** for Perplexity\n` +
             `3. Try again - a different random school may work`;
    }
    
    return `❌ *Verification Failed*\n\n${error}`;
  }

  /**
   * Send success response with document and instructions
   */
  private async sendSuccessResponse(ctx: Context, result: any, serviceType: string = 'general'): Promise<void> {
    // Send document if available
    if (result.document) {
      try {
        const inputFile = new InputFile(result.document, 'verification_document.png');
        await ctx.replyWithPhoto(inputFile, { caption: '📄 Generated Verification Document' });
      } catch (e) {
        console.error('Failed to send photo:', e);
        await ctx.reply('⚠️ Failed to send document image, but verification was submitted.');
      }
    }

    // Prepare message
    let msg = `✅ *Verification Submitted!*\n\n` +
              `👤 Name: ${result.student || result.teacher}\n` +
              `📧 Email: ${result.email}\n` +
              `🏫 Org: ${result.school}\n\n`;

    if (result.verificationLink) {
        msg += `🔗 *Verification Link:*\n` +
               `\`${result.verificationLink}\`\n\n` +
               `👉 *INSTRUCTIONS:*\n` +
               `👉 *Follow this to ensure verification success:*\n` +
               `1. **COPY** the link above\n`;

        if (serviceType === 'perplexity') {
            msg += `2. Open it in a browser **(Use NETHERLANDS VPN)** 🇳🇱\n`;
            msg += `3. The uploaded invoice should auto-verify.\n`;
        } else if (serviceType === 'boltnew') {
            msg += `2. Open it in a browser **(Use US VPN)** 🇺🇸\n`;
            msg += `3. Upload the generated **Employment Certificate** manually if asked.\n`;
        } else if (serviceType === 'canva') {
             msg += `2. Go to Canva Education Verification page\n`;
             msg += `3. Select **UK** as country\n`;
             msg += `4. Upload the generated **Teacher ID** manually\n`;
        } else if (serviceType === 'gemini') {
            msg += `2. Open it in a browser **(Use US RESIDENTIAL PROXY/VPN)** 🇺🇸\n`;
            msg += `3. Google is strict. Use clean IP.\n`;
        } else {
            // Spotify, YouTube, etc.
            msg += `2. Open it in a browser **(Use US VPN)** 🇺🇸\n`;
            msg += `3. Follow any remaining steps manually\n`;
        }
        
        msg += `\n`;
    }

    if (result.autoPass) {
        msg += `🚀 *AUTO-PASS!* No document review needed!\n`;
    } else {
        msg += `⏳ Wait 24-48 hours for manual review.\n`;
    }

    await ctx.reply(msg, { parse_mode: 'Markdown' });
  }

  /**
   * Send failure response with available info (student, school, document, link)
   */
  private async sendFailureResponse(ctx: Context, result: any, serviceType: string = 'general'): Promise<void> {
    // Send document if available (helps user see what was generated)
    if (result.document) {
      try {
        const inputFile = new InputFile(result.document, 'failed_verification_document.png');
        await ctx.replyWithPhoto(inputFile, { caption: '📄 Generated Document (Failed Verification)' });
      } catch (e) {
        // Silently fail if photo can't be sent
      }
    }

    // Build error message with available info
    let msg = this.getFriendlyErrorMessage(result.error || 'Unknown error') + '\n\n';
    
    if (result.student) {
      msg += `👤 *Student:* ${result.student}\n`;
    }
    if (result.email) {
      msg += `📧 *Email:* ${result.email}\n`;
    }
    if (result.school) {
      msg += `🏫 *School:* ${result.school}\n`;
    }
    if (result.verificationLink) {
      msg += `\n🔗 *Link:*\n\`${result.verificationLink}\`\n`;
      msg += `\n_You can try opening this link manually in a browser with a good VPN._`;
    }

    await ctx.reply(msg, { parse_mode: 'Markdown' });
  }
  
  /**
   * Setup message handlers
   */
  private setupHandlers(): void {
    // Start command
    this.bot.command('start', async (ctx) => {
      await ctx.reply(
        `🔐 *SheerID Verification Bot*\n\n` +
        `Welcome! I can help you verify student/teacher status for various services.\n\n` +
        `*Available Commands:*\n` +
        `🎵 /spotify <url> - Spotify Premium Student\n` +
        `🎬 /youtube <url> - YouTube Premium Student\n` +
        `🤖 /gemini <url> - Google One AI Premium\n` +
        `⚡ /boltnew <url> - Bolt.new Teacher Discount\n` +
        `🏫 /k12 <url> - ChatGPT Plus K12 Teacher\n` +
        `🎨 /canva - Canva Teacher (Doc Gen)\n` +
        `🧠 /perplexity <url> - Perplexity Pro (Student)\n` +
        `🪖 /veterans - ChatGPT Plus (Veterans)\n` +
        `📊 /stats - Show statistics\n` +
        `❓ /help - Show help\n\n` +
        `_Send a verification URL to get started!_`,
        { parse_mode: 'Markdown' }
      );
    });
    
    // Help command
    this.bot.command('help', async (ctx) => {
      await ctx.reply(
        `❓ *How to use this bot*\n\n` +
        `1. Go to the service's student discount page\n` +
        `2. Start the verification process\n` +
        `3. When you reach the SheerID form, copy the URL\n` +
        `4. Send the URL to this bot with the appropriate command\n\n` +
        `*Example:*\n` +
        `/spotify https://services.sheerid.com/verify/...?verificationId=xxx\n\n` +
        `*Tips:*\n` +
        `• Use a residential proxy for best results\n` +
        `• Wait 24-48 hours for manual document review\n` +
        `• K12 verification often auto-approves without docs\n\n` +
        `⚠️ *Disclaimer:* For educational purposes only.`,
        { parse_mode: 'Markdown' }
      );
    });
    
    // Stats command
    this.bot.command('stats', async (ctx) => {
      const stats = this.service.getStats();
      const topOrgs = this.service.getTopOrgs(5);
      
      let message = `📊 *Verification Statistics*\n\n`;
      message += `Total Attempts: ${stats.total}\n`;
      message += `✅ Success: ${stats.success}\n`;
      message += `❌ Failed: ${stats.failed}\n`;
      message += `📈 Success Rate: ${stats.rate.toFixed(1)}%\n\n`;
      
      if (topOrgs.length > 0) {
        message += `*Top Performing Organizations:*\n`;
        for (const org of topOrgs) {
          message += `• ${org.name.substring(0, 30)}... (${org.rate.toFixed(0)}%)\n`;
        }
      }
      
      await ctx.reply(message, { parse_mode: 'Markdown' });
    });
    
    // Spotify verification
    this.bot.command('spotify', async (ctx) => {
      const url = ctx.match;
      if (!url || !url.includes('sheerid.com')) {
        await ctx.reply(SPOTIFY_HELP, { parse_mode: 'Markdown', link_preview_options: { is_disabled: true } });
        return;
      }
      
      await ctx.reply('🔄 Processing Spotify verification...');
      
      try {
        const result = await this.service.verifyStudent({ 
          url, 
          target: 'spotify' 
        });
        
        if (result.success) {
          await this.sendSuccessResponse(ctx, result, 'spotify');
        } else {
          await this.sendFailureResponse(ctx, result, 'spotify');
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        await ctx.reply(this.getFriendlyErrorMessage(msg), { parse_mode: 'Markdown' });
      }
    });
    
    // YouTube verification
    this.bot.command('youtube', async (ctx) => {
      const url = ctx.match;
      if (!url || !url.includes('sheerid.com')) {
        await ctx.reply(YOUTUBE_HELP, { parse_mode: 'Markdown', link_preview_options: { is_disabled: true } });
        return;
      }
      
      await ctx.reply('🔄 Processing YouTube verification...');
      
      try {
        const result = await this.service.verifyStudent({ 
          url, 
          target: 'youtube' 
        });
        
        if (result.success) {
          await this.sendSuccessResponse(ctx, result, 'youtube');
        } else {
          await this.sendFailureResponse(ctx, result, 'youtube');
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        await ctx.reply(this.getFriendlyErrorMessage(msg), { parse_mode: 'Markdown' });
      }
    });
    
    // Gemini verification
    this.bot.command('gemini', async (ctx) => {
      const url = ctx.match;
      if (!url || !url.includes('sheerid.com')) {
        await ctx.reply(GEMINI_HELP, { parse_mode: 'Markdown', link_preview_options: { is_disabled: true } });
        return;
      }
      
      await ctx.reply('🔄 Processing Gemini verification...');
      
      try {
        const result = await this.service.verifyStudent({ 
          url, 
          target: 'gemini' 
        });
        
        if (result.success) {
          await this.sendSuccessResponse(ctx, result, 'gemini');
        } else {
          await this.sendFailureResponse(ctx, result, 'gemini');
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        await ctx.reply(this.getFriendlyErrorMessage(msg), { parse_mode: 'Markdown' });
      }
    });
    
    // Bolt.new verification
    this.bot.command('boltnew', async (ctx) => {
      const url = ctx.match;
      if (!url || !url.includes('sheerid.com')) {
        await ctx.reply(BOLTNEW_HELP, { parse_mode: 'Markdown', link_preview_options: { is_disabled: true } });
        return;
      }
      
      await ctx.reply('🔄 Processing Bolt.new teacher verification...');
      
      try {
        const result = await this.service.verifyTeacher({ url });
        
        if (result.success) {
          await this.sendSuccessResponse(ctx, result, 'boltnew');
        } else {
          await ctx.reply(this.getFriendlyErrorMessage(result.error || 'Unknown error'), { parse_mode: 'Markdown' });
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        await ctx.reply(this.getFriendlyErrorMessage(msg), { parse_mode: 'Markdown' });
      }
    });
    
    // K12 verification
    this.bot.command('k12', async (ctx) => {
      const url = ctx.match;
      if (!url || !url.includes('sheerid.com')) {
        await ctx.reply(K12_HELP, { parse_mode: 'Markdown', link_preview_options: { is_disabled: true } });
        return;
      }
      
      await ctx.reply('🔄 Processing K12 teacher verification...');
      
      try {
        const result = await this.service.verifyK12({ url });
        
        if (result.success) {
          await this.sendSuccessResponse(ctx, result, 'k12');
        } else if (result.emailLoop) {
          await ctx.reply(
            `⚠️ *Email Verification Required*\n\n` +
            `This school (${result.school}) requires email verification.\n\n` +
            `Please try:\n` +
            `1. Get a NEW verification link\n` +
            `2. Run /k12 again with the new link\n` +
            `3. Different random data may auto-pass`,
            { parse_mode: 'Markdown' }
          );
        } else {
          await ctx.reply(this.getFriendlyErrorMessage(result.error || 'Unknown error'), { parse_mode: 'Markdown' });
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        await ctx.reply(this.getFriendlyErrorMessage(msg), { parse_mode: 'Markdown' });
      }
    });

    // Canva verification
    this.bot.command('canva', async (ctx) => {
      await ctx.reply('🎨 Generating Canva Teacher Document...');
      
      try {
        // No URL needed for Canva
        const result = await this.service.verifyCanva({ url: '' });
        
        if (result.success) {
          await this.sendSuccessResponse(ctx, result, 'canva');
        } else {
          await ctx.reply(this.getFriendlyErrorMessage(result.error || 'Unknown error'), { parse_mode: 'Markdown' });
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        await ctx.reply(this.getFriendlyErrorMessage(msg), { parse_mode: 'Markdown' });
      }
    });

    // Perplexity verification
    this.bot.command('perplexity', async (ctx) => {
      const url = ctx.match;
      if (!url || !url.includes('sheerid.com')) {
        await ctx.reply(PERPLEXITY_HELP, { parse_mode: 'Markdown', link_preview_options: { is_disabled: true } });
        return;
      }
      
      await ctx.reply('🔄 Processing Perplexity verification (Groningen Bypass)...');
      
      try {
        const result = await this.service.verifyPerplexity({ url });
        
        if (result.success) {
          await this.sendSuccessResponse(ctx, result, 'perplexity');
        } else {
          await ctx.reply(this.getFriendlyErrorMessage(result.error || 'Unknown error'), { parse_mode: 'Markdown' });
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unknown error';
        await ctx.reply(this.getFriendlyErrorMessage(msg), { parse_mode: 'Markdown' });
      }
    });

    // Veterans verification
    this.bot.command('veterans', async (ctx) => {
       // Check for access token argument if provided? No, usually config.
       // But if user provides it: /veterans <token>
       const tokenArg = ctx.match; // Optional

       await ctx.reply('🪖 Starting ChatGPT Veterans Verification...');
       
       try {
           const result = await this.service.verifyVeterans({ 
               url: '', 
               accessToken: tokenArg,
            });

           if (result.success) {
               if (result.emailLoop) {
                   await ctx.reply(
                       `✅ *Verification Submitted via ChatGPT!*\n\n` +
                       `📧 **Email Verification Required**\n` +
                       `Check your email (${result.email}) to click the link.\n` +
                       `Then go back to ChatGPT to confirm.`
                   );
               } else {
                   await this.sendSuccessResponse(ctx, result, 'veterans');
               }
           } else {
               await ctx.reply(this.getFriendlyErrorMessage(result.error || 'Unknown error'), { parse_mode: 'Markdown' });
           }
       } catch (error) {
           const msg = error instanceof Error ? error.message : 'Unknown error';
           await ctx.reply(this.getFriendlyErrorMessage(msg), { parse_mode: 'Markdown' });
       }
    });
    
    // Handle plain URLs (try to detect type automatically)
    this.bot.on('message:text', async (ctx) => {
      const text = ctx.message.text;
      
      if (text.includes('sheerid.com')) {
        await ctx.reply(
          '🔍 I detected a SheerID URL!\n\n' +
          'Please use one of these commands:\n' +
          '• /spotify <url> - For Spotify\n' +
          '• /youtube <url> - For YouTube\n' +
          '• /gemini <url> - For Gemini\n' +
          '• /boltnew <url> - For Bolt.new\n' +
          '• /boltnew <url> - For Bolt.new\n' +
          '• /k12 <url> - For ChatGPT K12\n' +
          '• /canva - For Canva\n' +
          '• /perplexity <url> - For Perplexity\n' +
          '• /veterans - For Veterans'
        );
      }
    });
  }
  
  /**
   * Start the bot
   */
  async start(): Promise<void> {
    console.log('🤖 Starting Telegram bot...');
    // Drop pending updates to avoid processing old messages on restart
    await this.bot.start({
      drop_pending_updates: true,
    });
  }
  
  /**
   * Stop the bot
   */
  stop(): void {
    this.bot.stop();
    console.log('🛑 Bot stopped');
  }
}
