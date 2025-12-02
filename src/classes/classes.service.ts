import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import * as sc from '@/drizzle/schema';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';
import { getUserGym, checkClassBelongsToGym, PaginationDto } from '@/common';
import { and, eq } from 'drizzle-orm';
import { ClassEntity } from '@/classes/entities/class.entity';
import { UserEntity } from '@/users/entities/user.entity';
import type { Cache } from 'cache-manager';
import { CACHE_MANAGER } from '@nestjs/cache-manager';

export interface findAllResponse {
  meta: {
    total: number;
    page: number;
    lastPage: number;
  };
  data: ClassEntity[];
}

@Injectable()
export class ClassesService {
  private readonly logger = new Logger(ClassesService.name);

  constructor(
    @Inject(DrizzleProvider)
    private drizzle: NodePgDatabase<typeof sc>,
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) {}

  async create(
    createClassDto: CreateClassDto,
    user: UserEntity,
  ): Promise<ClassEntity> {
    try {
      // SUPER_ADMIN puede crear clases en cualquier gym
      if (user.role !== 'SUPER_ADMIN') {
        // Obtener el gym del usuario autenticado
        const userGym = await getUserGym(this.drizzle, user.id);

        if (!userGym) {
          throw new ForbiddenException(
            'User does not have an active gym membership',
          );
        }

        // Validar que el gymId del DTO coincide con el gym del usuario
        if (createClassDto.gymId !== userGym.gymId) {
          throw new ForbiddenException(
            'You can only create classes for your own gym',
          );
        }
      }

      const [gym, instructor] = await Promise.all([
        this.drizzle.query.gyms.findFirst({
          where: eq(sc.gyms.id, createClassDto.gymId),
          columns: { id: true },
        }),
        this.drizzle.query.userGyms.findFirst({
          where: eq(sc.userGyms.id, createClassDto.instructorId),
          columns: { id: true, gymId: true },
        }),
      ]);

      if (!gym) {
        throw new BadRequestException(
          `Gym with ID ${createClassDto.gymId} not found`,
        );
      }

      if (!instructor) {
        throw new BadRequestException(
          `Instructor with ID ${createClassDto.instructorId} not found`,
        );
      }

      // Validar que el instructor pertenece al mismo gym
      if (instructor.gymId !== createClassDto.gymId) {
        throw new BadRequestException(
          `Instructor does not belong to the specified gym`,
        );
      }

      const [classes] = await this.drizzle
        .insert(sc.classes)
        .values(createClassDto)
        .returning();
      return classes;
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof ForbiddenException
      )
        throw error;
      this.logger.error('Failed to create classes', error);
      throw new InternalServerErrorException('Failed to create classes');
    }
  }

  async findAll(
    paginationDto: PaginationDto,
    user: UserEntity,
  ): Promise<findAllResponse> {
    try {
      const { page = 1, limit = 10 } = paginationDto;
      const offset = (page - 1) * limit;

      // SUPER_ADMIN puede ver todas las clases
      if (user.role === 'SUPER_ADMIN') {
        const totalPages = await this.drizzle.$count(
          sc.classes,
          and(eq(sc.classes.isActive, true), eq(sc.classes.isDeleted, false)),
        );

        const data = await this.drizzle.query.classes.findMany({
          where: and(
            eq(sc.classes.isActive, true),
            eq(sc.classes.isDeleted, false),
          ),
          limit,
          offset,
        });

        return {
          meta: {
            total: totalPages,
            page,
            lastPage: Math.ceil(totalPages / limit),
          },
          data,
        };
      }

      // Para otros roles, obtener el gym del usuario autenticado
      const userGym = await getUserGym(this.drizzle, user.id);

      if (!userGym) {
        throw new ForbiddenException(
          'User does not have an active gym membership',
        );
      }

      // Contar solo las clases del gym del usuario
      const totalPages = await this.drizzle.$count(
        sc.classes,
        and(
          eq(sc.classes.gymId, userGym.gymId),
          eq(sc.classes.isActive, true),
          eq(sc.classes.isDeleted, false),
        ),
      );

      // Filtrar clases por el gym del usuario
      const data = await this.drizzle.query.classes.findMany({
        where: and(
          eq(sc.classes.gymId, userGym.gymId),
          eq(sc.classes.isActive, true),
          eq(sc.classes.isDeleted, false),
        ),
        limit,
        offset,
      });

      return {
        meta: {
          total: totalPages,
          page,
          lastPage: Math.ceil(totalPages / limit),
        },
        data,
      };
    } catch (error) {
      if (error instanceof ForbiddenException) throw error;
      this.logger.error('Failed to find all classes', error);
      throw new InternalServerErrorException('Failed to find all classes');
    }
  }

  async findOne(id: string, user: UserEntity): Promise<ClassEntity> {
    const cacheKey = `class_${id}_user_${user.id}`;

    const cached = await this.cacheManager.get<ClassEntity>(cacheKey);
    if (cached) return cached;

    try {
      // SUPER_ADMIN puede ver cualquier clase
      if (user.role === 'SUPER_ADMIN') {
        const classes = await this.drizzle.query.classes.findFirst({
          where: and(
            eq(sc.classes.id, id),
            eq(sc.classes.isActive, true),
            eq(sc.classes.isDeleted, false),
          ),
        });

        if (!classes) {
          throw new NotFoundException(`Class with ID ${id} not found`);
        }

        return classes;
      }

      // Para otros roles, obtener el gym del usuario autenticado
      const userGym = await getUserGym(this.drizzle, user.id);

      if (!userGym) {
        throw new ForbiddenException(
          'User does not have an active gym membership',
        );
      }

      // Buscar clase filtrando por id y gymId
      const classes = await this.drizzle.query.classes.findFirst({
        where: and(
          eq(sc.classes.id, id),
          eq(sc.classes.gymId, userGym.gymId),
          eq(sc.classes.isActive, true),
          eq(sc.classes.isDeleted, false),
        ),
      });

      if (!classes) {
        throw new NotFoundException(`Class with ID ${id} not found`);
      }

      await this.cacheManager.set(cacheKey, classes);

      return classes;
    } catch (error) {
      if (
        error instanceof ForbiddenException ||
        error instanceof NotFoundException
      )
        throw error;
      this.logger.error(`Failed to find class with ID ${id}`, error);
      throw new InternalServerErrorException('Failed to find class');
    }
  }

  async update(
    id: string,
    updateClassDto: UpdateClassDto,
    user: UserEntity,
  ): Promise<ClassEntity> {
    try {
      // SUPER_ADMIN puede actualizar cualquier clase
      if (user.role !== 'SUPER_ADMIN') {
        // Para otros roles, obtener el gym del usuario autenticado
        const userGym = await getUserGym(this.drizzle, user.id);

        if (!userGym) {
          throw new ForbiddenException(
            'User does not have an active gym membership',
          );
        }

        // Validar que la clase pertenece al gym del usuario
        const classExists = await checkClassBelongsToGym(
          this.drizzle,
          id,
          userGym.gymId,
        );

        if (!classExists) {
          throw new NotFoundException(
            `Class with ID ${id} not found or does not belong to your gym`,
          );
        }

        // Si se está actualizando el instructorId, validar que pertenece al mismo gym
        if (updateClassDto.instructorId) {
          const instructor = await this.drizzle.query.userGyms.findFirst({
            where: eq(sc.userGyms.id, updateClassDto.instructorId),
            columns: { id: true, gymId: true },
          });

          if (!instructor) {
            throw new BadRequestException(
              `Instructor with ID ${updateClassDto.instructorId} not found`,
            );
          }

          if (instructor.gymId !== userGym.gymId) {
            throw new BadRequestException(
              `Instructor does not belong to your gym`,
            );
          }
        }
      } else {
        // SUPER_ADMIN: solo verificar que la clase existe
        const classExists = await this.drizzle.query.classes.findFirst({
          where: and(
            eq(sc.classes.id, id),
            eq(sc.classes.isActive, true),
            eq(sc.classes.isDeleted, false),
          ),
          columns: { id: true },
        });

        if (!classExists) {
          throw new NotFoundException(`Class with ID ${id} not found`);
        }

        // Si se está actualizando el instructorId, validar que existe
        if (updateClassDto.instructorId) {
          const instructor = await this.drizzle.query.userGyms.findFirst({
            where: eq(sc.userGyms.id, updateClassDto.instructorId),
            columns: { id: true },
          });

          if (!instructor) {
            throw new BadRequestException(
              `Instructor with ID ${updateClassDto.instructorId} not found`,
            );
          }
        }
      }

      const [updateClass] = await this.drizzle
        .update(sc.classes)
        .set(updateClassDto)
        .where(eq(sc.classes.id, id))
        .returning();

      if (!updateClass) {
        throw new NotFoundException(`Class with ID ${id} not found`);
      }

      return updateClass;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException ||
        error instanceof BadRequestException
      )
        throw error;
      this.logger.error(`Failed to update class with ID ${id}`, error);
      throw new InternalServerErrorException('Failed to update classes');
    }
  }

  async remove(id: string, user: UserEntity): Promise<ClassEntity> {
    try {
      // SUPER_ADMIN puede eliminar cualquier clase
      if (user.role !== 'SUPER_ADMIN') {
        // Para otros roles, obtener el gym del usuario autenticado
        const userGym = await getUserGym(this.drizzle, user.id);

        if (!userGym) {
          throw new ForbiddenException(
            'User does not have an active gym membership',
          );
        }

        // Validar que la clase pertenece al gym del usuario
        const classExists = await checkClassBelongsToGym(
          this.drizzle,
          id,
          userGym.gymId,
        );

        if (!classExists) {
          throw new NotFoundException(
            `Class with ID ${id} not found or does not belong to your gym`,
          );
        }
      } else {
        // SUPER_ADMIN: solo verificar que la clase existe
        const classExists = await this.drizzle.query.classes.findFirst({
          where: and(
            eq(sc.classes.id, id),
            eq(sc.classes.isActive, true),
            eq(sc.classes.isDeleted, false),
          ),
          columns: { id: true },
        });

        if (!classExists) {
          throw new NotFoundException(`Class with ID ${id} not found`);
        }
      }

      const [updateClass] = await this.drizzle
        .update(sc.classes)
        .set({ isActive: false, isDeleted: true })
        .where(eq(sc.classes.id, id))
        .returning();

      if (!updateClass) {
        throw new NotFoundException(`Class with ID ${id} not found`);
      }

      return updateClass;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException
      )
        throw error;
      this.logger.error(`Failed to delete class with ID ${id}`, error);
      throw new InternalServerErrorException('Failed to delete class');
    }
  }
}
