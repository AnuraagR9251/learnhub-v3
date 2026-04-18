import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProctoringService } from './proctoring.service';
import { ProctoringController } from './proctoring.controller';
import { ProctoringSession, Violation } from './entities/proctoring.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ProctoringSession, Violation])],
  controllers: [ProctoringController],
  providers: [ProctoringService],
  exports: [ProctoringService],
})
export class ProctoringModule {}
