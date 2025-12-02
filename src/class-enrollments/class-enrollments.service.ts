import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateClassEnrollmentDto } from './dto/create-class-enrollment.dto';
import { UpdateClassEnrollmentDto } from './dto/update-class-enrollment.dto';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as sc from '@/drizzle/schema';
import { and, eq } from 'drizzle-orm';
import { ClassEnrollmentEntity } from './entities/class-enrollment.entity';
import { classEnrollments } from '../drizzle/schema';
import { getUserGym, PaginationDto } from '@/common';
import { UserEntity } from '@/users/entities/user.entity';
import type { Cache } from 'cache-manager';
import { CACHE_MANAGER } from '@nestjs/cache-manager';

@Injectable()
export class ClassEnrollmentsService {
  private readonly logger = new Logger(ClassEnrollmentsService.name);

  constructor(
    @Inject(DrizzleProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>,
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) {}

  async create(
    createClassEnrollmentDto: CreateClassEnrollmentDto,
    user: UserEntity,
  ): Promise<ClassEnrollmentEntity> {
    const { classId, userGymId } = createClassEnrollmentDto;
    try {
      const [classData, userGymData] = await Promise.all([
        this.drizzle.query.classes.findFirst({
          where: eq(sc.classes.id, classId),
          columns: { id: true, gymId: true, startDateTime: true },
        }),
        this.drizzle.query.userGyms.findFirst({
          where: eq(sc.userGyms.id, userGymId),
          columns: { id: true, userId: true, gymId: true },
        }),
      ]);

      if (!classData) {
        throw new BadRequestException(`Class with ID ${classId} not found`);
      }

      if (!userGymData) {
        throw new BadRequestException(
          `User with ID ${userGymId} is not enrolled in any gym`,
        );
      }

      // SUPER_ADMIN puede inscribir a cualquier usuario
      // Otros roles solo pueden inscribirse a sí mismos
      if (user.role !== 'SUPER_ADMIN' && userGymData.userId !== user.id) {
        throw new BadRequestException(
          `UserGym with ID ${userGymId} does not belong to the authenticated user`,
        );
      }

      if (classData.gymId !== userGymData.gymId) {
        throw new BadRequestException(
          `Class with ID ${classId} does not belong to the same gym as the UserGym with ID ${userGymId}`,
        );
      }

      // Validar que no exista una inscripción activa previa
      const existingEnrollment =
        await this.drizzle.query.classEnrollments.findFirst({
          where: and(
            eq(sc.classEnrollments.classId, classId),
            eq(sc.classEnrollments.userGymId, userGymId),
            eq(sc.classEnrollments.isActive, true),
            eq(sc.classEnrollments.isDeleted, false),
          ),
        });

      if (existingEnrollment) {
        throw new BadRequestException('User is already enrolled in this class');
      }

      // Validar que la inscripción se haga al menos 2 horas antes de la clase
      const now = new Date();
      const twoHoursBeforeClass = new Date(
        classData.startDateTime.getTime() - 2 * 60 * 60 * 1000,
      );

      if (now > twoHoursBeforeClass) {
        throw new BadRequestException(
          'Enrollment must be made at least 2 hours before the class start time',
        );
      }

      const [classEnrollments] = await this.drizzle
        .insert(sc.classEnrollments)
        .values(createClassEnrollmentDto)
        .returning();

      return classEnrollments;
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      this.logger.error('Error creating class enrollment', error);
      throw new InternalServerErrorException('Error creating class enrollment');
    }
  }

  async findAll(paginationDto: PaginationDto, user: UserEntity) {
    try {
      // Obtener el userGym completo del usuario autenticado
      const userGym = await getUserGym(this.drizzle, user.id);

      if (!userGym) {
        throw new ForbiddenException(
          'User does not have an active gym membership',
        );
      }

      const { page = 1, limit = 10 } = paginationDto;

      // Contar solo las inscripciones que coinciden con los filtros
      const totalPages = await this.drizzle.$count(
        sc.classEnrollments,
        and(
          eq(sc.classEnrollments.isActive, true),
          eq(sc.classEnrollments.userGymId, userGym.id),
        ),
      );

      const offset = (page - 1) * limit;

      // Filtrar inscripciones por el userGymId del usuario autenticado
      const data = await this.drizzle.query.classEnrollments.findMany({
        where: and(
          eq(sc.classEnrollments.isActive, true),
          eq(sc.classEnrollments.userGymId, userGym.id),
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
      this.logger.error('Error finding all class enrollments', error);
      throw new InternalServerErrorException(
        'Error finding all class enrollments',
      );
    }
  }

  async findOne(id: string, user: UserEntity): Promise<ClassEnrollmentEntity> {
    const cacheKey = `classEnrollment_${id}_user_${user.id}`;

    const cached = await this.cacheManager.get<ClassEnrollmentEntity>(cacheKey);
    if (cached) return cached;

    // Obtener el userGym del usuario autenticado
    const userGym = await getUserGym(this.drizzle, user.id);

    if (!userGym) {
      throw new ForbiddenException(
        'User does not have an active gym membership',
      );
    }

    const classEnrollment = await this.drizzle.query.classEnrollments.findFirst(
      {
        where: and(
          eq(classEnrollments.id, id),
          eq(classEnrollments.isActive, true),
          eq(classEnrollments.userGymId, userGym.id), // Solo ve sus propias inscripciones
        ),
      },
    );

    if (!classEnrollment) {
      throw new NotFoundException(`Class enrollment with ID ${id} not found`);
    }

    await this.cacheManager.set(cacheKey, classEnrollment);

    return classEnrollment;
  }

  async update(
    id: string,
    updateClassEnrollmentDto: UpdateClassEnrollmentDto,
    user: UserEntity,
  ): Promise<ClassEnrollmentEntity> {
    // Obtener el userGym del usuario autenticado
    const userGym = await getUserGym(this.drizzle, user.id);

    if (!userGym) {
      throw new ForbiddenException(
        'User does not have an active gym membership',
      );
    }

    try {
      // Actualizar solo si pertenece al userGym del usuario
      const [updateClassEnrollment] = await this.drizzle
        .update(sc.classEnrollments)
        .set(updateClassEnrollmentDto)
        .where(
          and(
            eq(sc.classEnrollments.id, id),
            eq(sc.classEnrollments.userGymId, userGym.id), // Solo actualiza sus inscripciones
          ),
        )
        .returning();

      if (!updateClassEnrollment) {
        throw new NotFoundException(`Class enrollment with ID ${id} not found`);
      }

      return updateClassEnrollment;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error('Error updating class enrollment', error);
      throw new InternalServerErrorException('Error updating class enrollment');
    }
  }

  async remove(id: string, user: UserEntity): Promise<ClassEnrollmentEntity> {
    // Obtener el userGym del usuario autenticado
    const userGym = await getUserGym(this.drizzle, user.id);

    if (!userGym) {
      throw new ForbiddenException(
        'User does not have an active gym membership',
      );
    }

    try {
      // Eliminar solo si pertenece al userGym del usuario
      const [updateClassEnrollment] = await this.drizzle
        .update(sc.classEnrollments)
        .set({
          isActive: false,
          isDeleted: true,
        })
        .where(
          and(
            eq(sc.classEnrollments.id, id),
            eq(sc.classEnrollments.userGymId, userGym.id), // Solo elimina sus inscripciones
          ),
        )
        .returning();

      if (!updateClassEnrollment) {
        throw new NotFoundException(`Class enrollment with ID ${id} not found`);
      }

      return updateClassEnrollment;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error('Error updating class enrollment', error);
      throw new InternalServerErrorException('Error updating class enrollment');
    }
  }
}
