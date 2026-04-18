import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoursesService } from './courses.service';
import { CoursesController, ModulesController, LessonsController } from './courses.controller';
import { Course, CourseModule as CourseModuleEntity, Lesson, Enrollment, LessonProgress } from './entities/course.entity';
import { GamificationModule } from '../gamification/gamification.module';
import { CertificationsModule } from '../certifications/certifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Course, CourseModuleEntity, Lesson, Enrollment, LessonProgress]),
    GamificationModule,
    CertificationsModule,
  ],
  controllers: [CoursesController, ModulesController, LessonsController],
  providers: [CoursesService],
  exports: [CoursesService],
})
export class CoursesModule {}
