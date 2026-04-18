import { Controller, Get, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AssessmentsService } from './assessments.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('Assessments')
@ApiBearerAuth()
@Controller('quizzes')
export class QuizzesController {
  constructor(private svc: AssessmentsService) {}

  @Get()
  @ApiOperation({ summary: 'List quizzes' })
  findAll(
    @Query('courseId') courseId: string | undefined,
    @Query('includeUnpublished') includeUnpublished: string | undefined,
    @CurrentUser() user: any,
  ) {
    const wantsUnpublished = includeUnpublished === 'true';
    const canSeeUnpublished = user?.role === UserRole.INSTRUCTOR || user?.role === UserRole.ADMIN;
    return this.svc.findAllQuizzes(courseId, {
      includeUnpublished: wantsUnpublished && canSeeUnpublished,
    });
  }

  @Get('mine')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'List my quizzes (Instructor)' })
  mine(@Query('courseId') courseId: string | undefined, @CurrentUser() user: any) {
    return this.svc.findAllQuizzes(courseId, {
      includeUnpublished: true,
      createdById: user.id,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get quiz with questions' })
  findOne(@Param('id') id: string) {
    return this.svc.findQuizById(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create quiz (Instructor)' })
  create(@Body() data: any, @CurrentUser('id') userId: string) {
    return this.svc.createQuiz(data, userId);
  }

  @Post(':id/questions')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Add questions to quiz' })
  addQuestions(@Param('id') quizId: string, @Body() questions: any[]) {
    return this.svc.addQuestions(quizId, questions);
  }

  @Post(':id/publish')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Publish quiz (Instructor)' })
  publish(@Param('id') quizId: string, @CurrentUser() user: any) {
    return this.svc.setPublishState(quizId, user, true);
  }

  @Post(':id/unpublish')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Unpublish quiz (Instructor)' })
  unpublish(@Param('id') quizId: string, @CurrentUser() user: any) {
    return this.svc.setPublishState(quizId, user, false);
  }

  @Post(':id/start')
  @ApiOperation({ summary: 'Start quiz attempt' })
  startAttempt(@Param('id') quizId: string, @CurrentUser() user: any) {
    return this.svc.startAttempt(quizId, user);
  }
}

@ApiTags('Assessments')
@ApiBearerAuth()
@Controller('attempts')
export class AttemptsController {
  constructor(private svc: AssessmentsService) {}

  @Get('history')
  @ApiOperation({ summary: 'Get my recent attempts' })
  history(@CurrentUser('id') userId: string) {
    return this.svc.getUserAttempts(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get attempt result' })
  getAttempt(@Param('id') id: string) {
    return this.svc.getAttempt(id);
  }

  @Post(':id/answer')
  @ApiOperation({ summary: 'Submit answer for question' })
  submitAnswer(
    @Param('id') attemptId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { questionId: string; selectedOption: number; timeSpent: number },
  ) {
    return this.svc.submitAnswer(attemptId, userId, body.questionId, body.selectedOption, body.timeSpent);
  }

  @Post(':id/submit')
  @ApiOperation({ summary: 'Finish attempt and get results' })
  submitAttempt(@Param('id') attemptId: string, @CurrentUser('id') userId: string) {
    return this.svc.submitAttempt(attemptId, userId);
  }
}
