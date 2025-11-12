import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller';
import { DrizzleModule } from '@/drizzle/drizzle.module';
import { DrizzleHealthIndicator } from './drizzle-health.indicator';

@Module({
  imports: [TerminusModule, DrizzleModule],
  controllers: [HealthController],
  providers: [DrizzleHealthIndicator],
})
export class HealthModule {}
