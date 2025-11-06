import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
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
import { PaginationDto, getUserGym } from '@/common';
import { and, eq } from 'drizzle-orm';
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

  async create(
    createUserDto: CreateUserDto,
    user: UserEntity,
  ): Promise<UserEntity> {
    try {
      // Verificar que el usuario autenticado tiene membresía activa (solo para no SUPER_ADMIN)
      if (user.role !== 'SUPER_ADMIN') {
        const authUserGym = await getUserGym(this.drizzle, user.id);
        if (!authUserGym) {
          throw new ForbiddenException(
            'User does not have an active gym membership',
          );
        }
      }

      // Verificar si el email ya existe
      const existingUser = await this.drizzle.query.users.findFirst({
        where: eq(sc.users.email, createUserDto.email),
      });

      if (existingUser) {
        throw new ConflictException(
          `User with email ${createUserDto.email} already exists`,
        );
      }

      if (user.role === 'ADMIN') {
        switch (createUserDto.role) {
          case 'SUPER_ADMIN':
            throw new BadRequestException(
              'ADMIN users cannot create SUPER_ADMIN users',
            );
          case 'ADMIN':
            throw new BadRequestException(
              'ADMIN users cannot create other ADMIN users',
            );
        }
      }

      // Hashear la contraseña
      const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

      const [createdUser] = await this.drizzle
        .insert(sc.users)
        .values({
          ...createUserDto,
          password: hashedPassword,
        })
        .returning();

      return createdUser;
    } catch (error) {
      if (
        error instanceof ConflictException ||
        error instanceof BadRequestException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      this.logger.error('Failed to create user', error);
      throw new InternalServerErrorException('Failed to create user');
    }
  }

  async findAll(
    paginationDto: PaginationDto,
    user: UserEntity,
  ): Promise<findAllResponse> {
    try {
      // Validar que el usuario autenticado tiene membresía activa
      const authUserGym = await getUserGym(this.drizzle, user.id);
      if (!authUserGym) {
        throw new ForbiddenException(
          'User does not have an active gym membership',
        );
      }

      const { page = 1, limit = 10 } = paginationDto;

      // SUPER_ADMIN puede ver todos los usuarios
      // ADMIN solo puede ver usuarios de su gym
      const isSuperAdmin = user.role === 'SUPER_ADMIN';

      let totalPages: number;
      let users: UserEntity[];

      if (isSuperAdmin) {
        // SUPER_ADMIN ve todos los usuarios
        totalPages = await this.drizzle.$count(sc.users);
        const offset = (page - 1) * limit;

        users = await this.drizzle.query.users.findMany({
          limit,
          offset,
        });
      } else {
        // ADMIN solo ve usuarios de su gym
        // Necesitamos hacer un join con userGyms para filtrar por gymId
        const offset = (page - 1) * limit;

        // Obtener IDs de usuarios del gym
        const userGyms = await this.drizzle.query.userGyms.findMany({
          where: and(
            eq(sc.userGyms.gymId, authUserGym.gymId),
            eq(sc.userGyms.isActive, true),
            eq(sc.userGyms.isDeleted, false),
          ),
          columns: {
            userId: true,
          },
        });

        const userIds = userGyms.map((ug) => ug.userId);

        if (userIds.length === 0) {
          return {
            meta: {
              total: 0,
              page,
              lastPage: 0,
            },
            data: [],
          };
        }

        // Contar usuarios del gym
        totalPages = userIds.length;

        // Obtener usuarios paginados
        users = await this.drizzle.query.users.findMany({
          where: (users, { inArray }) => inArray(users.id, userIds),
          limit,
          offset,
        });
      }

      return {
        meta: {
          total: totalPages,
          page,
          lastPage: Math.ceil(totalPages / limit),
        },
        data: users,
      };
    } catch (error) {
      if (error instanceof ForbiddenException) {
        throw error;
      }
      this.logger.error('Failed to retrieve users', error);
      throw new InternalServerErrorException('Failed to retrieve users');
    }
  }

  async findOne(id: string, user: UserEntity): Promise<UserEntity> {
    try {
      // Validar que el usuario autenticado tiene membresía activa
      const authUserGym = await getUserGym(this.drizzle, user.id);
      if (!authUserGym) {
        throw new ForbiddenException(
          'User does not have an active gym membership',
        );
      }

      const foundUser = await this.drizzle.query.users.findFirst({
        where: eq(sc.users.id, id),
      });

      if (!foundUser) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      // SUPER_ADMIN puede ver cualquier usuario
      if (user.role !== 'SUPER_ADMIN') {
        // Verificar que el usuario objetivo pertenece al mismo gym
        const targetUserGym = await this.drizzle.query.userGyms.findFirst({
          where: and(
            eq(sc.userGyms.userId, id),
            eq(sc.userGyms.gymId, authUserGym.gymId),
            eq(sc.userGyms.isActive, true),
            eq(sc.userGyms.isDeleted, false),
          ),
        });

        if (!targetUserGym) {
          throw new ForbiddenException(
            'You can only view users from your own gym',
          );
        }
      }

      return foundUser;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      this.logger.error(`Failed to find user with ID ${id}`, error);
      throw new InternalServerErrorException('Failed to find user');
    }
  }

  async findByEmail(email: string): Promise<UserEntity | undefined> {
    const user = await this.drizzle.query.users.findFirst({
      where: eq(sc.users.email, email),
    });

    return user;
  }

  async update(
    id: string,
    updateUserDto: UpdateUserDto,
    user: UserEntity,
  ): Promise<UserEntity> {
    try {
      // Validar que el usuario autenticado tiene membresía activa
      const authUserGym = await getUserGym(this.drizzle, user.id);
      if (!authUserGym) {
        throw new ForbiddenException(
          'User does not have an active gym membership',
        );
      }

      // Verificar que el usuario a actualizar existe
      const existingUser = await this.drizzle.query.users.findFirst({
        where: eq(sc.users.id, id),
      });

      if (!existingUser) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      // SUPER_ADMIN puede actualizar cualquier usuario
      if (user.role !== 'SUPER_ADMIN') {
        // Verificar que el usuario objetivo pertenece al mismo gym
        const targetUserGym = await this.drizzle.query.userGyms.findFirst({
          where: and(
            eq(sc.userGyms.userId, id),
            eq(sc.userGyms.gymId, authUserGym.gymId),
            eq(sc.userGyms.isActive, true),
            eq(sc.userGyms.isDeleted, false),
          ),
        });

        if (!targetUserGym) {
          throw new ForbiddenException(
            'You can only update users from your own gym',
          );
        }
      }

      // Si se está actualizando la contraseña, hashearla
      const dataToUpdate = { ...updateUserDto };
      if (updateUserDto.password) {
        dataToUpdate.password = await bcrypt.hash(updateUserDto.password, 10);
      }

      // Si se está actualizando el email, verificar que no exista
      if (updateUserDto.email) {
        const existingEmailUser = await this.drizzle.query.users.findFirst({
          where: eq(sc.users.email, updateUserDto.email),
        });

        if (existingEmailUser && existingEmailUser.id !== id) {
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
        error instanceof ConflictException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      this.logger.error(`Failed to update user with ID ${id}`, error);
      throw new InternalServerErrorException('Failed to update user');
    }
  }

  async remove(id: string, user: UserEntity): Promise<UserEntity> {
    try {
      // Validar que el usuario autenticado tiene membresía activa
      const authUserGym = await getUserGym(this.drizzle, user.id);
      if (!authUserGym) {
        throw new ForbiddenException(
          'User does not have an active gym membership',
        );
      }

      // Verificar que el usuario a eliminar existe
      const existingUser = await this.drizzle.query.users.findFirst({
        where: eq(sc.users.id, id),
      });

      if (!existingUser) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      // SUPER_ADMIN puede eliminar cualquier usuario
      if (user.role !== 'SUPER_ADMIN') {
        // Verificar que el usuario objetivo pertenece al mismo gym
        const targetUserGym = await this.drizzle.query.userGyms.findFirst({
          where: and(
            eq(sc.userGyms.userId, id),
            eq(sc.userGyms.gymId, authUserGym.gymId),
            eq(sc.userGyms.isActive, true),
            eq(sc.userGyms.isDeleted, false),
          ),
        });

        if (!targetUserGym) {
          throw new ForbiddenException(
            'You can only delete users from your own gym',
          );
        }
      }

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
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      this.logger.error(`Failed to delete user with ID ${id}`, error);
      throw new InternalServerErrorException('Failed to delete user');
    }
  }
}
