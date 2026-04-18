import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';

@Entity('study_sessions')
export class StudySession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ nullable: true })
  courseId: string;

  @ManyToOne(() => Course, { nullable: true })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @Column({ default: 0 })
  durationMinutes: number;

  @Column({ type: 'date' })
  sessionDate: string;

  @CreateDateColumn()
  startedAt: Date;

  @Column({ type: 'datetime', nullable: true })
  endedAt: Date;
}

@Entity('performance_snapshots')
export class PerformanceSnapshot {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  topic: string;

  @Column({ type: 'float', default: 0 })
  masteryScore: number;

  @Column({ type: 'float', nullable: true })
  predictedScore: number;

  @Column({ type: 'simple-json', nullable: true })
  weakAreas: string[];

  @CreateDateColumn()
  calculatedAt: Date;
}
