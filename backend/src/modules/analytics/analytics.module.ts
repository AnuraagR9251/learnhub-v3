import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';
import { StudySession, PerformanceSnapshot } from './entities/analytics.entity';
import { Attempt } from '../assessments/entities/assessment.entity';
import { Course, Enrollment } from '../courses/entities/course.entity';

@Module({
  imports: [TypeOrmModule.forFeature([StudySession, PerformanceSnapshot, Attempt, Enrollment, Course])],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
