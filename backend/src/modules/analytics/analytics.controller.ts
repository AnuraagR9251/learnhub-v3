import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('Analytics')
@ApiBearerAuth()
@Controller('analytics')
export class AnalyticsController {
  constructor(private svc: AnalyticsService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Student dashboard metrics' })
  getDashboard(@CurrentUser('id') userId: string) {
    return this.svc.getDashboardMetrics(userId);
  }

  @Get('heatmap')
  @ApiOperation({ summary: 'Study activity heatmap' })
  getHeatmap(@CurrentUser('id') userId: string, @Query('weeks') weeks?: number) {
    return this.svc.getHeatmap(userId, weeks);
  }

  @Get('performance')
  @ApiOperation({ summary: 'Performance trends' })
  getPerformance(@CurrentUser('id') userId: string) {
    return this.svc.getPerformanceTrends(userId);
  }

  @Post('study-session')
  @ApiOperation({ summary: 'Log study session' })
  logSession(
    @CurrentUser('id') userId: string,
    @Body() body: { durationMinutes: number; courseId?: string },
  ) {
    return this.svc.logStudySession(userId, body.durationMinutes, body.courseId);
  }

  @Get('system')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'System-wide analytics (Admin)' })
  getSystemAnalytics() {
    return this.svc.getSystemAnalytics();
  }

  @Get('instructor/courses')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Instructor course analytics' })
  getInstructorCourses(@CurrentUser('id') instructorId: string) {
    return this.svc.getInstructorCourseAnalytics(instructorId);
  }
}
