/**
 * Course data for realistic transcript generation
 * 45+ courses from 9 departments
 */

export interface Course {
  code: string;
  name: string;
  credits: number;
  department: string;
}

// Computer Science
const CS_COURSES: Course[] = [
  { code: 'CS 101', name: 'Introduction to Computer Science', credits: 3, department: 'Computer Science' },
  { code: 'CS 201', name: 'Data Structures', credits: 4, department: 'Computer Science' },
  { code: 'CS 301', name: 'Algorithms', credits: 4, department: 'Computer Science' },
  { code: 'CS 315', name: 'Database Systems', credits: 3, department: 'Computer Science' },
  { code: 'CS 401', name: 'Operating Systems', credits: 4, department: 'Computer Science' },
  { code: 'CS 450', name: 'Machine Learning', credits: 3, department: 'Computer Science' },
];

// Mathematics
const MATH_COURSES: Course[] = [
  { code: 'MATH 151', name: 'Calculus I', credits: 4, department: 'Mathematics' },
  { code: 'MATH 152', name: 'Calculus II', credits: 4, department: 'Mathematics' },
  { code: 'MATH 221', name: 'Linear Algebra', credits: 3, department: 'Mathematics' },
  { code: 'MATH 301', name: 'Probability & Statistics', credits: 3, department: 'Mathematics' },
  { code: 'MATH 401', name: 'Differential Equations', credits: 4, department: 'Mathematics' },
];

// Physics
const PHYS_COURSES: Course[] = [
  { code: 'PHYS 101', name: 'General Physics I', credits: 4, department: 'Physics' },
  { code: 'PHYS 102', name: 'General Physics II', credits: 4, department: 'Physics' },
  { code: 'PHYS 201', name: 'Modern Physics', credits: 3, department: 'Physics' },
  { code: 'PHYS 301', name: 'Quantum Mechanics', credits: 4, department: 'Physics' },
];

// Chemistry
const CHEM_COURSES: Course[] = [
  { code: 'CHEM 101', name: 'General Chemistry', credits: 4, department: 'Chemistry' },
  { code: 'CHEM 201', name: 'Organic Chemistry I', credits: 4, department: 'Chemistry' },
  { code: 'CHEM 202', name: 'Organic Chemistry II', credits: 4, department: 'Chemistry' },
  { code: 'CHEM 301', name: 'Biochemistry', credits: 3, department: 'Chemistry' },
];

// Biology
const BIO_COURSES: Course[] = [
  { code: 'BIO 101', name: 'Introduction to Biology', credits: 4, department: 'Biology' },
  { code: 'BIO 201', name: 'Cell Biology', credits: 4, department: 'Biology' },
  { code: 'BIO 301', name: 'Genetics', credits: 4, department: 'Biology' },
  { code: 'BIO 350', name: 'Molecular Biology', credits: 3, department: 'Biology' },
];

// English
const ENGL_COURSES: Course[] = [
  { code: 'ENGL 101', name: 'English Composition', credits: 3, department: 'English' },
  { code: 'ENGL 201', name: 'American Literature', credits: 3, department: 'English' },
  { code: 'ENGL 250', name: 'Creative Writing', credits: 3, department: 'English' },
  { code: 'ENGL 301', name: 'Technical Writing', credits: 3, department: 'English' },
];

// History
const HIST_COURSES: Course[] = [
  { code: 'HIST 101', name: 'World History I', credits: 3, department: 'History' },
  { code: 'HIST 102', name: 'World History II', credits: 3, department: 'History' },
  { code: 'HIST 201', name: 'American History', credits: 3, department: 'History' },
  { code: 'HIST 301', name: 'Modern European History', credits: 3, department: 'History' },
];

// Economics
const ECON_COURSES: Course[] = [
  { code: 'ECON 101', name: 'Principles of Microeconomics', credits: 3, department: 'Economics' },
  { code: 'ECON 102', name: 'Principles of Macroeconomics', credits: 3, department: 'Economics' },
  { code: 'ECON 301', name: 'Econometrics', credits: 4, department: 'Economics' },
  { code: 'ECON 401', name: 'International Economics', credits: 3, department: 'Economics' },
];

// Psychology
const PSYCH_COURSES: Course[] = [
  { code: 'PSYCH 101', name: 'Introduction to Psychology', credits: 3, department: 'Psychology' },
  { code: 'PSYCH 201', name: 'Developmental Psychology', credits: 3, department: 'Psychology' },
  { code: 'PSYCH 301', name: 'Cognitive Psychology', credits: 3, department: 'Psychology' },
  { code: 'PSYCH 350', name: 'Abnormal Psychology', credits: 3, department: 'Psychology' },
];

// All courses combined
export const ALL_COURSES: Course[] = [
  ...CS_COURSES,
  ...MATH_COURSES,
  ...PHYS_COURSES,
  ...CHEM_COURSES,
  ...BIO_COURSES,
  ...ENGL_COURSES,
  ...HIST_COURSES,
  ...ECON_COURSES,
  ...PSYCH_COURSES,
];

// Possible grades with weights (better grades more common)
export const GRADE_WEIGHTS = [
  { grade: 'A', points: 4.0, weight: 25 },
  { grade: 'A-', points: 3.7, weight: 20 },
  { grade: 'B+', points: 3.3, weight: 20 },
  { grade: 'B', points: 3.0, weight: 15 },
  { grade: 'B-', points: 2.7, weight: 10 },
  { grade: 'C+', points: 2.3, weight: 5 },
  { grade: 'C', points: 2.0, weight: 5 },
];

/**
 * Get a random weighted grade
 */
export function getRandomGrade(): { grade: string; points: number } {
  const totalWeight = GRADE_WEIGHTS.reduce((sum, g) => sum + g.weight, 0);
  let random = Math.random() * totalWeight;
  
  for (const g of GRADE_WEIGHTS) {
    random -= g.weight;
    if (random <= 0) {
      return { grade: g.grade, points: g.points };
    }
  }
  
  return { grade: 'B', points: 3.0 };
}

/**
 * Get random courses for a transcript
 */
export function getRandomCourses(count: number = 6): Array<Course & { grade: string; points: number }> {
  const shuffled = [...ALL_COURSES].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.min(count, shuffled.length));
  
  return selected.map(course => ({
    ...course,
    ...getRandomGrade(),
  }));
}

/**
 * Calculate GPA from courses
 */
export function calculateGPA(courses: Array<{ credits: number; points: number }>): number {
  const totalPoints = courses.reduce((sum, c) => sum + (c.credits * c.points), 0);
  const totalCredits = courses.reduce((sum, c) => sum + c.credits, 0);
  return totalCredits > 0 ? totalPoints / totalCredits : 0;
}
