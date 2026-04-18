import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import {
  Quiz,
  Question,
  Attempt,
  Answer,
  AttemptStatus,
} from './entities/assessment.entity';
import { GamificationService } from '../gamification/gamification.service';
import { UserRole } from '../users/entities/user.entity';

@Injectable()
export class AssessmentsService {
  constructor(
    @InjectRepository(Quiz) private quizRepo: Repository<Quiz>,
    @InjectRepository(Question) private questionRepo: Repository<Question>,
    @InjectRepository(Attempt) private attemptRepo: Repository<Attempt>,
    @InjectRepository(Answer) private answerRepo: Repository<Answer>,
    private gamificationService: GamificationService,
  ) {}

  async findAllQuizzes(
    courseId?: string,
    opts?: { includeUnpublished?: boolean; createdById?: string },
  ) {
    const where: Record<string, unknown> = {};
    if (courseId) where.courseId = courseId;
    if (!opts?.includeUnpublished) where.isPublished = true;
    if (opts?.createdById) where.createdById = opts.createdById;
    return this.quizRepo.find({ where, order: { createdAt: 'DESC' } });
  }

  async findQuizById(id: string) {
    const quiz = await this.quizRepo.findOne({
      where: { id },
      relations: ['questions'],
    });
    if (!quiz) throw new NotFoundException('Quiz not found');
    return quiz;
  }

  async createQuiz(data: Partial<Quiz>, userId: string) {
    const quiz = this.quizRepo.create({
      ...data,
      createdById: userId,
      isPublished: false,
      publishedAt: null,
    });
    return this.quizRepo.save(quiz);
  }

  async addQuestions(quizId: string, questions: Partial<Question>[]) {
    await this.findQuizById(quizId);
    
    // Fetch currently existing questions in DB
    const existing = await this.questionRepo.find({ where: { quizId } });
    const incomingIds = questions.map(q => q.id).filter(Boolean);
    
    // Find questions that the instructor removed from the UI
    const toDelete = existing.filter(e => !incomingIds.includes(e.id));
    if (toDelete.length > 0) {
      const deleteIds = toDelete.map(d => d.id);
      // Manually clean up answers tied to these questions to prevent FK constraint failures
      await this.answerRepo.delete({ questionId: In(deleteIds) });
      await this.questionRepo.delete(deleteIds);
    }

    // Save will automatically UPDATE existing (if ID matches) and INSERT new (if no ID)
    const entities = questions.map((q) =>
      this.questionRepo.create({ ...q, quizId }),
    );
    return this.questionRepo.save(entities);
  }

  async setPublishState(
    quizId: string,
    user: { id: string; role: UserRole },
    isPublished: boolean,
  ) {
    const quiz = await this.quizRepo.findOne({ where: { id: quizId } });
    if (!quiz) throw new NotFoundException('Quiz not found');

    const canManage =
      user.role === UserRole.ADMIN || quiz.createdById === user.id;
    if (!canManage) {
      throw new ForbiddenException('Not allowed to modify this quiz');
    }

    quiz.isPublished = isPublished;
    quiz.publishedAt = isPublished ? new Date() : null;
    return this.quizRepo.save(quiz);
  }

  // ── Attempt lifecycle ─────────────────────────────────
  async startAttempt(quizId: string, user: { id: string; role: UserRole }) {
    const quiz = await this.findQuizById(quizId);

    const canAttemptUnpublished =
      user.role === UserRole.ADMIN || quiz.createdById === user.id;
    if (!quiz.isPublished && !canAttemptUnpublished) {
      throw new ForbiddenException('Quiz is not published yet');
    }

    // Check max attempts
    const existingAttempts = await this.attemptRepo.count({
      where: { quizId, userId: user.id, status: AttemptStatus.COMPLETED },
    });
    if (existingAttempts >= quiz.maxAttempts) {
      throw new BadRequestException(
        `Maximum ${quiz.maxAttempts} attempts reached`,
      );
    }

    // Abandon any in-progress attempt
    await this.attemptRepo.update(
      { quizId, userId: user.id, status: AttemptStatus.IN_PROGRESS },
      { status: AttemptStatus.ABANDONED },
    );

    const totalPoints = quiz.questions.reduce((s, q) => s + q.points, 0);
    const attempt = this.attemptRepo.create({
      quizId,
      userId: user.id,
      totalPoints,
      status: AttemptStatus.IN_PROGRESS,
    });
    return this.attemptRepo.save(attempt);
  }

  async submitAnswer(
    attemptId: string,
    userId: string,
    questionId: string,
    selectedOption: number,
    timeSpent: number,
  ) {
    const attempt = await this.attemptRepo.findOne({
      where: { id: attemptId, userId, status: AttemptStatus.IN_PROGRESS },
    });
    if (!attempt) throw new ForbiddenException('Invalid attempt');

    const question = await this.questionRepo.findOne({
      where: { id: questionId },
    });
    if (!question) throw new NotFoundException('Question not found');

    const isCorrect = selectedOption === question.correctOptionIndex;

    // Check if already answered
    let answer = await this.answerRepo.findOne({
      where: { attemptId, questionId },
    });

    if (answer) {
      answer.selectedOption = selectedOption;
      answer.isCorrect = isCorrect;
      answer.timeSpentSeconds = timeSpent;
    } else {
      answer = this.answerRepo.create({
        attemptId,
        questionId,
        selectedOption,
        isCorrect,
        timeSpentSeconds: timeSpent,
      });
    }

    await this.answerRepo.save(answer);
    return {
      isCorrect,
      correctOption: question.correctOptionIndex,
      explanation: question.explanation,
    };
  }

  async submitAttempt(attemptId: string, userId: string) {
    const attempt = await this.attemptRepo.findOne({
      where: { id: attemptId, userId },
      relations: ['answers', 'answers.question', 'quiz'],
    });
    if (!attempt) throw new NotFoundException('Attempt not found');

    let totalScore = 0;
    for (const answer of attempt.answers) {
      if (answer.isCorrect) {
        totalScore += answer.question.points;
      }
    }

    attempt.score = totalScore;
    attempt.percentage =
      attempt.totalPoints > 0
        ? Math.round((totalScore / attempt.totalPoints) * 100)
        : 0;
    attempt.status = AttemptStatus.COMPLETED;
    attempt.timeUsedSeconds = attempt.answers.reduce(
      (s, a) => s + a.timeSpentSeconds,
      0,
    );
    attempt.completedAt = new Date();

    await this.attemptRepo.save(attempt);

    // Award XP based on percentage score (max 50 XP)
    let xpGain = 0;
    if (attempt.percentage > 0) {
      xpGain = Math.floor(attempt.percentage / 2);
      if (xpGain > 0) {
        await this.gamificationService.awardXP(
          userId,
          xpGain,
          'quiz_completed',
          attemptId,
        );
      }
    }

    return {
      score: attempt.score,
      totalPoints: attempt.totalPoints,
      percentage: attempt.percentage,
      timeUsed: attempt.timeUsedSeconds,
      xpEarned: xpGain,
      answers: attempt.answers.map((a) => ({
        questionId: a.questionId,
        selectedOption: a.selectedOption,
        isCorrect: a.isCorrect,
        correctOption: a.question.correctOptionIndex,
        explanation: a.question.explanation,
      })),
    };
  }

  async getAttempt(attemptId: string) {
    const attempt = await this.attemptRepo.findOne({
      where: { id: attemptId },
      relations: ['answers', 'answers.question', 'quiz', 'user'],
    });
    if (!attempt) throw new NotFoundException('Attempt not found');
    return attempt;
  }

  async getUserAttempts(userId: string) {
    return this.attemptRepo.find({
      where: { userId },
      relations: ['quiz'],
      order: { startedAt: 'DESC' },
      take: 50,
    });
  }
}
