import { Module } from '@nestjs/common';
import { GymsService } from './gyms.service';
import { GymsController } from './gyms.controller';
import { DrizzleModule } from '@/drizzle/drizzle.module';
import { AuthModule } from '@/auth/auth.module';

@Module({
  imports: [DrizzleModule, AuthModule],
  controllers: [GymsController],
  providers: [GymsService],
})
export class GymsModule {}
