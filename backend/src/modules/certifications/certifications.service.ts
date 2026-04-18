import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Certificate } from './entities/certificate.entity';
import { User } from '../users/entities/user.entity';
import { Course } from '../courses/entities/course.entity';

@Injectable()
export class CertificationsService {
  constructor(
    @InjectRepository(Certificate) private certRepo: Repository<Certificate>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Course) private courseRepo: Repository<Course>,
    private config: ConfigService,
  ) {}

  async generate(userId: string, courseId: string) {
    // Check if already generated
    const existing = await this.certRepo.findOne({ where: { userId, courseId } });
    if (existing) return existing;

    const user = await this.userRepo.findOne({ where: { id: userId } });
    const course = await this.courseRepo.findOne({ where: { id: courseId } });
    if (!user || !course) throw new NotFoundException();

    const certNumber = `LH-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const appUrl = this.config.get('APP_URL', 'http://localhost:3000');

    const cert = this.certRepo.create({
      userId,
      courseId,
      certificateNumber: certNumber,
      qrCodeUrl: `${appUrl}/verify-certificate/${certNumber}`,
      pdfUrl: `/certificates/${certNumber}.pdf`,
    });

    return this.certRepo.save(cert);
  }

  async getUserCertificates(userId: string) {
    return this.certRepo.find({
      where: { userId },
      relations: ['course'],
      order: { issuedAt: 'DESC' },
    });
  }

  async verify(certNumber: string) {
    const cert = await this.certRepo.findOne({
      where: { certificateNumber: certNumber },
      relations: ['user', 'course'],
    });
    if (!cert) return { valid: false, message: 'Certificate not found' };

    return {
      valid: true,
      certificate: {
        number: cert.certificateNumber,
        studentName: cert.user.fullName,
        courseName: cert.course.title,
        issuedAt: cert.issuedAt,
        expiresAt: cert.expiresAt,
      },
    };
  }
}
