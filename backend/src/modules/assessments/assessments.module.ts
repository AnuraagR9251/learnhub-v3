import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AssessmentsService } from './assessments.service';
import { QuizzesController, AttemptsController } from './assessments.controller';
import { Quiz, Question, Attempt, Answer } from './entities/assessment.entity';
import { GamificationModule } from '../gamification/gamification.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Quiz, Question, Attempt, Answer]),
    GamificationModule,
  ],
  controllers: [QuizzesController, AttemptsController],
  providers: [AssessmentsService],
  exports: [AssessmentsService],
})
export class AssessmentsModule {}
