import { Module } from '@nestjs/common';
import { UserGymsService } from './user-gyms.service';
import { UserGymsController } from './user-gyms.controller';
import { DrizzleModule } from '@/drizzle/drizzle.module';

@Module({
  imports: [DrizzleModule],
  controllers: [UserGymsController],
  providers: [UserGymsService],
})
export class UserGymsModule {}
