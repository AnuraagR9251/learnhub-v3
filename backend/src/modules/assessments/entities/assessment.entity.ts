import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, OneToMany, JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';

export enum QuizType {
  MCQ = 'mcq',
  CODING = 'coding',
  MIXED = 'mixed',
}

export enum Difficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
  ADAPTIVE = 'adaptive',
}

@Entity('quizzes')
export class Quiz {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: true })
  courseId: string;

  @ManyToOne(() => Course, { nullable: true })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @Column()
  title: string;

  @Column({ type: 'varchar', default: QuizType.MCQ })
  type: QuizType;

  @Column({ type: 'varchar', default: Difficulty.MEDIUM })
  difficulty: Difficulty;

  @Column({ default: 600 }) // 10 minutes
  timeLimitSeconds: number;

  @Column({ default: false })
  isProctored: boolean;

  @Column({ default: 3 })
  maxAttempts: number;

  @Column({ default: false })
  isPublished: boolean;

  @Column({ type: 'datetime', nullable: true })
  publishedAt: Date | null;

  @Column({ nullable: true })
  createdById: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'createdById' })
  createdBy: User;

  @OneToMany(() => Question, (q) => q.quiz, { cascade: true })
  questions: Question[];

  @CreateDateColumn()
  createdAt: Date;
}

@Entity('questions')
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  quizId: string;

  @ManyToOne(() => Quiz, (q) => q.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'quizId' })
  quiz: Quiz;

  @Column({ type: 'text' })
  questionText: string;

  @Column({ type: 'varchar', default: QuizType.MCQ })
  type: QuizType;

  @Column({ type: 'simple-json', nullable: true })
  options: string[]; // MCQ options

  @Column({ nullable: true })
  correctOptionIndex: number;

  @Column({ type: 'text', nullable: true })
  explanation: string;

  @Column({ type: 'varchar', default: Difficulty.MEDIUM })
  difficulty: Difficulty;

  @Column({ default: 10 })
  points: number;
}

export enum AttemptStatus {
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  ABANDONED = 'abandoned',
}

@Entity('attempts')
export class Attempt {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  quizId: string;

  @ManyToOne(() => Quiz)
  @JoinColumn({ name: 'quizId' })
  quiz: Quiz;

  @Column({ default: 0 })
  score: number;

  @Column({ default: 0 })
  totalPoints: number;

  @Column({ type: 'float', default: 0 })
  percentage: number;

  @Column({ default: 0 })
  timeUsedSeconds: number;

  @Column({ type: 'varchar', default: AttemptStatus.IN_PROGRESS })
  status: AttemptStatus;

  @OneToMany(() => Answer, (a) => a.attempt, { cascade: true })
  answers: Answer[];

  @CreateDateColumn()
  startedAt: Date;

  @Column({ type: 'datetime', nullable: true })
  completedAt: Date;
}

@Entity('answers')
export class Answer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  attemptId: string;

  @ManyToOne(() => Attempt, (a) => a.answers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'attemptId' })
  attempt: Attempt;

  @Column()
  questionId: string;

  @ManyToOne(() => Question, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'questionId' })
  question: Question;

  @Column({ nullable: true })
  selectedOption: number;

  @Column({ type: 'text', nullable: true })
  codeAnswer: string;

  @Column({ default: false })
  isCorrect: boolean;

  @Column({ default: 0 })
  timeSpentSeconds: number;
}
