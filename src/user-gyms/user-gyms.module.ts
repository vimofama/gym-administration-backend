import { Module } from '@nestjs/common';
import { UserGymsService } from './user-gyms.service';
import { UserGymsController } from './user-gyms.controller';

@Module({
  controllers: [UserGymsController],
  providers: [UserGymsService],
})
export class UserGymsModule {}
