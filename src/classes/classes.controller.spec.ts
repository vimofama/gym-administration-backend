import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { PaginationDto } from '@/common';

import { ClassesController } from './classes.controller';
import { ClassesService } from './classes.service';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';

describe('ClassesController', () => {
  let controller: ClassesController;
  let service: ClassesService;

  const mockUser = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa9',
    email: 'test@example.com',
    password: 'hashedpassword',
    firstName: 'Test',
    lastName: 'User',
    role: 'COACH' as const,
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-26T10:00:00Z'),
    updatedAt: new Date('2025-10-26T10:00:00Z'),
  };

  const mockClass = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    name: 'WOD Morning',
    description: 'Entrenamiento de alta intensidad',
    gymId: '3fa85f64-5717-4562-b3fc-2c963f66afa1',
    instructorId: '3fa85f64-5717-4562-b3fc-2c963f66afa2',
    capacity: 20,
    duration: 60,
    difficulty: 'beginner',
    startDateTime: new Date('2025-10-26T09:00:00Z'),
    endDateTime: new Date('2025-10-26T10:00:00Z'),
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
      startDateTime: new Date('2025-10-26T09:00:00Z'),
      endDateTime: new Date('2025-10-26T10:00:00Z'),
      status: 'SCHEDULED',
    };

    it('should create a class', async () => {
      mockClassesService.create.mockResolvedValue(mockClass);

      const result = await controller.create(createClassDto, mockUser);

      expect(service.create).toHaveBeenCalledWith(createClassDto, mockUser);
      expect(result).toEqual(mockClass);
    });

    it('should throw ForbiddenException if user does not have active gym', async () => {
      mockClassesService.create.mockRejectedValue(
        new ForbiddenException('User does not have an active gym membership'),
      );

      await expect(controller.create(createClassDto, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw BadRequestException if gym does not exist', async () => {
      mockClassesService.create.mockRejectedValue(
        new BadRequestException('Gym with ID xxx not found'),
      );

      await expect(controller.create(createClassDto, mockUser)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException if instructor does not exist', async () => {
      mockClassesService.create.mockRejectedValue(
        new BadRequestException('Instructor with ID xxx not found'),
      );

      await expect(controller.create(createClassDto, mockUser)).rejects.toThrow(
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

      const result = await controller.findAll(paginationDto, mockUser);

      expect(service.findAll).toHaveBeenCalledWith(paginationDto, mockUser);
      expect(result).toEqual(expectedResult);
    });

    it('should throw ForbiddenException if user does not have active gym', async () => {
      const paginationDto: PaginationDto = { page: 1, limit: 10 };
      mockClassesService.findAll.mockRejectedValue(
        new ForbiddenException('User does not have an active gym membership'),
      );

      await expect(controller.findAll(paginationDto, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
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

      const result = await controller.findAll(paginationDto, mockUser);

      expect(service.findAll).toHaveBeenCalledWith(paginationDto, mockUser);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findOne', () => {
    it('should return a class by id', async () => {
      mockClassesService.findOne.mockResolvedValue(mockClass);

      const result = await controller.findOne(mockClass.id, mockUser);

      expect(service.findOne).toHaveBeenCalledWith(mockClass.id, mockUser);
      expect(result).toEqual(mockClass);
    });

    it('should throw ForbiddenException if user does not have active gym', async () => {
      mockClassesService.findOne.mockRejectedValue(
        new ForbiddenException('User does not have an active gym membership'),
      );

      await expect(controller.findOne(mockClass.id, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      mockClassesService.findOne.mockRejectedValue(
        new NotFoundException(`Class with ID ${id} not found`),
      );

      await expect(controller.findOne(id, mockUser)).rejects.toThrow(
        NotFoundException,
      );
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

      const result = await controller.update(
        mockClass.id,
        updateClassDto,
        mockUser,
      );

      expect(service.update).toHaveBeenCalledWith(
        mockClass.id,
        updateClassDto,
        mockUser,
      );
      expect(result).toEqual(updatedClass);
    });

    it('should throw ForbiddenException if user does not have active gym', async () => {
      mockClassesService.update.mockRejectedValue(
        new ForbiddenException('User does not have an active gym membership'),
      );

      await expect(
        controller.update(mockClass.id, updateClassDto, mockUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      mockClassesService.update.mockRejectedValue(
        new NotFoundException(`Class with ID ${id} not found`),
      );

      await expect(
        controller.update(id, updateClassDto, mockUser),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should soft delete a class', async () => {
      const deletedClass = { ...mockClass, isActive: false, isDeleted: true };
      mockClassesService.remove.mockResolvedValue(deletedClass);

      const result = await controller.remove(mockClass.id, mockUser);

      expect(service.remove).toHaveBeenCalledWith(mockClass.id, mockUser);
      expect(result).toEqual(deletedClass);
    });

    it('should throw ForbiddenException if user does not have active gym', async () => {
      mockClassesService.remove.mockRejectedValue(
        new ForbiddenException('User does not have an active gym membership'),
      );

      await expect(controller.remove(mockClass.id, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      mockClassesService.remove.mockRejectedValue(
        new NotFoundException(`Class with ID ${id} not found`),
      );

      await expect(controller.remove(id, mockUser)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
