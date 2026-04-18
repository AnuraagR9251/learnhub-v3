// Shared TypeScript types for the LearnHub frontend

export enum UserRole {
  STUDENT = 'student',
  INSTRUCTOR = 'instructor',
  ADMIN = 'admin',
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  college?: string;
  year?: string;
  preferences?: Record<string, any>;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: Pick<User, 'id' | 'email' | 'fullName' | 'role'>;
}

export interface Course {
  id: string;
  title: string;
  description?: string;
  instructorId: string;
  instructor?: User;
  subject: string;
  thumbnailUrl?: string;
  status: 'draft' | 'published' | 'archived';
  totalLessons: number;
  color: string;
  modules?: CourseModule[];
  createdAt: string;
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  orderIndex: number;
  lessons?: Lesson[];
}

export interface Lesson {
  id: string;
  moduleId: string;
  title: string;
  content?: string;
  videoUrl?: string;
  type: 'video' | 'text' | 'assignment' | 'quiz' | 'coding';
  orderIndex: number;
  durationMinutes: number;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  course?: Course;
  progressPct: number;
  status: 'active' | 'completed' | 'dropped';
  enrolledAt: string;
  completedAt?: string;
}

export interface Quiz {
  id: string;
  courseId?: string;
  title: string;
  type: 'mcq' | 'coding' | 'mixed';
  difficulty: 'easy' | 'medium' | 'hard' | 'adaptive';
  timeLimitSeconds: number;
  isProctored: boolean;
  maxAttempts: number;
  isPublished?: boolean;
  publishedAt?: string | null;
  createdById?: string | null;
  questions?: Question[];
  createdAt: string;
}

export interface Question {
  id: string;
  quizId: string;
  questionText: string;
  type: 'mcq' | 'coding';
  options?: string[];
  correctOptionIndex?: number;
  explanation?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
}

export interface Attempt {
  id: string;
  userId: string;
  quizId: string;
  quiz?: Quiz;
  score: number;
  totalPoints: number;
  percentage: number;
  timeUsedSeconds: number;
  status: 'in_progress' | 'completed' | 'abandoned';
  answers?: Answer[];
  startedAt: string;
  completedAt?: string;
}

export interface Answer {
  id: string;
  attemptId: string;
  questionId: string;
  question?: Question;
  selectedOption?: number;
  isCorrect: boolean;
  timeSpentSeconds: number;
}

export interface XPInfo {
  xp: number;
  level: number;
  title: string;
  min: number;
  max: number;
  pct: number;
  toNext: number;
}

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  lastActivityDate?: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  earned: boolean;
  earnedAt?: string;
}

export interface DashboardMetrics {
  totalCourses: number;
  completedCourses: number;
  inProgressCourses: number;
  totalQuizzes: number;
  avgScore: number;
  totalStudyMinutes: number;
  recentScores: { quizId: string; score: number; date: string }[];
}

export interface Certificate {
  id: string;
  userId: string;
  courseId: string;
  course?: Course;
  certificateNumber: string;
  qrCodeUrl: string;
  pdfUrl: string;
  issuedAt: string;
}

export interface LeaderboardEntry {
  userId: string;
  user?: User;
  totalXp: number;
  streak: number;
  level: { level: number; title: string };
}
