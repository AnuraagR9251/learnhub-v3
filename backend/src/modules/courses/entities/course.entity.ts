import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, OneToMany, JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum CourseStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column()
  instructorId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'instructorId' })
  instructor: User;

  @Column()
  subject: string;

  @Column({ nullable: true })
  thumbnailUrl: string;

  @Column({ type: 'varchar', default: CourseStatus.DRAFT })
  status: CourseStatus;

  @Column({ default: 0 })
  totalLessons: number;

  @Column({ default: '#7c3aed' })
  color: string;

  @OneToMany(() => CourseModule, (m) => m.course, { cascade: true })
  modules: CourseModule[];

  @CreateDateColumn()
  createdAt: Date;
}

@Entity('course_modules')
export class CourseModule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  courseId: string;

  @ManyToOne(() => Course, (c) => c.modules, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @Column()
  title: string;

  @Column({ default: 0 })
  orderIndex: number;

  @OneToMany(() => Lesson, (l) => l.module, { cascade: true })
  lessons: Lesson[];
}

export enum LessonType {
  VIDEO = 'video',
  TEXT = 'text',
  ASSIGNMENT = 'assignment',
  QUIZ = 'quiz',
  CODING = 'coding',
}

@Entity('lessons')
export class Lesson {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  moduleId: string;

  @ManyToOne(() => CourseModule, (m) => m.lessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'moduleId' })
  module: CourseModule;

  @Column()
  title: string;

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ nullable: true })
  videoUrl: string;

  @Column({ type: 'varchar', default: LessonType.TEXT })
  type: LessonType;

  @Column({ default: 0 })
  orderIndex: number;

  @Column({ default: 10 })
  durationMinutes: number;
}

export enum EnrollmentStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  DROPPED = 'dropped',
}

@Entity('enrollments')
export class Enrollment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  courseId: string;

  @ManyToOne(() => Course)
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @Column({ type: 'float', default: 0 })
  progressPct: number;

  @Column({ type: 'varchar', default: EnrollmentStatus.ACTIVE })
  status: EnrollmentStatus;

  @CreateDateColumn()
  enrolledAt: Date;

  @Column({ type: 'datetime', nullable: true })
  completedAt: Date;
}

@Entity('lesson_progress')
export class LessonProgress {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  enrollmentId: string;

  @ManyToOne(() => Enrollment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'enrollmentId' })
  enrollment: Enrollment;

  @Column()
  lessonId: string;

  @ManyToOne(() => Lesson)
  @JoinColumn({ name: 'lessonId' })
  lesson: Lesson;

  @Column({ default: false })
  completed: boolean;

  @Column({ default: 0 })
  timeSpentSeconds: number;

  @Column({ type: 'datetime', nullable: true })
  completedAt: Date;
}
