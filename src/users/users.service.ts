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
import { FilterUserDto } from './dto/filter-user.dto';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as sc from '@/drizzle/schema';
import { getUserGym } from '@/common';
import { and, eq, like, SQL } from 'drizzle-orm';
import { UserEntity } from '@/users/entities/user.entity';
import bcrypt from 'bcryptjs';

export interface findAllResponse {
  meta: {
    total: number;
    page: number;
    lastPage: number;
  };
  data: Omit<UserEntity, 'password'>[];
}

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @Inject(DrizzleProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>,
  ) {}

  /**
   * Remove password from user object before returning it
   */
  private sanitizeUser(user: UserEntity): Omit<UserEntity, 'password'> {
    const { password, ...sanitizedUser } = user;
    return sanitizedUser;
  }

  /**
   * Remove password from array of users
   */
  private sanitizeUsers(users: UserEntity[]): Omit<UserEntity, 'password'>[] {
    return users.map((user) => this.sanitizeUser(user));
  }

  async create(
    createUserDto: CreateUserDto,
    user: UserEntity,
  ): Promise<Omit<UserEntity, 'password'>> {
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

      return this.sanitizeUser(createdUser);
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
    filterDto: FilterUserDto,
    user: UserEntity,
  ): Promise<findAllResponse> {
    try {
      const { page = 1, limit = 10, role, email } = filterDto;

      // SUPER_ADMIN puede ver todos los usuarios
      const isSuperAdmin = user.role === 'SUPER_ADMIN';

      let totalPages: number;
      let users: UserEntity[];

      // Build filters
      const filters: SQL[] = [];
      if (role) {
        filters.push(eq(sc.users.role, role));
      }
      if (email) {
        filters.push(like(sc.users.email, `%${email}%`));
      }
      // Excluir usuarios eliminados
      filters.push(eq(sc.users.isDeleted, false));

      if (isSuperAdmin) {
        // SUPER_ADMIN ve todos los usuarios
        const whereClause = filters.length > 0 ? and(...filters) : undefined;

        totalPages = await this.drizzle.$count(sc.users, whereClause);
        const offset = (page - 1) * limit;

        users = await this.drizzle.query.users.findMany({
          where: whereClause,
          limit,
          offset,
        });
      } else {
        // ADMIN/COACH/MEMBER solo ven usuarios de su gym
        const authUserGym = await getUserGym(this.drizzle, user.id);
        if (!authUserGym) {
          throw new ForbiddenException(
            'You must be assigned to a gym to view users',
          );
        }

        // Filtrar usuarios por gym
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
              page: Number(page),
              lastPage: 0,
            },
            data: [],
          };
        }

        // Build where clause for users with gym filter + additional filters
        const userConditions: SQL[] = [];
        if (role) {
          userConditions.push(eq(sc.users.role, role));
        }
        if (email) {
          userConditions.push(like(sc.users.email, `%${email}%`));
        }
        // Excluir usuarios eliminados
        userConditions.push(eq(sc.users.isDeleted, false));

        // Obtener usuarios paginados
        users = await this.drizzle.query.users.findMany({
          where: (users, { inArray }) => {
            const baseCondition = inArray(users.id, userIds);
            if (userConditions.length > 0) {
              return and(baseCondition, ...userConditions);
            }
            return baseCondition;
          },
          limit,
          offset,
        });

        // Contar total para paginación (simplificado)
        totalPages = userIds.length;
      }

      return {
        meta: {
          total: totalPages,
          page: Number(page),
          lastPage: Math.ceil(totalPages / limit),
        },
        data: this.sanitizeUsers(users),
      };
    } catch (error) {
      if (error instanceof ForbiddenException) {
        throw error;
      }
      this.logger.error('Failed to retrieve users', error);
      throw new InternalServerErrorException('Failed to retrieve users');
    }
  }

  async findOne(
    id: string,
    user: UserEntity,
  ): Promise<Omit<UserEntity, 'password'>> {
    try {
      const foundUser = await this.drizzle.query.users.findFirst({
        where: and(
          eq(sc.users.id, id),
          eq(sc.users.isDeleted, false), // Excluir usuarios eliminados
        ),
      });

      if (!foundUser) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      // SUPER_ADMIN puede ver cualquier usuario
      if (user.role !== 'SUPER_ADMIN') {
        // Otros roles solo pueden ver usuarios de su gym
        const authUserGym = await getUserGym(this.drizzle, user.id);
        if (!authUserGym) {
          throw new ForbiddenException(
            'You must be assigned to a gym to view users',
          );
        }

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

      return this.sanitizeUser(foundUser);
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
  ): Promise<Omit<UserEntity, 'password'>> {
    try {
      // Verificar que el usuario a actualizar existe
      const existingUser = await this.drizzle.query.users.findFirst({
        where: eq(sc.users.id, id),
      });

      if (!existingUser) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      // SUPER_ADMIN puede actualizar cualquier usuario
      if (user.role !== 'SUPER_ADMIN') {
        // Otros roles solo pueden actualizar usuarios de su gym
        const authUserGym = await getUserGym(this.drizzle, user.id);
        if (!authUserGym) {
          throw new ForbiddenException(
            'You must be assigned to a gym to update users',
          );
        }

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

      return this.sanitizeUser(updatedUser);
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

  async remove(id: string, user: UserEntity): Promise<{ message: string }> {
    try {
      // Verificar que el usuario a eliminar existe
      const existingUser = await this.drizzle.query.users.findFirst({
        where: eq(sc.users.id, id),
      });

      if (!existingUser) {
        throw new NotFoundException(`User with ID ${id} not found`);
      }

      // SUPER_ADMIN puede eliminar cualquier usuario
      if (user.role !== 'SUPER_ADMIN') {
        // Otros roles solo pueden eliminar usuarios de su gym
        const authUserGym = await getUserGym(this.drizzle, user.id);
        if (!authUserGym) {
          throw new ForbiddenException(
            'You must be assigned to a gym to delete users',
          );
        }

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

      return {
        message: `User ${deletedUser.email} deleted successfully`,
      };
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
