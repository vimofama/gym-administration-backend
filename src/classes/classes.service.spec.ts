import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import * as checkGymOwnershipUtil from '@/common/utils/check-gym-ownership.util';

import { ClassesService } from './classes.service';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';

describe('ClassesService', () => {
  let service: ClassesService;
  let mockDrizzle: any;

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

  const mockUserGym = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa8',
    userId: '3fa85f64-5717-4562-b3fc-2c963f66afa9',
    gymId: '3fa85f64-5717-4562-b3fc-2c963f66afa1',
    membershipType: 'MONTHLY',
    membershipStatus: 'ACTIVE' as const,
    startDate: new Date('2025-01-01T00:00:00Z'),
    endDate: null,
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
    gymId: '3fa85f64-5717-4562-b3fc-2c963f66afa1',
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
      startDateTime: new Date('2025-10-26T09:00:00Z'),
      endDateTime: new Date('2025-10-26T10:00:00Z'),
      status: 'SCHEDULED',
    };

    it('should create a class successfully', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockInstructor);
      mockDrizzle.returning.mockResolvedValue([mockClass]);

      const result = await service.create(createClassDto, mockUser);

      expect(checkGymOwnershipUtil.getUserGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockUser.id,
      );
      expect(mockDrizzle.query.gyms.findFirst).toHaveBeenCalled();
      expect(mockDrizzle.query.userGyms.findFirst).toHaveBeenCalled();
      expect(mockDrizzle.insert).toHaveBeenCalled();
      expect(mockDrizzle.values).toHaveBeenCalledWith(createClassDto);
      expect(result).toEqual(mockClass);
    });

    it('should throw ForbiddenException if user does not have active gym', async () => {
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue(null);

      await expect(service.create(createClassDto, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.create(createClassDto, mockUser)).rejects.toThrow(
        'User does not have an active gym membership',
      );
    });

    it('should throw ForbiddenException if gymId does not match user gym', async () => {
      const differentGymDto = { ...createClassDto, gymId: 'different-gym-id' };
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);

      await expect(service.create(differentGymDto, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.create(differentGymDto, mockUser)).rejects.toThrow(
        'You can only create classes for your own gym',
      );
    });

    it('should throw BadRequestException if gym does not exist', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(null);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockInstructor);

      await expect(service.create(createClassDto, mockUser)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(createClassDto, mockUser)).rejects.toThrow(
        `Gym with ID ${createClassDto.gymId} not found`,
      );
    });

    it('should throw BadRequestException if instructor does not exist', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(null);

      await expect(service.create(createClassDto, mockUser)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(createClassDto, mockUser)).rejects.toThrow(
        `Instructor with ID ${createClassDto.instructorId} not found`,
      );
    });

    it('should throw BadRequestException if instructor does not belong to same gym', async () => {
      const instructorDifferentGym = {
        ...mockInstructor,
        gymId: 'different-gym-id',
      };
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(
        instructorDifferentGym,
      );

      await expect(service.create(createClassDto, mockUser)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(createClassDto, mockUser)).rejects.toThrow(
        'Instructor does not belong to the specified gym',
      );
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockInstructor);
      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.create(createClassDto, mockUser)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated classes', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const mockClasses = [mockClass];
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.classes.findMany.mockResolvedValue(mockClasses);

      const result = await service.findAll(paginationDto, mockUser);

      expect(checkGymOwnershipUtil.getUserGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockUser.id,
      );
      expect(mockDrizzle.$count).toHaveBeenCalled();
      expect(mockDrizzle.query.classes.findMany).toHaveBeenCalledWith({
        where: expect.anything(),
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

    it('should throw ForbiddenException if user does not have active gym', async () => {
      const paginationDto = { page: 1, limit: 10 };
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue(null);

      await expect(service.findAll(paginationDto, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.findAll(paginationDto, mockUser)).rejects.toThrow(
        'User does not have an active gym membership',
      );
    });

    it('should use default pagination values', async () => {
      const mockClasses = [mockClass];
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      mockDrizzle.$count.mockResolvedValue(10);
      mockDrizzle.query.classes.findMany.mockResolvedValue(mockClasses);

      const result = await service.findAll({}, mockUser);

      expect(mockDrizzle.query.classes.findMany).toHaveBeenCalledWith({
        where: expect.anything(),
        limit: 10,
        offset: 0,
      });
      expect(result.meta.page).toBe(1);
    });
  });

  describe('findOne', () => {
    it('should return a class by id', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      mockDrizzle.query.classes.findFirst.mockResolvedValue(mockClass);

      const result = await service.findOne(mockClass.id, mockUser);

      expect(checkGymOwnershipUtil.getUserGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockUser.id,
      );
      expect(mockDrizzle.query.classes.findFirst).toHaveBeenCalled();
      expect(result).toEqual(mockClass);
    });

    it('should throw ForbiddenException if user does not have active gym', async () => {
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue(null);

      await expect(service.findOne(mockClass.id, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.findOne(mockClass.id, mockUser)).rejects.toThrow(
        'User does not have an active gym membership',
      );
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      mockDrizzle.query.classes.findFirst.mockResolvedValue(null);

      await expect(service.findOne(id, mockUser)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne(id, mockUser)).rejects.toThrow(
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
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      jest
        .spyOn(checkGymOwnershipUtil, 'checkClassBelongsToGym')
        .mockResolvedValue(true);
      mockDrizzle.returning.mockResolvedValue([updatedClass]);

      const result = await service.update(
        mockClass.id,
        updateClassDto,
        mockUser,
      );

      expect(checkGymOwnershipUtil.getUserGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockUser.id,
      );
      expect(checkGymOwnershipUtil.checkClassBelongsToGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockClass.id,
        mockUserGym.gymId,
      );
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith(updateClassDto);
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(result).toEqual(updatedClass);
    });

    it('should throw ForbiddenException if user does not have active gym', async () => {
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue(null);

      await expect(
        service.update(mockClass.id, updateClassDto, mockUser),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.update(mockClass.id, updateClassDto, mockUser),
      ).rejects.toThrow('User does not have an active gym membership');
    });

    it('should throw NotFoundException if class does not belong to user gym', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      jest
        .spyOn(checkGymOwnershipUtil, 'checkClassBelongsToGym')
        .mockResolvedValue(false);

      await expect(
        service.update(mockClass.id, updateClassDto, mockUser),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.update(mockClass.id, updateClassDto, mockUser),
      ).rejects.toThrow(
        `Class with ID ${mockClass.id} not found or does not belong to your gym`,
      );
    });

    it('should throw BadRequestException if instructor does not exist when updating', async () => {
      const updateWithInstructor: UpdateClassDto = {
        instructorId: 'new-instructor-id',
      };
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      jest
        .spyOn(checkGymOwnershipUtil, 'checkClassBelongsToGym')
        .mockResolvedValue(true);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(null);

      await expect(
        service.update(mockClass.id, updateWithInstructor, mockUser),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.update(mockClass.id, updateWithInstructor, mockUser),
      ).rejects.toThrow(
        `Instructor with ID ${updateWithInstructor.instructorId} not found`,
      );
    });

    it('should throw BadRequestException if instructor does not belong to user gym', async () => {
      const updateWithInstructor: UpdateClassDto = {
        instructorId: 'new-instructor-id',
      };
      const instructorDifferentGym = {
        ...mockInstructor,
        gymId: 'different-gym-id',
      };
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      jest
        .spyOn(checkGymOwnershipUtil, 'checkClassBelongsToGym')
        .mockResolvedValue(true);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(
        instructorDifferentGym,
      );

      await expect(
        service.update(mockClass.id, updateWithInstructor, mockUser),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.update(mockClass.id, updateWithInstructor, mockUser),
      ).rejects.toThrow('Instructor does not belong to your gym');
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      jest
        .spyOn(checkGymOwnershipUtil, 'checkClassBelongsToGym')
        .mockResolvedValue(true);
      mockDrizzle.returning.mockResolvedValue([]);

      await expect(
        service.update(id, updateClassDto, mockUser),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.update(id, updateClassDto, mockUser),
      ).rejects.toThrow(`Class with ID ${id} not found`);
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      jest
        .spyOn(checkGymOwnershipUtil, 'checkClassBelongsToGym')
        .mockResolvedValue(true);
      mockDrizzle.update.mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(
        service.update(mockClass.id, updateClassDto, mockUser),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('remove', () => {
    it('should soft delete a class successfully', async () => {
      const deletedClass = { ...mockClass, isActive: false, isDeleted: true };
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      jest
        .spyOn(checkGymOwnershipUtil, 'checkClassBelongsToGym')
        .mockResolvedValue(true);
      mockDrizzle.returning.mockResolvedValue([deletedClass]);

      const result = await service.remove(mockClass.id, mockUser);

      expect(checkGymOwnershipUtil.getUserGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockUser.id,
      );
      expect(checkGymOwnershipUtil.checkClassBelongsToGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockClass.id,
        mockUserGym.gymId,
      );
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith({
        isActive: false,
        isDeleted: true,
      });
      expect(result).toEqual(deletedClass);
    });

    it('should throw ForbiddenException if user does not have active gym', async () => {
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue(null);

      await expect(service.remove(mockClass.id, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.remove(mockClass.id, mockUser)).rejects.toThrow(
        'User does not have an active gym membership',
      );
    });

    it('should throw NotFoundException if class does not belong to user gym', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      jest
        .spyOn(checkGymOwnershipUtil, 'checkClassBelongsToGym')
        .mockResolvedValue(false);

      await expect(service.remove(mockClass.id, mockUser)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.remove(mockClass.id, mockUser)).rejects.toThrow(
        `Class with ID ${mockClass.id} not found or does not belong to your gym`,
      );
    });

    it('should throw NotFoundException if class does not exist', async () => {
      const id = 'non-existent-id';
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      jest
        .spyOn(checkGymOwnershipUtil, 'checkClassBelongsToGym')
        .mockResolvedValue(true);
      mockDrizzle.returning.mockResolvedValue([]);

      await expect(service.remove(id, mockUser)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.remove(id, mockUser)).rejects.toThrow(
        `Class with ID ${id} not found`,
      );
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockUserGym);
      jest
        .spyOn(checkGymOwnershipUtil, 'checkClassBelongsToGym')
        .mockResolvedValue(true);
      mockDrizzle.update.mockImplementation(() => {
        throw new Error('Database error');
      });

      await expect(service.remove(mockClass.id, mockUser)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
