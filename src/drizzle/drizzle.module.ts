import { Module } from '@nestjs/common';
import { DrizzleProvider, drizzleProvider } from './drizzle.provider';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ConfigModule],
  providers: [...drizzleProvider],
  exports: [DrizzleProvider],
})
export class DrizzleModule {}
