import { Module } from '@nestjs/common';
import { ClassEnrollmentsService } from './class-enrollments.service';
import { ClassEnrollmentsController } from './class-enrollments.controller';
import { DrizzleModule } from '@/drizzle/drizzle.module';
import { AuthModule } from '@/auth/auth.module';

@Module({
  imports: [DrizzleModule, AuthModule],
  controllers: [ClassEnrollmentsController],
  providers: [ClassEnrollmentsService],
})
export class ClassEnrollmentsModule {}
