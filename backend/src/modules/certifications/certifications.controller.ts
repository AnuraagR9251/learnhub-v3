import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CertificationsService } from './certifications.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/roles.decorator';

@ApiTags('Certifications')
@Controller()
export class CertificationsController {
  constructor(private svc: CertificationsService) {}

  @Post('certificates/generate')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate certificate for course' })
  generate(
    @CurrentUser('id') userId: string,
    @Body('courseId') courseId: string,
  ) {
    return this.svc.generate(userId, courseId);
  }

  @Get('certificates')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List user certificates' })
  list(@CurrentUser('id') userId: string) {
    return this.svc.getUserCertificates(userId);
  }

  @Public()
  @Get('verify-certificate/:id')
  @ApiOperation({ summary: 'Verify certificate (public)' })
  verify(@Param('id') certNumber: string) {
    return this.svc.verify(certNumber);
  }
}
