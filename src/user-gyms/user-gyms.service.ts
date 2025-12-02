import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateUserGymDto } from './dto/create-user-gym.dto';
import { UpdateUserGymDto } from './dto/update-user-gym.dto';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as sc from '@/drizzle/schema';
import { UserGymEntity } from './entities/user-gym.entity';
import { and, eq } from 'drizzle-orm';
import { PaginationDto, getUserGym } from '@/common';
import { userGyms } from '../drizzle/schema';
import { UserEntity } from '@/users/entities/user.entity';
import type { Cache } from 'cache-manager';
import { CACHE_MANAGER } from '@nestjs/cache-manager';

@Injectable()
export class UserGymsService {
  private readonly logger = new Logger(UserGymsService.name);

  constructor(
    @Inject(DrizzleProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>,
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) {}

  async create(
    createUserGymDto: CreateUserGymDto,
    user: UserEntity,
  ): Promise<UserGymEntity> {
    try {
      const { userId, gymId } = createUserGymDto;

      // SUPER_ADMIN puede asignar usuarios a cualquier gym sin necesidad de tener gym propio
      if (user.role !== 'SUPER_ADMIN') {
        // Validar que el usuario autenticado tiene membresía activa
        const userGym = await getUserGym(this.drizzle, user.id);
        if (!userGym) {
          throw new ForbiddenException(
            'You must be assigned to a gym to create user-gym relationships',
          );
        }

        // ADMIN solo puede asignar usuarios a su propio gym
        if (userGym.gymId !== gymId) {
          throw new ForbiddenException(
            'You can only assign users to your own gym',
          );
        }
      }

      const [targetUser, gym] = await Promise.all([
        this.drizzle.query.users.findFirst({
          where: eq(sc.users.id, userId),
        }),
        this.drizzle.query.gyms.findFirst({
          where: eq(sc.gyms.id, gymId),
        }),
      ]);

      if (!targetUser) {
        throw new BadRequestException(`User with id ${userId} does not exist`);
      }

      if (!gym) {
        throw new BadRequestException(`Gym with id ${gymId} does not exist`);
      }

      const [newUserGym] = await this.drizzle
        .insert(sc.userGyms)
        .values(createUserGymDto)
        .returning();
      return newUserGym;
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof ForbiddenException
      )
        throw error;
      this.logger.error('Error creating userGym', error);
      throw new InternalServerErrorException('Error creating userGym');
    }
  }

  async findAll(
    paginationDto: PaginationDto,
    user: UserEntity,
  ): Promise<{
    meta: { total: number; page: number; lastPage: number };
    data: UserGymEntity[];
  }> {
    const { page = 1, limit = 10 } = paginationDto;
    const offset = (page - 1) * limit;

    // SUPER_ADMIN puede ver todos los userGyms sin necesidad de gym
    let whereCondition;
    if (user.role === 'SUPER_ADMIN') {
      whereCondition = and(
        eq(sc.userGyms.isActive, true),
        eq(sc.userGyms.isDeleted, false),
      );
    } else {
      // Validar que el usuario autenticado tiene membresía activa
      const userGym = await getUserGym(this.drizzle, user.id);
      if (!userGym) {
        throw new ForbiddenException(
          'You must be assigned to a gym to view user-gym relationships',
        );
      }

      whereCondition = and(
        eq(sc.userGyms.gymId, userGym.gymId),
        eq(sc.userGyms.isActive, true),
        eq(sc.userGyms.isDeleted, false),
      );
    }

    const totalPages = await this.drizzle.$count(sc.userGyms, whereCondition);

    return {
      meta: {
        total: totalPages,
        page: Number(page),
        lastPage: Math.ceil(totalPages / limit),
      },
      data: await this.drizzle.query.userGyms.findMany({
        where: whereCondition,
        limit,
        offset,
      }),
    };
  }

  async findOne(id: string, user: UserEntity): Promise<UserGymEntity> {
    const cacheKey = `userGym_${id}_user_${user.id}`;

    const cached = await this.cacheManager.get<UserGymEntity>(cacheKey);
    if (cached) return cached;

    try {
      const targetUserGym = await this.drizzle.query.userGyms.findFirst({
        where: and(eq(sc.userGyms.id, id), eq(sc.userGyms.isDeleted, false)),
      });

      if (!targetUserGym) {
        throw new NotFoundException(`UserGym with id ${id} not found`);
      }

      // SUPER_ADMIN puede ver cualquier userGym sin necesidad de gym
      if (user.role !== 'SUPER_ADMIN') {
        // Validar que el usuario autenticado tiene membresía activa
        const authUserGym = await getUserGym(this.drizzle, user.id);
        if (!authUserGym) {
          throw new ForbiddenException(
            'You must be assigned to a gym to view user-gym relationships',
          );
        }

        // Verificar que el userGym pertenece al mismo gym
        if (authUserGym.gymId !== targetUserGym.gymId) {
          throw new ForbiddenException(
            'You can only view user-gym relationships from your own gym',
          );
        }
      }

      await this.cacheManager.set(cacheKey, targetUserGym);

      return targetUserGym;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException
      )
        throw error;
      this.logger.error(`Failed to find UserGym with id ${id}`, error);
      throw new InternalServerErrorException('Failed to find UserGym');
    }
  }

  async update(
    id: string,
    updateUserGymDto: UpdateUserGymDto,
    user: UserEntity,
  ): Promise<UserGymEntity> {
    try {
      // Verificar que el userGym existe
      const targetUserGym = await this.drizzle.query.userGyms.findFirst({
        where: eq(sc.userGyms.id, id),
      });

      if (!targetUserGym) {
        throw new NotFoundException(`UserGym with id ${id} not found`);
      }

      // SUPER_ADMIN puede actualizar cualquier userGym sin necesidad de gym
      if (user.role !== 'SUPER_ADMIN') {
        // Validar que el usuario autenticado tiene membresía activa
        const authUserGym = await getUserGym(this.drizzle, user.id);
        if (!authUserGym) {
          throw new ForbiddenException(
            'You must be assigned to a gym to update user-gym relationships',
          );
        }

        // Verificar que el userGym pertenece al mismo gym
        if (authUserGym.gymId !== targetUserGym.gymId) {
          throw new ForbiddenException(
            'You can only update user-gym relationships from your own gym',
          );
        }
      }

      const [updatedUserGym] = await this.drizzle
        .update(sc.userGyms)
        .set(updateUserGymDto)
        .where(eq(sc.userGyms.id, id))
        .returning();

      return updatedUserGym;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException
      )
        throw error;
      this.logger.error(`Failed to update UserGym with id ${id}`, error);
      throw new InternalServerErrorException('Failed to update UserGym');
    }
  }

  async remove(id: string, user: UserEntity): Promise<UserGymEntity> {
    try {
      // Verificar que el userGym existe
      const targetUserGym = await this.drizzle.query.userGyms.findFirst({
        where: eq(sc.userGyms.id, id),
      });

      if (!targetUserGym) {
        throw new NotFoundException(`UserGym with id ${id} not found`);
      }

      // SUPER_ADMIN puede eliminar cualquier userGym sin necesidad de gym
      if (user.role !== 'SUPER_ADMIN') {
        // Validar que el usuario autenticado tiene membresía activa
        const authUserGym = await getUserGym(this.drizzle, user.id);
        if (!authUserGym) {
          throw new ForbiddenException(
            'You must be assigned to a gym to remove user-gym relationships',
          );
        }

        // Verificar que el userGym pertenece al mismo gym
        if (authUserGym.gymId !== targetUserGym.gymId) {
          throw new ForbiddenException(
            'You can only remove user-gym relationships from your own gym',
          );
        }
      }

      const [deletedUserGym] = await this.drizzle
        .update(userGyms)
        .set({ isActive: false, isDeleted: true })
        .where(eq(sc.userGyms.id, id))
        .returning();

      return deletedUserGym;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException
      )
        throw error;
      this.logger.error(`Failed to delete UserGym with id ${id}`, error);
      throw new InternalServerErrorException('Failed to delete UserGym');
    }
  }
}
