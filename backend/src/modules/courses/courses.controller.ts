import {
  Controller, Get, Post, Patch, Param, Body, Query, UseGuards, Delete,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('Courses')
@ApiBearerAuth()
@Controller('courses')
export class CoursesController {
  constructor(private coursesService: CoursesService) {}

  @Get()
  @ApiOperation({ summary: 'List published courses' })
  findAll(@Query('status') status?: string) {
    return this.coursesService.findAll(status as any);
  }

  @Get('enrolled')
  @ApiOperation({ summary: 'Get student enrollments' })
  getEnrollments(@CurrentUser('id') userId: string) {
    return this.coursesService.getEnrollments(userId);
  }

  @Get('instructor')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get instructor courses' })
  getInstructorCourses(@CurrentUser('id') userId: string) {
    return this.coursesService.getInstructorCourses(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get course detail' })
  findOne(@Param('id') id: string) {
    return this.coursesService.findById(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create course (Instructor)' })
  create(@Body() data: any, @CurrentUser('id') userId: string) {
    return this.coursesService.create(data, userId);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update course (Instructor)' })
  update(@Param('id') id: string, @Body() data: any, @CurrentUser('id') userId: string) {
    return this.coursesService.update(id, data, userId);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete course (Instructor/Admin)' })
  remove(@Param('id') courseId: string, @CurrentUser() user: any) {
    return this.coursesService.deleteCourse(courseId, user);
  }

  @Post(':id/enroll')
  @ApiOperation({ summary: 'Enroll in course' })
  enroll(@Param('id') courseId: string, @CurrentUser('id') userId: string) {
    return this.coursesService.enroll(courseId, userId);
  }

  @Get(':id/students')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'List enrolled students' })
  students(@Param('id') courseId: string) {
    return this.coursesService.getCourseStudents(courseId);
  }

  @Post(':id/modules')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Add module to course' })
  addModule(@Param('id') courseId: string, @Body('title') title: string, @CurrentUser('id') userId: string) {
    return this.coursesService.addModule(courseId, title, userId);
  }
}

@ApiTags('Courses')
@ApiBearerAuth()
@Controller('modules')
export class ModulesController {
  constructor(private coursesService: CoursesService) {}

  @Post(':id/lessons')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Add lesson to module' })
  addLesson(@Param('id') moduleId: string, @Body() data: any) {
    return this.coursesService.addLesson(moduleId, data);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete module (Instructor/Admin)' })
  remove(@Param('id') moduleId: string, @CurrentUser() user: any) {
    return this.coursesService.deleteModule(moduleId, user);
  }
}

@ApiTags('Courses')
@ApiBearerAuth()
@Controller('lessons')
export class LessonsController {
  constructor(private coursesService: CoursesService) {}

  @Post(':id/complete')
  @ApiOperation({ summary: 'Mark lesson complete' })
  complete(@Param('id') lessonId: string, @CurrentUser('id') userId: string) {
    return this.coursesService.completeLesson(lessonId, userId);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update lesson (Instructor)' })
  updateLesson(
    @Param('id') lessonId: string,
    @Body() data: any,
    @CurrentUser('id') userId: string,
  ) {
    return this.coursesService.updateLesson(lessonId, data, userId);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete lesson (Instructor/Admin)' })
  removeLesson(@Param('id') lessonId: string, @CurrentUser() user: any) {
    return this.coursesService.deleteLesson(lessonId, user);
  }
}
