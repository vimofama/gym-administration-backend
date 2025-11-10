import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SeedService } from './seed.service';

@ApiTags('Seed')
@Controller('seed')
export class SeedController {
  constructor(private readonly seedService: SeedService) {}

  @Get()
  @ApiOperation({
    summary: 'Populate database with initial data',
    description:
      'Seeds the database with users, gyms, user-gym relationships, classes, and enrollments. Use only in development.',
  })
  @ApiResponse({
    status: 200,
    description: 'Database seeded successfully',
  })
  @ApiResponse({
    status: 500,
    description: 'Error seeding database',
  })
  runSeed() {
    return this.seedService.runSeed();
  }
}
