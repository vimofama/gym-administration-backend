import { Module } from '@nestjs/common';
import { ClassesService } from './classes.service';
import { ClassesController } from './classes.controller';
import { DrizzleModule } from '@/drizzle/drizzle.module';
import { AuthModule } from '@/auth/auth.module';

@Module({
  imports: [DrizzleModule, AuthModule],
  controllers: [ClassesController],
  providers: [ClassesService],
})
export class ClassesModule {}
