import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as sc from '@/drizzle/schema';
import { PaginationDto } from '@/common';
import { eq } from 'drizzle-orm';
import { UserEntity } from '@/users/entities/user.entity';
import bcrypt from 'bcryptjs';

export interface findAllResponse {
  meta: {
    total: number;
    page: number;
    lastPage: number;
  };
  data: UserEntity[];
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @Inject(DrizzleProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<UserEntity> {
    try {
      // Verificar si el email ya existe
      const existingUser = await this.drizzle.query.users.findFirst({
        where: eq(sc.users.email, createUserDto.email),
      });

      if (existingUser) {
        throw new ConflictException(
          `User with email ${createUserDto.email} already exists`,
        );
      }

      // Hashear la contraseña
      const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

      const [user] = await this.drizzle
        .insert(sc.users)
        .values({
          ...createUserDto,
          password: hashedPassword,
        })
        .returning();

      return user;
    } catch (error) {
      if (
        error instanceof ConflictException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error('Failed to create user', error);
      throw new InternalServerErrorException('Failed to create user');
    }
  }

  async findAll(paginationDto: PaginationDto): Promise<findAllResponse> {
    const { page = 1, limit = 10 } = paginationDto;
    const totalPages = await this.drizzle.$count(sc.users);
    const offset = (page - 1) * limit;

    return {
      meta: {
        total: totalPages,
        page,
        lastPage: Math.ceil(totalPages / limit),
      },
      data: await this.drizzle.query.users.findMany({
        limit,
        offset,
      }),
    };
  }

  async findOne(id: string): Promise<UserEntity> {
    const user = await this.drizzle.query.users.findFirst({
      where: eq(sc.users.id, id),
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  async findByEmail(email: string): Promise<UserEntity | undefined> {
    const user = await this.drizzle.query.users.findFirst({
      where: eq(sc.users.email, email),
    });

    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<UserEntity> {
    try {
      // Si se está actualizando la contraseña, hashearla
      const dataToUpdate = { ...updateUserDto };
      if (updateUserDto.password) {
        dataToUpdate.password = await bcrypt.hash(updateUserDto.password, 10);
      }

      // Si se está actualizando el email, verificar que no exista
      if (updateUserDto.email) {
        const existingUser = await this.drizzle.query.users.findFirst({
          where: eq(sc.users.email, updateUserDto.email),
        });

        if (existingUser && existingUser.id !== id) {
          throw new ConflictException(
            `User with email ${updateUserDto.email} already exists`,
          );
        }
      }

      const [updatedUser] = await this.drizzle
        .update(sc.users)
        .set(dataToUpdate)
        .where(eq(sc.users.id, id))
        .returning();

      if (!updatedUser) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      return updatedUser;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ConflictException
      ) {
        throw error;
      }
      this.logger.error(`Failed to update user with ID ${id}`, error);
      throw new InternalServerErrorException('Failed to update user');
    }
  }

  async remove(id: string): Promise<UserEntity> {
    try {
      const [deletedUser] = await this.drizzle
        .update(sc.users)
        .set({ isActive: false, isDeleted: true })
        .where(eq(sc.users.id, id))
        .returning();

      if (!deletedUser) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      return deletedUser;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(`Failed to delete user with ID ${id}`, error);
      throw new InternalServerErrorException('Failed to delete user');
    }
  }
}
