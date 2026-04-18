import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProctoringSession, Violation, ProctoringStatus, ViolationType } from './entities/proctoring.entity';

@Injectable()
export class ProctoringService {
  constructor(
    @InjectRepository(ProctoringSession) private sessionRepo: Repository<ProctoringSession>,
    @InjectRepository(Violation) private violationRepo: Repository<Violation>,
  ) {}

  async startSession(attemptId: string, userId: string) {
    const session = this.sessionRepo.create({ attemptId, userId });
    return this.sessionRepo.save(session);
  }

  async logViolation(data: {
    sessionId: string;
    type: ViolationType;
    confidence: number;
    screenshotUrl?: string;
  }) {
    const violation = this.violationRepo.create({
      proctoringSessionId: data.sessionId,
      type: data.type,
      confidence: data.confidence,
      screenshotUrl: data.screenshotUrl,
    });
    await this.violationRepo.save(violation);

    // Recalculate cheating confidence
    await this.updateCheatingConfidence(data.sessionId);
    return violation;
  }

  async updateCheatingConfidence(sessionId: string) {
    const violations = await this.violationRepo.find({
      where: { proctoringSessionId: sessionId },
    });

    // Calculate weighted confidence score
    const weights: Record<string, number> = {
      [ViolationType.FACE_NOT_DETECTED]: 0.3,
      [ViolationType.MULTIPLE_FACES]: 0.9,
      [ViolationType.GAZE_AWAY]: 0.2,
      [ViolationType.AUDIO_DETECTED]: 0.4,
      [ViolationType.TAB_SWITCH]: 0.7,
    };

    let totalScore = 0;
    violations.forEach((v) => {
      totalScore += (weights[v.type] || 0.3) * v.confidence;
    });
    const cheatingConfidence = Math.min(1, totalScore / Math.max(violations.length, 1));

    const status = cheatingConfidence > 0.6 ? ProctoringStatus.FLAGGED : ProctoringStatus.CLEAN;
    await this.sessionRepo.update(sessionId, { cheatingConfidence, status });

    return { cheatingConfidence, status, violationCount: violations.length };
  }

  async endSession(sessionId: string) {
    return this.sessionRepo.update(sessionId, { endedAt: new Date() });
  }

  async getFlaggedSessions() {
    return this.sessionRepo.find({
      where: { status: ProctoringStatus.FLAGGED },
      relations: ['user', 'violations'],
      order: { startedAt: 'DESC' },
    });
  }

  async getSessionDetail(sessionId: string) {
    const session = await this.sessionRepo.findOne({
      where: { id: sessionId },
      relations: ['user', 'violations', 'attempt'],
    });
    if (!session) throw new NotFoundException();
    return session;
  }

  async markReviewed(sessionId: string) {
    return this.sessionRepo.update(sessionId, { status: ProctoringStatus.REVIEWED });
  }
}
