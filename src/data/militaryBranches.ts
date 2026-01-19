import type { MilitaryBranch } from '../types';

/**
 * Military Branch Organization IDs for Veterans verification
 */
export const MILITARY_BRANCHES: Record<string, MilitaryBranch> = {
  'Army': { id: 4070, name: 'Army' },
  'Air Force': { id: 4073, name: 'Air Force' },
  'Navy': { id: 4072, name: 'Navy' },
  'Marine Corps': { id: 4071, name: 'Marine Corps' },
  'Coast Guard': { id: 4074, name: 'Coast Guard' },
  'Space Force': { id: 4544268, name: 'Space Force' },
  'Army National Guard': { id: 4075, name: 'Army National Guard' },
  'Army Reserve': { id: 4076, name: 'Army Reserve' },
  'Air National Guard': { id: 4079, name: 'Air National Guard' },
  'Air Force Reserve': { id: 4080, name: 'Air Force Reserve' },
  'Navy Reserve': { id: 4078, name: 'Navy Reserve' },
  'Marine Corps Reserve': { id: 4077, name: 'Marine Corps Forces Reserve' },
  'Coast Guard Reserve': { id: 4081, name: 'Coast Guard Reserve' },
};

/**
 * Match input string to a military branch
 */
export function matchBranch(input: string): string {
  const normalized = input.toUpperCase().replace('US ', '').trim();
  
  // Exact match
  for (const branch of Object.keys(MILITARY_BRANCHES)) {
    if (branch.toUpperCase() === normalized) {
      return branch;
    }
  }
  
  // Fuzzy matching
  if (normalized.includes('MARINE') && !normalized.includes('RESERVE')) {
    return 'Marine Corps';
  }
  if (normalized.includes('ARMY') && normalized.includes('NATIONAL')) {
    return 'Army National Guard';
  }
  if (normalized.includes('ARMY') && normalized.includes('RESERVE')) {
    return 'Army Reserve';
  }
  if (normalized.includes('ARMY')) {
    return 'Army';
  }
  if (normalized.includes('NAVY') && normalized.includes('RESERVE')) {
    return 'Navy Reserve';
  }
  if (normalized.includes('NAVY')) {
    return 'Navy';
  }
  if (normalized.includes('AIR') && normalized.includes('NATIONAL')) {
    return 'Air National Guard';
  }
  if (normalized.includes('AIR') && normalized.includes('RESERVE')) {
    return 'Air Force Reserve';
  }
  if (normalized.includes('AIR')) {
    return 'Air Force';
  }
  if (normalized.includes('COAST') && normalized.includes('RESERVE')) {
    return 'Coast Guard Reserve';
  }
  if (normalized.includes('COAST')) {
    return 'Coast Guard';
  }
  if (normalized.includes('SPACE')) {
    return 'Space Force';
  }
  
  // Default
  return 'Army';
}
