import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import { Inject } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as sc from '@/drizzle/schema';
import { sql } from 'drizzle-orm';

export class DrizzleHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    @Inject(DrizzleProvider)
    private readonly db: NodePgDatabase<typeof sc>,
  ) {}

  async isHealthy(key: string) {
    const indicator = this.healthIndicatorService.check(key);

    try {
      await this.db.execute(sql`SELECT 1`);

      return indicator.up('Database is healthy');
    } catch (error) {
      return indicator.down('Database check failed');
    }
  }
}
