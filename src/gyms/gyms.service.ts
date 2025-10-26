import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common';
import { CreateGymDto } from './dto/create-gym.dto';
import { UpdateGymDto } from './dto/update-gym.dto';
import { DrizzleAsyncProvider } from '@/drizzle/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as sc from '@/drizzle/schema';

@Injectable()
export class GymsService {

  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>
  ) {}

  async create(createGymDto: CreateGymDto) {
    try {
      return await this.drizzle.insert(sc.gyms).values(createGymDto).returning();
    } catch (error) {
      throw new InternalServerErrorException('Failed to create gym');
    }
  }

  findAll() {
    return this.drizzle.select().from(sc.gyms);
  }

  findOne(id: number) {
    return `This action returns a #${id} gym`;
  }

  update(id: number, updateGymDto: UpdateGymDto) {
    return `This action updates a #${id} gym`;
  }

  remove(id: number) {
    return `This action removes a #${id} gym`;
  }
}
