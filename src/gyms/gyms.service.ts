import {
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateGymDto } from './dto/create-gym.dto';
import { UpdateGymDto } from './dto/update-gym.dto';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as sc from '@/drizzle/schema';
import { getUserGym, PaginationDto } from '@/common';
import { eq } from 'drizzle-orm';
import { GymEntity } from './entities/gym.entity';
import { UserEntity } from '@/users/entities/user.entity';
import type { Cache } from 'cache-manager';
import { CACHE_MANAGER } from '@nestjs/cache-manager';

@Injectable()
export class GymsService {
  private readonly logger = new Logger(GymsService.name);

  constructor(
    @Inject(DrizzleProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>,
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) {}

  async create(createGymDto: CreateGymDto): Promise<GymEntity> {
    try {
      const [gym] = await this.drizzle
        .insert(sc.gyms)
        .values(createGymDto)
        .returning();
      return gym;
    } catch (error) {
      this.logger.error('Failed to create gym', error);
      throw new InternalServerErrorException('Failed to create gym');
    }
  }

  async findAll(paginationDto: PaginationDto): Promise<{
    meta: { total: number; page: number; lastPage: number };
    data: GymEntity[];
  }> {
    const { page = 1, limit = 10 } = paginationDto;
    const totalPages = await this.drizzle.$count(sc.gyms);
    const offset = (page - 1) * limit;
    return {
      meta: {
        total: totalPages,
        page,
        lastPage: Math.ceil(totalPages / limit),
      },
      data: await this.drizzle.query.gyms.findMany({
        limit,
        offset,
      }),
    };
  }

  async findOne(id: string, user: UserEntity): Promise<GymEntity> {
    const cacheKey = `gym_${id}_user_${user.id}`;

    const cached = await this.cacheManager.get<GymEntity>(cacheKey);
    if (cached) return cached;

    try {
      // SUPER_ADMIN puede ver cualquier gym sin necesidad de tener un UserGym
      if (user.role !== 'SUPER_ADMIN') {
        // Para otros roles, obtener el gym del usuario autenticado
        const userGym = await getUserGym(this.drizzle, user.id);

        if (!userGym) {
          throw new ForbiddenException(
            'User does not have an active gym membership',
          );
        }

        // Validar que el gym solicitado sea el gym del usuario
        if (userGym.gymId !== id) {
          throw new ForbiddenException('You can only view your own gym');
        }
      }

      const gym = await this.drizzle.query.gyms.findFirst({
        where: eq(sc.gyms.id, id),
      });

      if (!gym) {
        throw new NotFoundException(`Gym with id ${id} not found`);
      }

      await this.cacheManager.set(cacheKey, gym);

      return gym;
    } catch (error) {
      if (error instanceof ForbiddenException) throw error;
      if (error instanceof NotFoundException) throw error;
      this.logger.error('Failed to find gym', error);
      throw new InternalServerErrorException('Failed to find gym');
    }
  }

  async update(id: string, updateGymDto: UpdateGymDto): Promise<GymEntity> {
    try {
      const [updateGym] = await this.drizzle
        .update(sc.gyms)
        .set(updateGymDto)
        .where(eq(sc.gyms.id, id))
        .returning();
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

  async remove(id: string): Promise<GymEntity> {
    try {
      const [deletedGym] = await this.drizzle
        .update(sc.gyms)
        .set({ isActive: false, isDeleted: true })
        .where(eq(sc.gyms.id, id))
        .returning();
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
