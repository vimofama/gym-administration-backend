import { Module } from '@nestjs/common';
import { ClassEnrollmentsService } from './class-enrollments.service';
import { ClassEnrollmentsController } from './class-enrollments.controller';

@Module({
  controllers: [ClassEnrollmentsController],
  providers: [ClassEnrollmentsService],
})
export class ClassEnrollmentsModule {}
