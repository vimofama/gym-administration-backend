import {
  BadRequestException,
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
import { eq } from 'drizzle-orm';
import { PaginationDto } from '@/common';
import { userGyms } from '../drizzle/schema';

@Injectable()
export class UserGymsService {
  private readonly logger = new Logger(UserGymsService.name);

  constructor(
    @Inject(DrizzleProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>,
  ) {}

  async create(createUserGymDto: CreateUserGymDto): Promise<UserGymEntity> {
    try {
      const { userId, gymId } = createUserGymDto;

      const [user, gym] = await Promise.all([
        this.drizzle.query.users.findFirst({
          where: eq(sc.users.id, userId),
        }),
        this.drizzle.query.gyms.findFirst({
          where: eq(sc.gyms.id, gymId),
        }),
      ]);

      if (!user) {
        throw new BadRequestException(`User with id ${userId} does not exist`);
      }

      if (!gym) {
        throw new BadRequestException(`Gym with id ${gymId} does not exist`);
      }

      const [userGym] = await this.drizzle
        .insert(sc.userGyms)
        .values(createUserGymDto)
        .returning();
      return userGym;
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      this.logger.error('Error creating userGym', error);
      throw new InternalServerErrorException('Error creating userGym');
    }
  }

  async findAll(paginationDto: PaginationDto): Promise<{
    meta: { total: number; page: number; lastPage: number };
    data: UserGymEntity[];
  }> {
    const { page = 1, limit = 10 } = paginationDto;
    const totalPages = await this.drizzle.$count(sc.userGyms);
    const offset = (page - 1) * limit;

    return {
      meta: {
        total: totalPages,
        page,
        lastPage: Math.ceil(totalPages / limit),
      },
      data: await this.drizzle.query.userGyms.findMany({
        where: eq(sc.userGyms.isActive, true),
        limit,
        offset,
      }),
    };
  }

  async findOne(id: string): Promise<UserGymEntity> {
    const userGym = await this.drizzle.query.userGyms.findFirst({
      where: eq(sc.userGyms.id, id),
    });
    if (!userGym) {
      throw new NotFoundException(`UserGym with id ${id} not found`);
    }
    return userGym;
  }

  async update(
    id: string,
    updateUserGymDto: UpdateUserGymDto,
  ): Promise<UserGymEntity> {
    try {
      const [updateUserGym] = await this.drizzle
        .update(sc.userGyms)
        .set(updateUserGymDto)
        .where(eq(sc.userGyms.id, id))
        .returning();
      if (!updateUserGym) {
        throw new NotFoundException(`UserGym with id ${id} not found`);
      }
      return updateUserGym;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(`Failed to update UserGym with id ${id}`, error);
      throw new InternalServerErrorException('Failed to update UserGym');
    }
  }

  async remove(id: string): Promise<UserGymEntity> {
    try {
      const [deletedUserGym] = await this.drizzle
        .update(userGyms)
        .set({ isActive: false, isDeleted: true })
        .where(eq(sc.userGyms.id, id))
        .returning();
      if (!deletedUserGym) {
        throw new NotFoundException(`UserGym with id ${id} not found`);
      }
      return deletedUserGym;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(`Failed to delete UserGym with id ${id}`, error);
      throw new InternalServerErrorException('Failed to delete UserGym');
    }
  }
}
