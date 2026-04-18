import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GamificationService } from './gamification.service';
import { GamificationController } from './gamification.controller';
import { XpTransaction, Badge, UserBadge, Streak } from './entities/gamification.entity';

@Module({
  imports: [TypeOrmModule.forFeature([XpTransaction, Badge, UserBadge, Streak])],
  controllers: [GamificationController],
  providers: [GamificationService],
  exports: [GamificationService],
})
export class GamificationModule {}
