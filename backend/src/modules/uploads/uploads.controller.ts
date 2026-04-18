import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../users/entities/user.entity';

function safeExt(originalName: string) {
  const ext = extname(originalName || '').toLowerCase();
  return ext === '.mp4' ? ext : '';
}

@ApiTags('Uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  @Post('video')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Upload MP4 video (Instructor)' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: 'uploads/videos',
        filename: (req, file, cb) => {
          const ext = safeExt(file.originalname);
          const name = `video_${Date.now()}_${Math.random().toString(36).slice(2, 10)}${ext || '.mp4'}`;
          cb(null, name);
        },
      }),
      fileFilter: (req, file, cb) => {
        const isMp4 = file.mimetype === 'video/mp4' || safeExt(file.originalname) === '.mp4';
        cb(isMp4 ? null : new BadRequestException('Only MP4 files are allowed'), isMp4);
      },
      limits: { fileSize: 200 * 1024 * 1024 }, // 200MB
    }),
  )
  uploadVideo(@UploadedFile() file?: any) {
    if (!file) throw new BadRequestException('No file uploaded');
    return {
      url: `/uploads/videos/${file.filename}`,
      filename: file.filename,
      size: file.size,
      mimetype: file.mimetype,
    };
  }
}

