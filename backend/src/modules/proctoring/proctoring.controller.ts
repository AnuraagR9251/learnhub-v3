import { Controller, Get, Post, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ProctoringService } from './proctoring.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('Proctoring')
@ApiBearerAuth()
@Controller('proctoring')
export class ProctoringController {
  constructor(private svc: ProctoringService) {}

  @Post('start')
  @ApiOperation({ summary: 'Start proctoring session' })
  start(@Body('attemptId') attemptId: string, @CurrentUser('id') userId: string) {
    return this.svc.startSession(attemptId, userId);
  }

  @Post('signal')
  @ApiOperation({ summary: 'Submit proctoring signal' })
  signal(@Body() body: any) {
    return this.svc.logViolation(body);
  }

  @Post('end')
  @ApiOperation({ summary: 'End proctoring session' })
  end(@Body('sessionId') sessionId: string) {
    return this.svc.endSession(sessionId);
  }

  @Get('sessions')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'List flagged sessions (Admin)' })
  flagged() {
    return this.svc.getFlaggedSessions();
  }

  @Get('sessions/:id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Session detail (Admin)' })
  detail(@Param('id') id: string) {
    return this.svc.getSessionDetail(id);
  }

  @Patch('sessions/:id/review')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Mark session reviewed (Admin)' })
  review(@Param('id') id: string) {
    return this.svc.markReviewed(id);
  }
}
