/**
 * University-specific student ID formats
 */

interface UniversityIdFormat {
  prefix: string;
  digits: number;
  suffix?: string;
}

const UNIVERSITY_ID_FORMATS: Record<number, UniversityIdFormat> = {
  // Penn State
  2565: { prefix: 'PSU', digits: 8 },
  // UCLA
  3499: { prefix: '', digits: 9 },
  // UC Berkeley
  3491: { prefix: '', digits: 8 },
  // MIT
  1953: { prefix: '', digits: 9 },
  // Stanford
  3113: { prefix: '', digits: 8 },
  // NYU
  2285: { prefix: 'N', digits: 8 },
  // Harvard
  1426: { prefix: '', digits: 8 },
  // Yale
  590759: { prefix: '', digits: 8 },
  // Princeton
  2626: { prefix: '', digits: 7 },
  // Columbia
  698: { prefix: '', digits: 7, suffix: 'UNI' },
  // UChicago
  3508: { prefix: '', digits: 7 },
  // Duke
  943: { prefix: '', digits: 7 },
  // Cornell
  751: { prefix: '', digits: 7 },
  // Northwestern
  2420: { prefix: '', digits: 7 },
  // Santa Monica College
  2874: { prefix: '', digits: 7 },
  // Northern Virginia CC
  2350: { prefix: '', digits: 7 },
};

/**
 * Generate a university-specific student ID
 */
export function generateStudentIdNumber(universityId: number, firstName: string, lastName: string): string {
  const format = UNIVERSITY_ID_FORMATS[universityId];
  
  if (format) {
    const digits = Array(format.digits)
      .fill(0)
      .map(() => Math.floor(Math.random() * 10))
      .join('');
    
    let id = format.prefix + digits;
    if (format.suffix) {
      id += format.suffix;
    }
    return id;
  }
  
  // Default format: first initial + last initial + 7 digits
  const firstInitial = firstName[0].toUpperCase();
  const lastInitial = lastName[0].toUpperCase();
  const digits = Math.floor(Math.random() * 9000000) + 1000000;
  return `${firstInitial}${lastInitial}${digits}`;
}
