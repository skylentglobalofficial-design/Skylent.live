export type UserRole =
  | "super_admin"
  | "admin"
  | "teacher"
  | "student"
  | "open_student"
  | "parent"
  | "SUPER_ADMIN"
  | "ORG_ADMIN"
  | "FACULTY"
  | "STUDENT"
  | "OPEN_STUDENT"
  | "PARENT";

export interface pagination {
  total: number;
  page: number;
  pages: number;
  limit: number;
}

export interface organization {
  _id?: string;
  id?: string;
  name: string;
  slug?: string;
}

export interface user {
  _id: string;
  /** API may also return Prisma-style id (normalized to _id in api layer) */
  id?: string;
  name: string;
  email: string;
  phone?: string | null;
  googleId?: string | null;
  role: UserRole;
  organization?: organization | null;
  organizationId?: string;
  studentClass?: Class;
  teacherSubjects?: subject[];
  /** null = Super Admin has not limited this user */
  featureKeys?: string[] | null;
  featureFullAccess?: boolean;
}

export interface academicYear {
  _id: string;
  name: string; // "2024-2025"
  fromYear: Date; // "2024-09-01"
  toYear: Date; // "2025-06-30"
  isCurrent: boolean; // true/false
}

export interface Class {
  _id: string;
  name: string; // e.g., "Grade 10"
  academicYear: academicYear; // Link to "2024-2025"
  program?: { _id: string; name: string; code?: string };
  currentSemester?: { _id: string; name: string };
  classTeacher?: user; // The main teacher in charge
  subjects?: subject[]; // List of subjects taught in this class
  students?: user[]; // List of students enrolled
  studentCount?: number;
  capacity: number; // Max students allowed (optional)
}

export interface subject {
  _id: string;
  name: string; // "Mathematics"
  code: string; // "MATH101"
  teacher?: user[]; // Default teacher for this subject
  isActive: boolean; // Indicates if the subject is currently active
}

export interface question {
  _id: string;
  questionText: string;
  type: string;
  options: string[]; // Array of strings e.g. ["A", "B", "C", "D"]
  correctAnswer: string; // Hidden from students in default queries
  points: number;
}

export interface exam {
  _id: string;
  title: string;
  subject: subject;
  class: Class;
  teacher: user;
  duration: number; // in minutes
  questions: question[];
  dueDate: Date;
  isActive: boolean;
}

export interface Submission {
  _id: string;
  score: number;
  exam: exam; // The populated exam with answers
  answers: { questionId: string; answer: string }[];
}

export interface period {
  _id: string;
  subject: { _id: string; name: string; code: string };
  teacher: { _id: string; name: string };
  startTime: string; // e.g., "08:00"
  endTime: string; // e.g., "08:45"
}

export interface schedule {
  day: string; // "Monday", "Tuesday", etc.
  periods: period[];
}
