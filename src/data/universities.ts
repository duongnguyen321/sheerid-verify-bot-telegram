export const US_UNIVERSITIES = [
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
    {"id": 2874, "name": "Santa Monica College", "domain": "smc.edu", "weight": 85},
    {"id": 2350, "name": "Northern Virginia Community College", "domain": "nvcc.edu", "weight": 84},
];

export const INTERNATIONAL_UNIVERSITIES = [
  { id: 18338, name: 'University of Toronto', weight: 100, domain: 'utoronto.ca' },
  { id: 1729, name: 'McGill University', weight: 100, domain: 'mcgill.ca' },
  { id: 2533, name: 'University of British Columbia', weight: 100, domain: 'ubc.ca' },
  { id: 1205, name: 'University of Melbourne', weight: 80, domain: 'unimelb.edu.au' },
  { id: 1218, name: 'University of Sydney', weight: 80, domain: 'sydney.edu.au' },
  { id: 1206, name: 'Monash University', weight: 80, domain: 'monash.edu' },
];

export const UNIVERSITIES = [
  ...US_UNIVERSITIES,
  ...INTERNATIONAL_UNIVERSITIES
];
