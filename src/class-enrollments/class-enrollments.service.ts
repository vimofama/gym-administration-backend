import {
  BadRequestException,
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
import { PaginationDto } from '@/common';

@Injectable()
export class ClassEnrollmentsService {
  private readonly logger = new Logger(ClassEnrollmentsService.name);

  constructor(
    @Inject(DrizzleProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>,
  ) {}

  async create(
    createClassEnrollmentDto: CreateClassEnrollmentDto,
  ): Promise<ClassEnrollmentEntity> {
    const { classId, userGymId } = createClassEnrollmentDto;
    try {
      const [classData, userGymData] = await Promise.all([
        this.drizzle.query.classes.findFirst({
          where: eq(sc.classes.id, classId),
          columns: { id: true },
        }),
        this.drizzle.query.userGyms.findFirst({
          where: eq(sc.userGyms.id, userGymId),
          columns: { id: true },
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

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 10 } = paginationDto;
    const totalPages = await this.drizzle.$count(sc.classEnrollments);
    const offset = (page - 1) * limit;
    return {
      meta: {
        total: totalPages,
        page,
        lastPage: Math.ceil(totalPages / limit),
      },
      data: await this.drizzle.query.classEnrollments.findMany({
        limit,
        offset,
      }),
    };
  }

  async findOne(id: string): Promise<ClassEnrollmentEntity> {
    const classEnrollment = await this.drizzle.query.classEnrollments.findFirst(
      {
        where: and(
          eq(classEnrollments.id, id),
          eq(classEnrollments.isActive, true),
        ),
      },
    );

    if (!classEnrollment) {
      throw new NotFoundException(`Class enrollment with ID ${id} not found`);
    }

    return classEnrollment;
  }

  async update(
    id: string,
    updateClassEnrollmentDto: UpdateClassEnrollmentDto,
  ): Promise<ClassEnrollmentEntity> {
    try {
      const [updateClassEnrollment] = await this.drizzle
        .update(sc.classEnrollments)
        .set(updateClassEnrollmentDto)
        .where(eq(sc.classEnrollments.id, id))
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

  async remove(id: string): Promise<ClassEnrollmentEntity> {
    try {
      const [updateClassEnrollment] = await this.drizzle
        .update(sc.classEnrollments)
        .set({
          isActive: false,
          isDeleted: true,
        })
        .where(eq(sc.classEnrollments.id, id))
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
