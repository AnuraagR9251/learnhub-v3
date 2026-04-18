import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StudySession, PerformanceSnapshot } from './entities/analytics.entity';
import { Attempt, AttemptStatus } from '../assessments/entities/assessment.entity';
import { Course, Enrollment, EnrollmentStatus } from '../courses/entities/course.entity';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(StudySession) private sessionRepo: Repository<StudySession>,
    @InjectRepository(PerformanceSnapshot) private snapshotRepo: Repository<PerformanceSnapshot>,
    @InjectRepository(Attempt) private attemptRepo: Repository<Attempt>,
    @InjectRepository(Enrollment) private enrollmentRepo: Repository<Enrollment>,
    @InjectRepository(Course) private courseRepo: Repository<Course>,
  ) { }

  async getDashboardMetrics(userId: string) {
    const enrollments = await this.enrollmentRepo.find({ where: { userId } });
    
    // Fix: Get total completed attempts count accurately
    const totalQuizzes = await this.attemptRepo.count({
      where: { userId, status: AttemptStatus.COMPLETED }
    });

    const attempts = await this.attemptRepo.find({
      where: { userId, status: AttemptStatus.COMPLETED },
      order: { completedAt: 'DESC' },
      take: 20,
    });

    const totalStudyMinutes = await this.sessionRepo
      .createQueryBuilder('s')
      .select('COALESCE(SUM(s.durationMinutes), 0)', 'total')
      .where('s.userId = :userId', { userId })
      .getRawOne();

    return {
      totalCourses: enrollments.length,
      completedCourses: enrollments.filter((e) => e.status === 'completed').length,
      inProgressCourses: enrollments.filter((e) => e.status === 'active').length,
      totalQuizzes,
      avgScore: attempts.length > 0
        ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length)
        : 0,
      totalStudyMinutes: parseInt(totalStudyMinutes.total, 10),
      recentScores: attempts.slice(0, 10).map((a) => ({
        quizId: a.quizId,
        score: a.percentage,
        date: a.completedAt,
      })),
    };
  }

  async getHeatmap(userId: string, days = 20) {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const sessions = await this.sessionRepo.find({
      where: { userId },
      order: { sessionDate: 'ASC' },
    });

    const map: Record<string, number> = {};
    sessions.forEach((s) => {
      map[s.sessionDate] = (map[s.sessionDate] || 0) + s.durationMinutes;
    });

    const cells: { date: string; minutes: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      cells.push({ date: key, minutes: map[key] || 0 });
    }
    return cells;
  }

  async getPerformanceTrends(userId: string) {
    const attempts = await this.attemptRepo.find({
      where: { userId, status: AttemptStatus.COMPLETED },
      relations: ['quiz'],
      order: { completedAt: 'ASC' },
      take: 30,
    });

    return attempts.map((a) => ({
      quizTitle: a.quiz?.title,
      score: a.percentage,
      date: a.completedAt,
      timeUsed: a.timeUsedSeconds,
    }));
  }

  async logStudySession(userId: string, durationMinutes: number, courseId?: string) {
    const sessionDate = new Date().toISOString().slice(0, 10);
    let session = await this.sessionRepo.findOne({
      where: { userId, sessionDate }
    });

    if (session) {
      session.durationMinutes += durationMinutes;
    } else {
      session = this.sessionRepo.create({
        userId,
        durationMinutes,
        courseId,
        sessionDate,
      });
    }
    return this.sessionRepo.save(session);
  }

  async getSystemAnalytics() {
    const totalUsers = await this.enrollmentRepo.manager.getRepository('users').count();
    const totalEnrollments = await this.enrollmentRepo.count();
    const totalAttempts = await this.attemptRepo.count({ where: { status: AttemptStatus.COMPLETED } });

    return { totalUsers, totalEnrollments, totalAttempts };
  }

  async getInstructorCourseAnalytics(instructorId: string) {
    const rows = await this.courseRepo
      .createQueryBuilder('c')
      .leftJoin(Enrollment, 'e', 'e.courseId = c.id')
      .select([
        'c.id AS id',
        'c.title AS title',
        'c.subject AS subject',
        'c.color AS color',
        'c.totalLessons AS totalLessons',
        'COUNT(e.id) AS students',
        `SUM(CASE WHEN e.status = '${EnrollmentStatus.COMPLETED}' THEN 1 ELSE 0 END) AS completed`,
        'COALESCE(AVG(e.progressPct), 0) AS avgProgressPct',
      ])
      .where('c.instructorId = :instructorId', { instructorId })
      .groupBy('c.id')
      .orderBy('c.createdAt', 'DESC')
      .getRawMany();

    return rows.map((r: any) => ({
      id: r.id,
      title: r.title,
      subject: r.subject,
      color: r.color,
      totalLessons: Number(r.totalLessons || 0),
      students: Number(r.students || 0),
      completed: Number(r.completed || 0),
      avgProgressPct: Math.round(Number(r.avgProgressPct || 0)),
    }));
  }
}
