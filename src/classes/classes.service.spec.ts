import { Test, TestingModule } from '@nestjs/testing';
import { ClassesService } from './classes.service';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';

describe('ClassesService', () => {
  let service: ClassesService;
  let mockDrizzle: any;

  const mockClass = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    name: 'WOD Morning',
    description: 'Entrenamiento de alta intensidad',
    gymId: '3fa85f64-5717-4562-b3fc-2c963f66afa1',
    instructorId: '3fa85f64-5717-4562-b3fc-2c963f66afa2',
    capacity: 20,
    duration: 60,
    difficulty: 'beginner',
    date: new Date('2025-10-26T10:00:00Z'),
    startTime: '09:00',
    endTime: '10:00',
    status: 'SCHEDULED',
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-26T10:00:00Z'),
    updatedAt: new Date('2025-10-26T10:00:00Z'),
  };

  const mockGym = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa1',
  };

  const mockInstructor = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa2',
  };

  beforeEach(async () => {
    mockDrizzle = {
      insert: jest.fn().mockReturnThis(),
      values: jest.fn().mockReturnThis(),
      returning: jest.fn(),
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      $count: jest.fn(),
      query: {
        classes: {
          findFirst: jest.fn(),
          findMany: jest.fn(),
        },
        gyms: {
          findFirst: jest.fn(),
        },
        userGyms: {
          findFirst: jest.fn(),
        },
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClassesService,
        {
          provide: DrizzleProvider,
          useValue: mockDrizzle,
        },
      ],
    }).compile();

    service = module.get<ClassesService>(ClassesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createClassDto: CreateClassDto = {
      name: 'WOD Morning',
      description: 'Entrenamiento de alta intensidad',
      gymId: '3fa85f64-5717-4562-b3fc-2c963f66afa1',
      instructorId: '3fa85f64-5717-4562-b3fc-2c963f66afa2',
      capacity: 20,
      duration: 60,
      difficulty: 'beginner',
      date: new Date('2025-10-26T10:00:00Z'),
      startTime: '09:00',
      endTime: '10:00',
      status: 'SCHEDULED',
    };

    it('should create a class successfully', async () => {
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockInstructor);
      mockDrizzle.returning.mockResolvedValue([mockClass]);

      const result = await service.create(createClassDto);

      expect(mockDrizzle.query.gyms.findFirst).toHaveBeenCalled();
      expect(mockDrizzle.query.userGyms.findFirst).toHaveBeenCalled();
      expect(mockDrizzle.insert).toHaveBeenCalled();
      expect(mockDrizzle.values).toHaveBeenCalledWith(createClassDto);
      expect(result).toEqual(mockClass);
    });

    it('should throw BadRequestException if gym does not exist', async () => {
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(null);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockInstructor);

      await expect(service.create(createClassDto)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(createClassDto)).rejects.toThrow(
        `Gym with ID ${createClassDto.gymId} not found`,
      );
    });

    it('should throw BadRequestException if instructor does not exist', async () => {
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(null);

      await expect(service.create(createClassDto)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(createClassDto)).rejects.toThrow(
        `Instructor with ID ${createClassDto.instructorId} not found`,
      );
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockInstructor);
      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.create(createClassDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated classes', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const mockClasses = [mockClass];
      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.classes.findMany.mockResolvedValue(mockClasses);

      const result = await service.findAll(paginationDto);

      expect(mockDrizzle.$count).toHaveBeenCalled();
      expect(mockDrizzle.query.classes.findMany).toHaveBeenCalledWith({
        limit: 10,
        offset: 0,
      });
      expect(result).toEqual({
        meta: {
          total: 25,
          page: 1,
          lastPage: 3,
        },
        data: mockClasses,
      });
    });

    it('should use default pagination values', async () => {
      const mockClasses = [mockClass];
      mockDrizzle.$count.mockResolvedValue(10);
      mockDrizzle.query.classes.findMany.mockResolvedValue(mockClasses);

      const result = await service.findAll({});

      expect(mockDrizzle.query.classes.findMany).toHaveBeenCalledWith({
        limit: 10,
        offset: 0,
      });
      expect(result.meta.page).toBe(1);
    });
  });

  describe('findOne', () => {
    it('should return a class by id', async () => {
      mockDrizzle.query.classes.findFirst.mockResolvedValue(mockClass);

      const result = await service.findOne(mockClass.id);

      expect(mockDrizzle.query.classes.findFirst).toHaveBeenCalled();
      expect(result).toEqual(mockClass);
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      mockDrizzle.query.classes.findFirst.mockResolvedValue(null);

      await expect(service.findOne(id)).rejects.toThrow(NotFoundException);
      await expect(service.findOne(id)).rejects.toThrow(
        `Class with ID ${id} not found`,
      );
    });
  });

  describe('update', () => {
    const updateClassDto: UpdateClassDto = {
      name: 'Updated WOD',
      capacity: 25,
    };

    it('should update a class successfully', async () => {
      const updatedClass = { ...mockClass, ...updateClassDto };
      mockDrizzle.returning.mockResolvedValue([updatedClass]);

      const result = await service.update(mockClass.id, updateClassDto);

      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith(updateClassDto);
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(result).toEqual(updatedClass);
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      mockDrizzle.returning.mockResolvedValue([]);

      await expect(service.update(id, updateClassDto)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.update(id, updateClassDto)).rejects.toThrow(
        `Class with ID ${id} not found`,
      );
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      mockDrizzle.update.mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(
        service.update(mockClass.id, updateClassDto),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('remove', () => {
    it('should soft delete a class successfully', async () => {
      const deletedClass = { ...mockClass, isActive: false, isDeleted: true };
      mockDrizzle.returning.mockResolvedValue([deletedClass]);

      const result = await service.remove(mockClass.id);

      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith({
        isActive: false,
        isDeleted: true,
      });
      expect(result).toEqual(deletedClass);
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      mockDrizzle.returning.mockResolvedValue([]);

      await expect(service.remove(id)).rejects.toThrow(NotFoundException);
      await expect(service.remove(id)).rejects.toThrow(
        `Class with ID ${id} not found`,
      );
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      mockDrizzle.update.mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.remove(mockClass.id)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
