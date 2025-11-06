import { Module } from '@nestjs/common';
import { UserGymsService } from './user-gyms.service';
import { UserGymsController } from './user-gyms.controller';
import { DrizzleModule } from '@/drizzle/drizzle.module';
import { AuthModule } from '@/auth/auth.module';

@Module({
  imports: [DrizzleModule, AuthModule],
  controllers: [UserGymsController],
  providers: [UserGymsService],
})
export class UserGymsModule {}
