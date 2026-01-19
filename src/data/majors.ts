/**
 * 20 Realistic college majors
 */

export const MAJORS = [
  'Computer Science',
  'Computer Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Biology',
  'Chemistry',
  'Physics',
  'Mathematics',
  'Statistics',
  'Economics',
  'Business Administration',
  'Finance',
  'Psychology',
  'Political Science',
  'History',
  'English Literature',
  'Communications',
  'Sociology',
  'Environmental Science',
];

/**
 * Get a random major
 */
export function getRandomMajor(): string {
  return MAJORS[Math.floor(Math.random() * MAJORS.length)];
}
