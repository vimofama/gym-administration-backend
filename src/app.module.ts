import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { UsersModule } from './users/users.module';
import { GymsModule } from './gyms/gyms.module';
import { ClassesModule } from './classes/classes.module';
import { AuthModule } from './auth/auth.module';
import { DrizzleModule } from './drizzle/drizzle.module';
import { UserGymsModule } from './user-gyms/user-gyms.module';
import { ClassEnrollmentsModule } from './class-enrollments/class-enrollments.module';
import { SeedModule } from './seed/seed.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    DrizzleModule,
    UsersModule,
    GymsModule,
    ClassesModule,
    AuthModule,
    UserGymsModule,
    ClassEnrollmentsModule,
    SeedModule,
    HealthModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
