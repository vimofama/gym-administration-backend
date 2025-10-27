import { Inject, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { CreateGymDto } from './dto/create-gym.dto';
import { UpdateGymDto } from './dto/update-gym.dto';
import { DrizzleAsyncProvider } from '@/drizzle/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as sc from '@/drizzle/schema';
import { PaginationDto } from '@/common';
import { and, eq } from 'drizzle-orm';

@Injectable()
export class GymsService {

  private readonly logger = new Logger(GymsService.name);

  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>
  ) { }

  async create(createGymDto: CreateGymDto) {
    try {
      const [gym] = await this.drizzle.insert(sc.gyms).values(createGymDto).returning();
      return gym;
    } catch (error) {
      this.logger.error('Failed to create gym', error);
      throw new InternalServerErrorException('Failed to create gym');
    }
  }

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 10 } = paginationDto;
    const totalPages = await this.drizzle.$count(sc.gyms, eq(sc.gyms.isActive, true));
    const offset = (page - 1) * limit;
    return {
      meta: {
        total: totalPages,
        page,
        lastPage: Math.ceil(totalPages / limit),
      },
      data: await this.drizzle.query.gyms.findMany({
        where: eq(sc.gyms.isActive, true),
        limit,
        offset,
      })
    };
  }

  async findOne(id: string) {
    //? Verificar si es necesario devolver gym con sus relaciones
    const gym = await this.drizzle.query.gyms.findFirst({ where: and(eq(sc.gyms.id, id), eq(sc.gyms.isActive, true)) });
    if (!gym) {
      throw new NotFoundException(`Gym with id ${id} not found`);
    }
    return gym;
  }

  async update(id: string, updateGymDto: UpdateGymDto) {
    try {
      const [updateGym] = await this.drizzle.update(sc.gyms).set(updateGymDto)
        .where(and(eq(sc.gyms.id, id), eq(sc.gyms.isActive, true))).returning();
      if (!updateGym) {
        throw new NotFoundException(`Gym with id ${id} not found`);
      }
      return updateGym;
    } catch (error) {
      if (error instanceof NotFoundException) throw error; 
      this.logger.error('Failed to update gym', error);
      throw new InternalServerErrorException('Failed to update gym');
    }
  }

  async remove(id: string) {
    try {
      const [deletedGym] = await this.drizzle.update(sc.gyms).set({ isActive: false, isDeleted: true })
        .where(and(eq(sc.gyms.id, id), eq(sc.gyms.isActive, true))).returning();
      if (!deletedGym) {
        throw new NotFoundException(`Gym with id ${id} not found`);
      }
      return deletedGym;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error('Failed to remove gym', error);
      throw new InternalServerErrorException('Failed to remove gym');
    }
  }
}
