import { generateTeacherBadge } from '../core/DocumentGenerator';
import { generateName, generateEmail } from '../data/names';
import { VerificationResult } from '../types';

const UK_SCHOOLS = [
  "Leeds Grammar School",
  "Manchester Grammar School",
  "King Edward's School",
  "St Paul's School",
  "Westminster School",
  "Eton College",
  "Harrow School",
  "Rugby School",
];

export class CanvaVerifier {
  /**
   * Mock verification for Canva (Document Generator)
   */
  async verify(): Promise<VerificationResult> {
    // 1. Generate Identity
    const { firstName, lastName } = generateName();
    const school = UK_SCHOOLS[Math.floor(Math.random() * UK_SCHOOLS.length)];
    const email = generateEmail(firstName, lastName, 'sch.uk');
    
    // 2. Generate Document
    console.log(`\n   👩‍🏫 Teacher: ${firstName} ${lastName}`);
    console.log(`   gl School: ${school}`);
    console.log('   ▶ Generating Teacher ID Card...');
    
    const doc = await generateTeacherBadge({
      firstName,
      lastName,
      school,
      position: 'Head of Department'
    });
    
    console.log(`     📄 Size: ${(doc.length / 1024).toFixed(1)} KB`);
    
    return {
      success: true,
      message: 'Document generated! Upload manually to Canva.',
      teacher: `${firstName} ${lastName}`,
      email,
      school,
      document: doc,
      // No link because it's manual
    };
  }
}
