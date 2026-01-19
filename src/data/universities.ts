import type { University } from '../types';

/**
 * University database with weighted selection support
 * Weights are based on historical success rates
 * 
 * NOTE: As of Jan 2026, new Gemini student sign-ups are US-ONLY
 * Other countries may work for Spotify/YouTube but Gemini requires US universities
 */

// US Universities - Required for Gemini, high success for all services
export const US_UNIVERSITIES: University[] = [
    {"id": 2565, "name": "Pennsylvania State University-Main Campus", "domain": "psu.edu", "weight": 100},
    {"id": 3499, "name": "University of California, Los Angeles", "domain": "ucla.edu", "weight": 98},
    {"id": 3491, "name": "University of California, Berkeley", "domain": "berkeley.edu", "weight": 97},
    {"id": 1953, "name": "Massachusetts Institute of Technology", "domain": "mit.edu", "weight": 95},
    {"id": 3113, "name": "Stanford University", "domain": "stanford.edu", "weight": 95},
    {"id": 2285, "name": "New York University", "domain": "nyu.edu", "weight": 96},
    {"id": 1426, "name": "Harvard University", "domain": "harvard.edu", "weight": 92},
    {"id": 590759, "name": "Yale University", "domain": "yale.edu", "weight": 90},
    {"id": 2626, "name": "Princeton University", "domain": "princeton.edu", "weight": 90},
    {"id": 698, "name": "Columbia University", "domain": "columbia.edu", "weight": 92},
    {"id": 3508, "name": "University of Chicago", "domain": "uchicago.edu", "weight": 88},
    {"id": 943, "name": "Duke University", "domain": "duke.edu", "weight": 88},
    {"id": 751, "name": "Cornell University", "domain": "cornell.edu", "weight": 90},
    {"id": 2420, "name": "Northwestern University", "domain": "northwestern.edu", "weight": 88},
];

// International Universities - May work for Spotify/YouTube but NOT for Gemini
export const INTERNATIONAL_UNIVERSITIES: University[] = [
  // Canada
  { id: 328355, name: 'University of Toronto', domain: 'utoronto.ca', weight: 40 },
  { id: 328315, name: 'University of British Columbia', domain: 'ubc.ca', weight: 38 },
  // UK
  { id: 273409, name: 'University of Oxford', domain: 'ox.ac.uk', weight: 35 },
  { id: 273378, name: 'University of Cambridge', domain: 'cam.ac.uk', weight: 35 },
  // Australia
  { id: 345301, name: 'The University of Melbourne', domain: 'unimelb.edu.au', weight: 30 },
  { id: 345303, name: 'The University of Sydney', domain: 'sydney.edu.au', weight: 28 },
];

// All universities (for Spotify/YouTube)
export const UNIVERSITIES: University[] = [
  ...US_UNIVERSITIES,
  ...INTERNATIONAL_UNIVERSITIES,
];

// Groningen for Perplexity bypass
export const GRONINGEN: University = {
  id: 291085,
  name: 'University of Groningen',
  domain: 'rug.nl',
  weight: 100,
};
