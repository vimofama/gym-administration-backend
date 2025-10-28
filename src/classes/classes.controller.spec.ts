import { Test, TestingModule } from '@nestjs/testing';
import { ClassesController } from './classes.controller';
import { ClassesService } from './classes.service';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';
import { PaginationDto } from '@/common';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('ClassesController', () => {
  let controller: ClassesController;
  let service: ClassesService;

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
    status: 'SCHEDULED' as const,
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-26T10:00:00Z'),
    updatedAt: new Date('2025-10-26T10:00:00Z'),
  };

  const mockClassesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClassesController],
      providers: [
        {
          provide: ClassesService,
          useValue: mockClassesService,
        },
      ],
    }).compile();

    controller = module.get<ClassesController>(ClassesController);
    service = module.get<ClassesService>(ClassesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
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

    it('should create a class', async () => {
      mockClassesService.create.mockResolvedValue(mockClass);

      const result = await controller.create(createClassDto);

      expect(service.create).toHaveBeenCalledWith(createClassDto);
      expect(result).toEqual(mockClass);
    });

    it('should throw BadRequestException if gym does not exist', async () => {
      mockClassesService.create.mockRejectedValue(
        new BadRequestException('Gym with ID xxx not found'),
      );

      await expect(controller.create(createClassDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException if instructor does not exist', async () => {
      mockClassesService.create.mockRejectedValue(
        new BadRequestException('Instructor with ID xxx not found'),
      );

      await expect(controller.create(createClassDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated classes', async () => {
      const paginationDto: PaginationDto = { page: 1, limit: 10 };
      const expectedResult = {
        meta: {
          total: 25,
          page: 1,
          lastPage: 3,
        },
        data: [mockClass],
      };

      mockClassesService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(paginationDto);

      expect(service.findAll).toHaveBeenCalledWith(paginationDto);
      expect(result).toEqual(expectedResult);
    });

    it('should handle empty pagination params', async () => {
      const paginationDto: PaginationDto = {};
      const expectedResult = {
        meta: {
          total: 10,
          page: 1,
          lastPage: 1,
        },
        data: [mockClass],
      };

      mockClassesService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(paginationDto);

      expect(service.findAll).toHaveBeenCalledWith(paginationDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findOne', () => {
    it('should return a class by id', async () => {
      mockClassesService.findOne.mockResolvedValue(mockClass);

      const result = await controller.findOne(mockClass.id);

      expect(service.findOne).toHaveBeenCalledWith(mockClass.id);
      expect(result).toEqual(mockClass);
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      mockClassesService.findOne.mockRejectedValue(
        new NotFoundException(`Class with ID ${id} not found`),
      );

      await expect(controller.findOne(id)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const updateClassDto: UpdateClassDto = {
      name: 'Updated WOD',
      capacity: 25,
    };

    it('should update a class', async () => {
      const updatedClass = { ...mockClass, ...updateClassDto };
      mockClassesService.update.mockResolvedValue(updatedClass);

      const result = await controller.update(mockClass.id, updateClassDto);

      expect(service.update).toHaveBeenCalledWith(mockClass.id, updateClassDto);
      expect(result).toEqual(updatedClass);
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      mockClassesService.update.mockRejectedValue(
        new NotFoundException(`Class with ID ${id} not found`),
      );

      await expect(controller.update(id, updateClassDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete a class', async () => {
      const deletedClass = { ...mockClass, isActive: false, isDeleted: true };
      mockClassesService.remove.mockResolvedValue(deletedClass);

      const result = await controller.remove(mockClass.id);

      expect(service.remove).toHaveBeenCalledWith(mockClass.id);
      expect(result).toEqual(deletedClass);
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      mockClassesService.remove.mockRejectedValue(
        new NotFoundException(`Class with ID ${id} not found`),
      );

      await expect(controller.remove(id)).rejects.toThrow(NotFoundException);
    });
  });
});
