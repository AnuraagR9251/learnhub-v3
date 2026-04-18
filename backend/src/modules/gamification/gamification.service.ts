import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { XpTransaction, Badge, UserBadge, Streak } from './entities/gamification.entity';

const LEVELS = [
  { level: 1, title: 'Newcomer',     min: 0,    max: 500 },
  { level: 2, title: 'Learner',      min: 500,  max: 1500 },
  { level: 3, title: 'Explorer',     min: 1500, max: 3000 },
  { level: 4, title: 'Practitioner', min: 3000, max: 5500 },
  { level: 5, title: 'Developer',    min: 5500, max: 9000 },
  { level: 6, title: 'Engineer',     min: 9000, max: 15000 },
  { level: 7, title: 'Master',       min: 15000, max: 25000 },
];

@Injectable()
export class GamificationService {
  constructor(
    @InjectRepository(XpTransaction) private xpRepo: Repository<XpTransaction>,
    @InjectRepository(Badge) private badgeRepo: Repository<Badge>,
    @InjectRepository(UserBadge) private userBadgeRepo: Repository<UserBadge>,
    @InjectRepository(Streak) private streakRepo: Repository<Streak>,
  ) {}

  // ── XP ─────────────────────────────────────────────────
  async awardXP(userId: string, amount: number, source: string, sourceId?: string) {
    const tx = this.xpRepo.create({ userId, amount, source, sourceId });
    await this.xpRepo.save(tx);
    return tx;
  }

  async getTotalXP(userId: string): Promise<number> {
    const result = await this.xpRepo
      .createQueryBuilder('xp')
      .select('COALESCE(SUM(xp.amount), 0)', 'total')
      .where('xp.userId = :userId', { userId })
      .getRawOne();
    return parseInt(result.total, 10);
  }

  async getXPWithLevel(userId: string) {
    const xp = await this.getTotalXP(userId);
    const level = this.getLevelInfo(xp);
    return { xp, ...level };
  }

  getLevelInfo(xp: number) {
    const level = [...LEVELS].reverse().find((l) => xp >= l.min) || LEVELS[0];
    const pct = Math.min(100, Math.round(((xp - level.min) / (level.max - level.min)) * 100));
    const toNext = Math.max(0, level.max - xp);
    return { level: level.level, title: level.title, min: level.min, max: level.max, pct, toNext };
  }

  // ── Badges ─────────────────────────────────────────────
  async getUserBadges(userId: string) {
    const allBadges = await this.badgeRepo.find();
    const earned = await this.userBadgeRepo.find({
      where: { userId },
      relations: ['badge'],
    });
    const earnedIds = new Set(earned.map((ub) => ub.badgeId));
    return allBadges.map((b) => ({
      ...b,
      earned: earnedIds.has(b.id),
      earnedAt: earned.find((ub) => ub.badgeId === b.id)?.earnedAt,
    }));
  }

  async awardBadge(userId: string, badgeId: string) {
    const exists = await this.userBadgeRepo.findOne({ where: { userId, badgeId } });
    if (exists) return exists;
    const ub = this.userBadgeRepo.create({ userId, badgeId });
    return this.userBadgeRepo.save(ub);
  }

  // ── Streaks ────────────────────────────────────────────
  async getStreak(userId: string) {
    let streak = await this.streakRepo.findOne({ where: { userId } });
    if (!streak) {
      streak = this.streakRepo.create({ userId, currentStreak: 0, longestStreak: 0 });
      await this.streakRepo.save(streak);
    }
    return streak;
  }

  async checkIn(userId: string) {
    const today = new Date().toISOString().slice(0, 10);
    let streak = await this.streakRepo.findOne({ where: { userId } });

    if (!streak) {
      streak = this.streakRepo.create({
        userId,
        currentStreak: 1,
        longestStreak: 1,
        lastActivityDate: today,
      });
    } else if (streak.lastActivityDate === today) {
      // Already checked in today
      return streak;
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().slice(0, 10);

      if (streak.lastActivityDate === yesterdayStr) {
        streak.currentStreak += 1;
      } else {
        streak.currentStreak = 1; // Reset
      }
      streak.longestStreak = Math.max(streak.longestStreak, streak.currentStreak);
      streak.lastActivityDate = today;
    }

    await this.streakRepo.save(streak);

    // Award streak XP: bonus for milestones
    if ([3, 5, 7, 14, 30].includes(streak.currentStreak)) {
      await this.awardXP(userId, streak.currentStreak * 5, 'streak');
    }

    return streak;
  }

  // ── Leaderboard ────────────────────────────────────────
  async getLeaderboard(limit = 20) {
    const results = await this.xpRepo
      .createQueryBuilder('xp')
      .select('xp.userId', 'userId')
      .addSelect('SUM(xp.amount)', 'totalXp')
      .groupBy('xp.userId')
      .orderBy('totalXp', 'DESC')
      .limit(limit)
      .getRawMany();

    // Enrich with user data
    const enriched: { userId: string; totalXp: number; streak: number; level: ReturnType<typeof this.getLevelInfo> }[] = [];
    for (const r of results) {
      const streak = await this.streakRepo.findOne({ where: { userId: r.userId } });
      enriched.push({
        userId: r.userId,
        totalXp: parseInt(r.totalXp, 10),
        streak: streak?.currentStreak || 0,
        level: this.getLevelInfo(parseInt(r.totalXp, 10)),
      });
    }
    return enriched;
  }
}
