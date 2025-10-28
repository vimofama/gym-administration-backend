import {
  BadRequestException,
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
import { PaginationDto } from '@/common';
import { eq } from 'drizzle-orm';
import { ClassEntity } from '@/classes/entities/class.entity';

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
  ) {}

  async create(createClassDto: CreateClassDto): Promise<ClassEntity> {
    try {
      const [gym, instructor] = await Promise.all([
        this.drizzle.query.gyms.findFirst({
          where: eq(sc.gyms.id, createClassDto.gymId),
          columns: { id: true },
        }),
        this.drizzle.query.userGyms.findFirst({
          where: eq(sc.userGyms.id, createClassDto.instructorId),
          columns: { id: true },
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

      const [classes] = await this.drizzle
        .insert(sc.classes)
        .values(createClassDto)
        .returning();
      return classes;
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      this.logger.error('Failed to create classes', error);
      throw new InternalServerErrorException('Failed to create classes');
    }
  }

  async findAll(paginationDto: PaginationDto): Promise<findAllResponse> {
    const { page = 1, limit = 10 } = paginationDto;
    const totalPages = await this.drizzle.$count(sc.classes);
    const offset = (page - 1) * limit;
    return {
      meta: {
        total: totalPages,
        page,
        lastPage: Math.ceil(totalPages / limit),
      },
      data: await this.drizzle.query.classes.findMany({
        limit,
        offset,
      }),
    };
  }

  async findOne(id: string): Promise<ClassEntity> {
    const classes = await this.drizzle.query.classes.findFirst({
      where: eq(sc.classes.id, id),
    });
    if (!classes) {
      throw new NotFoundException(`Class with ID ${id} not found`);
    }
    return classes;
  }

  async update(
    id: string,
    updateClassDto: UpdateClassDto,
  ): Promise<ClassEntity> {
    try {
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
      if (error instanceof NotFoundException) throw error;
      this.logger.error(`Failed to update class with ID ${id}`, error);
      throw new InternalServerErrorException('Failed to update classes');
    }
  }

  async remove(id: string): Promise<ClassEntity> {
    try {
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
      if (error instanceof NotFoundException) throw error;
      this.logger.error(`Failed to update class with ID ${id}`, error);
      throw new InternalServerErrorException('Failed to update classes');
    }
  }
}
