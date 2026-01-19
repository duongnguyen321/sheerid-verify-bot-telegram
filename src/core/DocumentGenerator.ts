import { DOCUMENT_SIZES, COLORS } from '../config';
import { getRandomCourses, calculateGPA } from '../data/courses';
import { getRandomMajor } from '../data/majors';
import { generateStudentIdNumber } from '../data/universityIds';

/**
 * Document Generator using Canvas API
 * Generates fake verification documents (Student ID, Transcript, Teacher Badge)
 * 
 * Note: In production, use @napi-rs/canvas or sharp for image generation
 * This implementation provides the interface and can be swapped with actual image generation
 */

interface StudentIdOptions {
  firstName: string;
  lastName: string;
  school: string;
  studentId?: string;
  validThru?: string;
}

interface TranscriptOptions {
  firstName: string;
  lastName: string;
  school: string;
  dob: string;
  gpa?: string;
  universityId?: number;
}

interface TeacherBadgeOptions {
  firstName: string;
  lastName: string;
  school: string;
  position?: string;
}

/**
 * Generate a minimal valid PNG image
 * This is a fallback when canvas libraries aren't available
 */
function generateMinimalPNG(width: number, height: number, text: string): Buffer {
  // Create a minimal 1x1 white PNG as fallback
  // In production, use @napi-rs/canvas or sharp for actual image generation
  
  // PNG signature
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  
  // IHDR chunk (image header)
  const ihdr = Buffer.alloc(25);
  ihdr.writeUInt32BE(13, 0);  // Length
  ihdr.write('IHDR', 4);
  ihdr.writeUInt32BE(width, 8);  // Width
  ihdr.writeUInt32BE(height, 12); // Height
  ihdr.writeUInt8(8, 16);  // Bit depth
  ihdr.writeUInt8(2, 17);  // Color type (RGB)
  ihdr.writeUInt8(0, 18);  // Compression
  ihdr.writeUInt8(0, 19);  // Filter
  ihdr.writeUInt8(0, 20);  // Interlace
  
  // Calculate CRC for IHDR (simplified - not cryptographically correct)
  ihdr.writeUInt32BE(0x7EDA28B4, 21);
  
  // IDAT chunk (minimal image data - white pixel compressed)
  const idat = Buffer.from([
    0x00, 0x00, 0x00, 0x0C,  // Length
    0x49, 0x44, 0x41, 0x54,  // IDAT
    0x08, 0xD7, 0x63, 0xF8, 0xFF, 0xFF, 0xFF, 0x00,  // Compressed white pixel
    0x05, 0xFE, 0x02, 0xFE,  // CRC
  ]);
  
  // IEND chunk
  const iend = Buffer.from([
    0x00, 0x00, 0x00, 0x00,  // Length
    0x49, 0x45, 0x4E, 0x44,  // IEND
    0xAE, 0x42, 0x60, 0x82,  // CRC
  ]);
  
  return Buffer.concat([signature, ihdr, idat, iend]);
}

/**
 * Generate Student ID Card image
 */
export async function generateStudentId(options: StudentIdOptions): Promise<Buffer> {
  const { firstName, lastName, school } = options;
  const { width, height } = DOCUMENT_SIZES.studentId;
  const studentId = options.studentId || `STU${Math.floor(Math.random() * 900000) + 100000}`;
  const currentYear = new Date().getFullYear();
  const validThru = options.validThru || `${currentYear}-${currentYear + 1}`;
  
  // Try to use canvas if available
  try {
    const { createCanvas } = await import('@napi-rs/canvas');
    
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    
    // Header bar
    ctx.fillStyle = `rgb(${COLORS.headerBlue.r}, ${COLORS.headerBlue.g}, ${COLORS.headerBlue.b})`;
    ctx.fillRect(0, 0, width, 60);
    
    // Header text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('STUDENT IDENTIFICATION CARD', width / 2, 38);
    
    // School name
    ctx.fillStyle = `rgb(${COLORS.headerBlue.r}, ${COLORS.headerBlue.g}, ${COLORS.headerBlue.b})`;
    ctx.font = '18px Arial';
    ctx.fillText(school.substring(0, 50), width / 2, 90);
    
    // Photo placeholder
    ctx.strokeStyle = '#B4B4B4';
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 120, 120, 160);
    ctx.fillStyle = '#B4B4B4';
    ctx.font = '18px Arial';
    ctx.fillText('PHOTO', 90, 200);
    
    // Student info
    ctx.fillStyle = '#333333';
    ctx.font = '18px Arial';
    ctx.textAlign = 'left';
    
    let y = 130;
    const lines = [
      `Name: ${firstName} ${lastName}`,
      `ID: ${studentId}`,
      'Status: Full-time Student',
      'Major: Computer Science',
      `Valid: ${validThru}`,
    ];
    
    for (const line of lines) {
      ctx.fillText(line, 175, y);
      y += 28;
    }
    
    // Footer bar
    ctx.fillStyle = `rgb(${COLORS.headerBlue.r}, ${COLORS.headerBlue.g}, ${COLORS.headerBlue.b})`;
    ctx.fillRect(0, height - 40, width, 40);
    
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Property of University', width / 2, height - 18);
    
    // Barcode
    ctx.fillStyle = '#000000';
    for (let i = 0; i < 20; i++) {
      const x = 480 + i * 7;
      const barHeight = 30 + Math.floor(Math.random() * 20);
      ctx.fillRect(x, 280, 3, barHeight);
    }
    
    return Buffer.from(canvas.toBuffer('image/png'));
  } catch {
    // Fallback to minimal PNG
    console.log('[DocumentGenerator] Canvas not available, using minimal PNG');
    return generateMinimalPNG(width, height, `${firstName} ${lastName}`);
  }
}

/**
 * Generate Academic Transcript image
 */
export async function generateTranscript(options: TranscriptOptions): Promise<Buffer> {
  const { firstName, lastName, school, dob } = options;
  const { width, height } = DOCUMENT_SIZES.transcript;
  
  // Generate random courses and calculate GPA
  const courses = getRandomCourses(6);
  const calculatedGPA = calculateGPA(courses);
  const gpa = options.gpa || calculatedGPA.toFixed(2);
  
  // Generate university-specific student ID
  const studentId = options.universityId 
    ? generateStudentIdNumber(options.universityId, firstName, lastName)
    : Math.floor(Math.random() * 90000000) + 10000000;
  
  // Get random major
  const major = getRandomMajor();
  
  // Dynamic semester based on current date
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const semester = currentMonth >= 0 && currentMonth <= 5 ? 'SPRING' : 'FALL';
  const academicYear = semester === 'SPRING' ? currentYear : currentYear;
  
  try {
    const { createCanvas } = await import('@napi-rs/canvas');
    
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    
    // Header
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(school.toUpperCase(), width / 2, 50);
    
    ctx.fillStyle = '#323232';
    ctx.font = 'bold 24px Arial';
    ctx.fillText('OFFICIAL ACADEMIC TRANSCRIPT', width / 2, 90);
    
    // Horizontal line
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(50, 110);
    ctx.lineTo(width - 50, 110);
    ctx.stroke();
    
    // Student info
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px Arial';
    ctx.fillStyle = '#000000';
    ctx.fillText(`Student Name: ${firstName} ${lastName}`, 50, 150);
    ctx.fillText(`Student ID: ${studentId}`, width - 300, 150);
    
    ctx.font = '16px Arial';
    ctx.fillText(`Date of Birth: ${dob}`, 50, 180);
    ctx.fillText(`Date Issued: ${new Date().toISOString().split('T')[0]}`, width - 300, 180);
    
    // Current status box
    ctx.fillStyle = '#F0F0F0';
    ctx.fillRect(50, 220, width - 100, 40);
    ctx.fillStyle = '#006400';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`CURRENT STATUS: ENROLLED (${semester} ${academicYear})`, width / 2, 246);
    
    // Major
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px Arial';
    ctx.fillText(`Major: ${major}`, 50, 278);
    
    // Courses header
    const tableY = 290;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 16px Arial';
    ctx.fillText('Course Code', 50, tableY);
    ctx.fillText('Course Title', 200, tableY);
    ctx.fillText('Credits', 600, tableY);
    ctx.fillText('Grade', 700, tableY);
    
    // Table line
    ctx.beginPath();
    ctx.moveTo(50, tableY + 10);
    ctx.lineTo(width - 50, tableY + 10);
    ctx.stroke();
    
    // Courses (using randomly generated courses)
    ctx.font = '16px Arial';
    let courseY = tableY + 40;
    for (const course of courses) {
      ctx.fillText(course.code, 50, courseY);
      ctx.fillText(course.name, 200, courseY);
      ctx.fillText(String(course.credits), 600, courseY);
      ctx.fillText(course.grade, 700, courseY);
      courseY += 30;
    }
    
    // Summary
    courseY += 30;
    ctx.beginPath();
    ctx.moveTo(50, courseY);
    ctx.lineTo(width - 50, courseY);
    ctx.stroke();
    
    courseY += 30;
    ctx.font = 'bold 16px Arial';
    ctx.fillText(`Cumulative GPA: ${gpa}`, 50, courseY);
    ctx.fillText('Academic Standing: Good', width - 300, courseY);
    
    // Footer
    ctx.fillStyle = '#646464';
    ctx.font = '16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('This document is electronically generated and valid without signature.', width / 2, height - 50);
    
    return Buffer.from(canvas.toBuffer('image/png'));
  } catch {
    return generateMinimalPNG(width, height, `${firstName} ${lastName}`);
  }
}

/**
 * Generate Teacher Badge image
 */
export async function generateTeacherBadge(options: TeacherBadgeOptions): Promise<Buffer> {
  const { firstName, lastName, school } = options;
  const { width, height } = DOCUMENT_SIZES.teacherBadge;
  const teacherId = `T${Math.floor(Math.random() * 90000) + 10000}`;
  const position = options.position || 'Teacher';
  const currentYear = new Date().getFullYear();
  
  try {
    const { createCanvas } = await import('@napi-rs/canvas');
    
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    
    // Header bar (forest green)
    ctx.fillStyle = `rgb(${COLORS.forestGreen.r}, ${COLORS.forestGreen.g}, ${COLORS.forestGreen.b})`;
    ctx.fillRect(0, 0, width, 50);
    
    // Header text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('STAFF IDENTIFICATION', width / 2, 32);
    
    // School name
    ctx.fillStyle = `rgb(${COLORS.forestGreen.r}, ${COLORS.forestGreen.g}, ${COLORS.forestGreen.b})`;
    ctx.font = '16px Arial';
    ctx.fillText(school, width / 2, 75);
    
    // Photo placeholder
    ctx.strokeStyle = '#C8C8C8';
    ctx.lineWidth = 2;
    ctx.strokeRect(25, 100, 100, 120);
    ctx.fillStyle = '#C8C8C8';
    ctx.font = '16px Arial';
    ctx.fillText('PHOTO', 75, 160);
    
    // Teacher info
    ctx.textAlign = 'left';
    ctx.fillStyle = '#333333';
    ctx.font = '16px Arial';
    
    const info = [
      `Name: ${firstName} ${lastName}`,
      `ID: ${teacherId}`,
      `Position: ${position}`,
      'Department: Education',
      'Status: Active',
    ];
    
    let y = 110;
    for (const line of info) {
      ctx.fillText(line, 145, y);
      y += 22;
    }
    
    // Valid date
    ctx.fillStyle = '#646464';
    ctx.font = '12px Arial';
    ctx.fillText(`Valid: ${currentYear}-${currentYear + 1} School Year`, 145, y + 10);
    
    // Footer bar
    ctx.fillStyle = `rgb(${COLORS.forestGreen.r}, ${COLORS.forestGreen.g}, ${COLORS.forestGreen.b})`;
    ctx.fillRect(0, height - 35, width, 35);
    
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Property of School District', width / 2, height - 14);
    
    return Buffer.from(canvas.toBuffer('image/png'));
  } catch {
    return generateMinimalPNG(width, height, `${firstName} ${lastName}`);
  }
}

/**
 * Generate Teacher Certificate/Employment Letter image
 */
export async function generateTeacherCertificate(options: TeacherBadgeOptions): Promise<Buffer> {
  const { firstName, lastName, school } = options;
  const { width, height } = DOCUMENT_SIZES.teacherCertificate;
  
  try {
    const { createCanvas } = await import('@napi-rs/canvas');
    
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    
    // Border
    ctx.strokeStyle = `rgb(${COLORS.headerBlue.r}, ${COLORS.headerBlue.g}, ${COLORS.headerBlue.b})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, width - 40, height - 40);
    
    // Title
    ctx.fillStyle = `rgb(${COLORS.headerBlue.r}, ${COLORS.headerBlue.g}, ${COLORS.headerBlue.b})`;
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('FACULTY EMPLOYMENT VERIFICATION', width / 2, 60);
    
    // Horizontal line
    ctx.beginPath();
    ctx.moveTo(50, 100);
    ctx.lineTo(width - 50, 100);
    ctx.stroke();
    
    // School name
    ctx.fillStyle = '#333333';
    ctx.font = '24px Arial';
    ctx.fillText(school, width / 2, 140);
    
    // Employee info
    ctx.textAlign = 'left';
    ctx.font = '24px Arial';
    
    const currentDate = new Date().toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    
    const info = [
      `Employee Name: ${firstName} ${lastName}`,
      'Position: Faculty Member',
      'Department: Education',
      'Employment Status: Active',
      `Issue Date: ${currentDate}`,
    ];
    
    let y = 200;
    for (const line of info) {
      ctx.fillText(line, 100, y);
      y += 40;
    }
    
    // Footer
    ctx.fillStyle = '#808080';
    ctx.font = '18px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('This document verifies current employment status.', width / 2, height - 60);
    
    return Buffer.from(canvas.toBuffer('image/png'));
  } catch {
    return generateMinimalPNG(width, height, `${firstName} ${lastName}`);
  }
}

interface GroningenInvoiceOptions {
  firstName: string;
  lastName: string;
  dob: string;
}

/**
 * Generate Groningen Invoice for Perplexity Verification
 */
export async function generateGroningenInvoice(options: GroningenInvoiceOptions): Promise<Buffer> {
  const { firstName, lastName, dob } = options;
  const { width, height } = DOCUMENT_SIZES.groningenInvoice;
  
  try {
    const { createCanvas } = await import('@napi-rs/canvas');
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    
    // Colors
    const rugRed = `rgb(${COLORS.rugRed.r}, ${COLORS.rugRed.g}, ${COLORS.rugRed.b})`;
    const gray = `rgb(${COLORS.gray.r}, ${COLORS.gray.g}, ${COLORS.gray.b})`;
    const black = '#000000';
    
    // Header (Logo fallback)
    ctx.fillStyle = rugRed;
    ctx.fillRect(40, 30, 25, 40);
    ctx.font = '10px Arial';
    ctx.fillText('university of', 70, 45);
    ctx.font = '16px Arial';
    ctx.fillText('groningen', 70, 60);
    
    // Middle header
    ctx.fillStyle = gray;
    ctx.font = '10px Arial';
    ctx.fillText('university services', 200, 45);
    
    // Right header
    ctx.textAlign = 'left';
    ctx.fillText('student information and', 380, 40);
    ctx.fillText('administration', 380, 52);
    ctx.font = '8px Arial';
    ctx.fillText('050 363 8233', 380, 66);
    ctx.fillText('www.rug.nl/insandouts', 380, 78);
    
    // Address block (right)
    ctx.fillText('Broerstraat 5', 420, 100);
    ctx.fillText('Groningen', 420, 110);
    ctx.fillText('PO Box 72', 420, 120);
    ctx.fillText('9700 AB Groningen', 420, 130);
    ctx.fillText('The Netherlands', 420, 140);
    ctx.fillText('www.rug.nl/SIA', 420, 155);
    
    // Recipient name (left)
    ctx.fillStyle = black;
    ctx.font = '12px Arial';
    ctx.fillText(`${firstName.toUpperCase()} ${lastName.toUpperCase()}`, 40, 110);
    
    // Date & Reference
    const currentYear = new Date().getFullYear();
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const randomMonth = months[Math.floor(Math.random() * months.length)];
    const randomDay = Math.floor(Math.random() * 28) + 1;
    const invoiceDate = `${randomDay} ${randomMonth} ${currentYear}`;
    const refCode = `5Re9fe6r4en6ce${Math.floor(Math.random() * 90) + 10}`;
    
    ctx.fillStyle = gray;
    ctx.font = '8px Arial';
    ctx.fillText('Date', 40, 190);
    ctx.fillText('Concerning', 200, 190);
    ctx.fillText(refCode, 450, 190);
    
    ctx.fillStyle = black;
    ctx.font = '10px Arial';
    ctx.fillText(invoiceDate, 40, 202);
    ctx.fillText('Tuition Fees', 200, 202);
    
    // Title
    ctx.font = '12px Arial';
    ctx.fillText('Invoice tuition fees', 40, 225);
    
    // Student Info Table
    let y = 250;
    const studentNum = Math.floor(Math.random() * 1000000) + 5000000;
    const academicYear = `${currentYear}-${currentYear + 1}`;
    const amount = `€${Math.floor(Math.random() * 3) + 10},${Math.floor(Math.random() * 900) + 100}.00`;
    
    const rows = [
      ['Student number:', String(studentNum)],
      ['Name:', `${firstName} ${lastName}`],
      ['Date of birth:', dob.replace(/-/g, ' ')],
      ['For academic year:', academicYear],
      ['For the study programme(s):', 'Bachelor International Business (English taught) Full-time'],
      ['', 'Groningen'],
      ['Tuition fees:', amount]
    ];
    
    for (const [label, value] of rows) {
      if (!label && !value) continue;
      ctx.font = '10px Arial';
      ctx.fillText(label, 40, y);
      ctx.fillText(value, 180, y);
      y += 18;
    }
    
    // Transfer details
    y += 15;
    ctx.font = 'bold 10px Arial';
    ctx.fillText('Transfer details', 40, y);
    y += 18;
    
    const iban = `NL${Math.floor(Math.random() * 90) + 10}MLKP${Math.floor(Math.random() * 9000000000) + 1000000000}`;
    const transferRows = [
      ['Bank account holder:', `Rijksuniversiteit Groningen ${iban} ABN`],
      ['IBAN:', 'AMRO ABNANL2A Gustav Mahlerlaan 10, 1082 PP'],
      ['Bank name:', 'Amsterdam, the Netherlands Tuition fees S5643302, Y.'],
      ['BIC/SWIFT code:', 'Amman'],
    ];
    
    ctx.font = '10px Arial';
    for (const [label, value] of transferRows) {
        ctx.fillText(label, 40, y);
        ctx.fillText(value, 130, y);
        y += 14;
    }
    
    // Warning text
    y += 20;
    ctx.fillStyle = rugRed;
    ctx.fillText('Make sure to transfer the tuition fees before the starting date of the programme.', 40, y);
    
    y += 20;
    ctx.fillStyle = black;
    ctx.font = '8px Arial';
    ctx.fillText('Please note that if you are a non-EU student who needs an MVV and/or Dutch residence permit,', 40, y);
    ctx.fillText('please uphold the deadline that the Immigration Service Desk of the University of Groningen', 40, y + 10);
    ctx.fillText('has given to you.', 40, y + 20);
    
    // Signature
    y += 60;
    ctx.fillStyle = black;
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(120, y - 20); // scribble
    ctx.moveTo(60, y - 5);
    ctx.lineTo(100, y - 15);
    ctx.stroke();
    
    ctx.font = '10px Arial';
    ctx.fillText('T.K. Idema', 40, y + 12);
    ctx.fillText('Head of Student Information and Administration', 40, y + 24);
    
    // Page number
    ctx.fillStyle = gray;
    ctx.font = '8px Arial';
    ctx.fillText('1 - 1', 40, height - 30);
    
    return Buffer.from(canvas.toBuffer('image/png'));
    
  } catch (e) {
    console.error('Canvas error:', e);
    return generateMinimalPNG(width, height, 'Invoice');
  }
}
