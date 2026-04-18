import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { GamificationService } from './gamification.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Gamification')
@ApiBearerAuth()
@Controller('gamification')
export class GamificationController {
  constructor(private svc: GamificationService) {}

  @Get('xp')
  @ApiOperation({ summary: 'Get current XP and level' })
  getXP(@CurrentUser('id') userId: string) {
    return this.svc.getXPWithLevel(userId);
  }

  @Get('badges')
  @ApiOperation({ summary: 'Get user badges' })
  getBadges(@CurrentUser('id') userId: string) {
    return this.svc.getUserBadges(userId);
  }

  @Get('streak')
  @ApiOperation({ summary: 'Get streak info' })
  getStreak(@CurrentUser('id') userId: string) {
    return this.svc.getStreak(userId);
  }

  @Post('check-in')
  @ApiOperation({ summary: 'Daily check-in to maintain streak' })
  checkIn(@CurrentUser('id') userId: string) {
    return this.svc.checkIn(userId);
  }

  @Get('leaderboard')
  @ApiOperation({ summary: 'Get leaderboard' })
  getLeaderboard() {
    return this.svc.getLeaderboard();
  }
}
