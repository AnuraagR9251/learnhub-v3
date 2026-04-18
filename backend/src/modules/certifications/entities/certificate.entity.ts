import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';

@Entity('certificates')
export class Certificate {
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

  @Column({ unique: true })
  certificateNumber: string;

  @Column({ nullable: true })
  qrCodeUrl: string;

  @Column({ nullable: true })
  pdfUrl: string;

  @CreateDateColumn()
  issuedAt: Date;

  @Column({ type: 'datetime', nullable: true })
  expiresAt: Date;
}
