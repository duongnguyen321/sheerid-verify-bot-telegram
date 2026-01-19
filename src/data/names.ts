/**
 * Name generation using Faker for unlimited unique names
 */

import { faker } from '@faker-js/faker';

export const EMAIL_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
];

/**
 * Generate a random first and last name using Faker
 */
export function generateName(): { firstName: string; lastName: string } {
  return {
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
  };
}

/**
 * Generate email based on name and domain
 */
export function generateEmail(firstName: string, lastName: string, domain: string): string {
  const patterns = [
    `${firstName[0].toLowerCase()}${lastName.toLowerCase()}${Math.floor(Math.random() * 900) + 100}`,
    `${firstName.toLowerCase()}.${lastName.toLowerCase()}${Math.floor(Math.random() * 90) + 10}`,
    `${lastName.toLowerCase()}${firstName[0].toLowerCase()}${Math.floor(Math.random() * 900) + 100}`,
  ];
  const pattern = patterns[Math.floor(Math.random() * patterns.length)];
  return `${pattern}@${domain}`;
}

/**
 * Generate personal email (for veterans, etc.)
 */
export function generatePersonalEmail(firstName: string, lastName: string): string {
  const domain = EMAIL_DOMAINS[Math.floor(Math.random() * EMAIL_DOMAINS.length)];
  const suffix = Math.floor(Math.random() * 900) + 100;
  return `${firstName.toLowerCase()}.${lastName.toLowerCase()}${suffix}@${domain}`;
}

/**
 * Generate birth date for student (18-24 years old)
 */
export function generateStudentBirthDate(): string {
  const currentYear = new Date().getFullYear();
  const minYear = currentYear - 24;
  const maxYear = currentYear - 18;
  const year = minYear + Math.floor(Math.random() * (maxYear - minYear + 1));
  const month = Math.floor(Math.random() * 12) + 1;
  const day = Math.floor(Math.random() * 28) + 1;
  return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}

/**
 * Generate birth date for teacher (25-55 years old)
 */
export function generateTeacherBirthDate(): string {
  const currentYear = new Date().getFullYear();
  const minYear = currentYear - 55;
  const maxYear = currentYear - 25;
  const year = minYear + Math.floor(Math.random() * (maxYear - minYear + 1));
  const month = Math.floor(Math.random() * 12) + 1;
  const day = Math.floor(Math.random() * 28) + 1;
  return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}
