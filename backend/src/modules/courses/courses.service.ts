import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Course, CourseModule as CourseModuleEntity, Lesson,
  Enrollment, EnrollmentStatus, LessonProgress, CourseStatus,
} from './entities/course.entity';
import { GamificationService } from '../gamification/gamification.service';
import { CertificationsService } from '../certifications/certifications.service';
import { UserRole } from '../users/entities/user.entity';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course) private courseRepo: Repository<Course>,
    @InjectRepository(CourseModuleEntity) private moduleRepo: Repository<CourseModuleEntity>,
    @InjectRepository(Lesson) private lessonRepo: Repository<Lesson>,
    @InjectRepository(Enrollment) private enrollmentRepo: Repository<Enrollment>,
    @InjectRepository(LessonProgress) private progressRepo: Repository<LessonProgress>,
    private gamificationService: GamificationService,
    private certificationsService: CertificationsService,
  ) {}

  private assertCanManageCourse(course: Course, user: { id: string; role: UserRole }) {
    if (user.role === UserRole.ADMIN) return;
    if (course.instructorId !== user.id) throw new ForbiddenException();
  }

  private async recalcTotalLessons(courseId: string) {
    const totalLessons = await this.lessonRepo
      .createQueryBuilder('l')
      .innerJoin('l.module', 'm')
      .where('m.courseId = :courseId', { courseId })
      .getCount();
    await this.courseRepo.update(courseId, { totalLessons });
  }

  // ── Courses ───────────────────────────────────────────
  async findAll(status?: CourseStatus) {
    const where: any = {};
    if (status) where.status = status;
    else where.status = CourseStatus.PUBLISHED;
    return this.courseRepo.find({
      where,
      relations: ['instructor'],
      order: { createdAt: 'DESC' },
    });
  }

  async findById(id: string) {
    const course = await this.courseRepo.findOne({
      where: { id },
      relations: ['instructor', 'modules', 'modules.lessons'],
    });
    if (!course) throw new NotFoundException('Course not found');

    // Sort modules and lessons by orderIndex
    course.modules?.sort((a, b) => a.orderIndex - b.orderIndex);
    course.modules?.forEach((m) => m.lessons?.sort((a, b) => a.orderIndex - b.orderIndex));
    return course;
  }

  async create(data: Partial<Course>, instructorId: string) {
    const course = this.courseRepo.create({ ...data, instructorId });
    return this.courseRepo.save(course);
  }

  async update(id: string, data: Partial<Course>, userId: string) {
    const course = await this.findById(id);
    if (course.instructorId !== userId) throw new ForbiddenException();
    Object.assign(course, data);
    return this.courseRepo.save(course);
  }

  async deleteCourse(courseId: string, user: { id: string; role: UserRole }) {
    const course = await this.courseRepo.findOne({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');
    this.assertCanManageCourse(course, user);
    await this.courseRepo.delete(courseId);
    return { ok: true };
  }

  async getInstructorCourses(instructorId: string) {
    return this.courseRepo.find({
      where: { instructorId },
      order: { createdAt: 'DESC' },
    });
  }

  // ── Modules & Lessons ─────────────────────────────────
  async addModule(courseId: string, title: string, userId: string) {
    const course = await this.findById(courseId);
    if (course.instructorId !== userId) throw new ForbiddenException();
    const maxOrder = course.modules?.length || 0;
    const module = this.moduleRepo.create({ courseId, title, orderIndex: maxOrder });
    return this.moduleRepo.save(module);
  }

  async deleteModule(moduleId: string, user: { id: string; role: UserRole }) {
    const module = await this.moduleRepo.findOne({
      where: { id: moduleId },
      relations: ['course', 'lessons'],
    });
    if (!module) throw new NotFoundException('Module not found');
    this.assertCanManageCourse(module.course, user);
    const courseId = module.courseId;
    await this.moduleRepo.delete(moduleId);
    await this.recalcTotalLessons(courseId);
    return { ok: true };
  }

  async addLesson(moduleId: string, data: Partial<Lesson>) {
    const module = await this.moduleRepo.findOne({ where: { id: moduleId }, relations: ['lessons'] });
    if (!module) throw new NotFoundException('Module not found');
    const maxOrder = module.lessons?.length || 0;
    const lesson = this.lessonRepo.create({ ...data, moduleId, orderIndex: maxOrder });
    const saved = await this.lessonRepo.save(lesson);

    // Update total lessons count on course
    await this.courseRepo
      .createQueryBuilder()
      .update(Course)
      .set({ totalLessons: () => '"totalLessons" + 1' })
      .where('id = :id', { id: module.courseId })
      .execute();

    return saved;
  }

  async updateLesson(lessonId: string, data: Partial<Lesson>, userId: string) {
    const lesson = await this.lessonRepo.findOne({
      where: { id: lessonId },
      relations: ['module', 'module.course'],
    });
    if (!lesson) throw new NotFoundException('Lesson not found');
    if (lesson.module.course.instructorId !== userId) throw new ForbiddenException();
    Object.assign(lesson, data);
    return this.lessonRepo.save(lesson);
  }

  async deleteLesson(lessonId: string, user: { id: string; role: UserRole }) {
    const lesson = await this.lessonRepo.findOne({
      where: { id: lessonId },
      relations: ['module', 'module.course'],
    });
    if (!lesson) throw new NotFoundException('Lesson not found');
    this.assertCanManageCourse(lesson.module.course, user);
    const courseId = lesson.module.courseId;
    await this.lessonRepo.delete(lessonId);
    await this.recalcTotalLessons(courseId);
    return { ok: true };
  }

  // ── Enrollment ────────────────────────────────────────
  async enroll(courseId: string, userId: string) {
    const exists = await this.enrollmentRepo.findOne({ where: { courseId, userId } });
    if (exists) return exists;
    const enrollment = this.enrollmentRepo.create({ courseId, userId });
    return this.enrollmentRepo.save(enrollment);
  }

  async getEnrollments(userId: string) {
    return this.enrollmentRepo.find({
      where: { userId },
      relations: ['course', 'course.instructor'],
      order: { enrolledAt: 'DESC' },
    });
  }

  async getCourseStudents(courseId: string) {
    return this.enrollmentRepo.find({
      where: { courseId },
      relations: ['user'],
      order: { enrolledAt: 'DESC' },
    });
  }

  // ── Progress tracking ─────────────────────────────────
  async completeLesson(lessonId: string, userId: string) {
    const lesson = await this.lessonRepo.findOne({
      where: { id: lessonId },
      relations: ['module'],
    });
    if (!lesson) throw new NotFoundException('Lesson not found');

    const enrollment = await this.enrollmentRepo.findOne({
      where: { userId, courseId: lesson.module.courseId },
    });
    if (!enrollment) throw new ForbiddenException('Not enrolled');

    let progress = await this.progressRepo.findOne({
      where: { enrollmentId: enrollment.id, lessonId },
    });

    let isFirstTimeCompleting = false;

    if (!progress) {
      progress = this.progressRepo.create({
        enrollmentId: enrollment.id,
        lessonId,
        completed: true,
        completedAt: new Date(),
      });
      isFirstTimeCompleting = true;
    } else {
      if (!progress.completed) isFirstTimeCompleting = true;
      progress.completed = true;
      progress.completedAt = new Date();
    }
    await this.progressRepo.save(progress);

    if (isFirstTimeCompleting) {
      await this.gamificationService.awardXP(userId, 10, 'lesson_completed', lessonId);
    }

    // Recalculate progress percentage
    await this.recalculateProgress(enrollment.id, lesson.module.courseId);
    return progress;
  }

  private async recalculateProgress(enrollmentId: string, courseId: string) {
    const totalLessons = await this.lessonRepo
      .createQueryBuilder('l')
      .innerJoin('l.module', 'm')
      .where('m.courseId = :courseId', { courseId })
      .getCount();

    const completedLessons = await this.progressRepo.count({
      where: { enrollmentId, completed: true },
    });

    const enrollment = await this.enrollmentRepo.findOne({ where: { id: enrollmentId } });
    if (!enrollment) return;

    const pct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
    const wasAlreadyCompleted = enrollment.progressPct >= 100;
    
    await this.enrollmentRepo.update(enrollmentId, {
      progressPct: pct,
      status: pct >= 100 ? EnrollmentStatus.COMPLETED : EnrollmentStatus.ACTIVE,
      completedAt: pct >= 100 ? new Date() : (null as any),
    });

    if (pct >= 100 && !wasAlreadyCompleted) {
      await this.gamificationService.awardXP(enrollment.userId, 100, 'course_completed', courseId);
      await this.certificationsService.generate(enrollment.userId, courseId);
    }
  }
}
