import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, OneToMany, JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Attempt } from '../../assessments/entities/assessment.entity';

export enum ProctoringStatus {
  CLEAN = 'clean',
  FLAGGED = 'flagged',
  REVIEWED = 'reviewed',
}

export enum ViolationType {
  FACE_NOT_DETECTED = 'face_not_detected',
  MULTIPLE_FACES = 'multiple_faces',
  GAZE_AWAY = 'gaze_away',
  AUDIO_DETECTED = 'audio_detected',
  TAB_SWITCH = 'tab_switch',
}

@Entity('proctoring_sessions')
export class ProctoringSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  attemptId: string;

  @ManyToOne(() => Attempt)
  @JoinColumn({ name: 'attemptId' })
  attempt: Attempt;

  @Column()
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'float', default: 0 })
  cheatingConfidence: number;

  @Column({ type: 'varchar', default: ProctoringStatus.CLEAN })
  status: ProctoringStatus;

  @OneToMany(() => Violation, (v) => v.proctoringSession, { cascade: true })
  violations: Violation[];

  @CreateDateColumn()
  startedAt: Date;

  @Column({ type: 'datetime', nullable: true })
  endedAt: Date;
}

@Entity('violations')
export class Violation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  proctoringSessionId: string;

  @ManyToOne(() => ProctoringSession, (ps) => ps.violations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'proctoringSessionId' })
  proctoringSession: ProctoringSession;

  @Column({ type: 'varchar' })
  type: ViolationType;

  @Column({ type: 'float' })
  confidence: number;

  @CreateDateColumn()
  occurredAt: Date;

  @Column({ nullable: true })
  screenshotUrl: string;
}
