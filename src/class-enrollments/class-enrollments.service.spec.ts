import { Test, TestingModule } from '@nestjs/testing';
import { ClassEnrollmentsService } from './class-enrollments.service';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

describe('ClassEnrollmentsService', () => {
  let service: ClassEnrollmentsService;
  let mockDrizzle: any;

  const mockClass = {
    id: '1fa85f64-5717-4562-b3fc-2c963f66afa1',
    name: 'CrossFit Beginners',
    gymId: '2fa85f64-5717-4562-b3fc-2c963f66afa2',
  };

  const mockUserGym = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa3',
    userId: '4fa85f64-5717-4562-b3fc-2c963f66afa4',
    gymId: '2fa85f64-5717-4562-b3fc-2c963f66afa2',
  };

  const mockClassEnrollment = {
    id: '5fa85f64-5717-4562-b3fc-2c963f66afa5',
    classId: '1fa85f64-5717-4562-b3fc-2c963f66afa1',
    userGymId: '3fa85f64-5717-4562-b3fc-2c963f66afa3',
    status: 'ENROLLED',
    enrollmentDate: new Date('2025-10-26T15:00:00.000Z'),
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-26T15:00:00.000Z'),
    updatedAt: new Date('2025-10-26T15:00:00.000Z'),
  };

  beforeEach(async () => {
    // Mock de Drizzle ORM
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
        },
        userGyms: {
          findFirst: jest.fn(),
        },
        classEnrollments: {
          findMany: jest.fn(),
          findFirst: jest.fn(),
        },
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClassEnrollmentsService,
        {
          provide: DrizzleProvider,
          useValue: mockDrizzle,
        },
      ],
    }).compile();

    service = module.get<ClassEnrollmentsService>(ClassEnrollmentsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createClassEnrollmentDto = {
      classId: '1fa85f64-5717-4562-b3fc-2c963f66afa1',
      userGymId: '3fa85f64-5717-4562-b3fc-2c963f66afa3',
      status: 'ENROLLED' as const,
    };

    it('should create a class enrollment successfully', async () => {
      mockDrizzle.query.classes.findFirst.mockResolvedValue(mockClass);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym);
      mockDrizzle.returning.mockResolvedValue([mockClassEnrollment]);

      const result = await service.create(createClassEnrollmentDto);

      expect(mockDrizzle.query.classes.findFirst).toHaveBeenCalled();
      expect(mockDrizzle.query.userGyms.findFirst).toHaveBeenCalled();
      expect(mockDrizzle.insert).toHaveBeenCalled();
      expect(mockDrizzle.values).toHaveBeenCalledWith(createClassEnrollmentDto);
      expect(result).toEqual(mockClassEnrollment);
    });

    it('should throw BadRequestException if class does not exist', async () => {
      mockDrizzle.query.classes.findFirst.mockResolvedValue(null);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym);

      await expect(service.create(createClassEnrollmentDto)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(createClassEnrollmentDto)).rejects.toThrow(
        `Class with ID ${createClassEnrollmentDto.classId} not found`,
      );
      expect(mockDrizzle.insert).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if user is not enrolled in any gym', async () => {
      mockDrizzle.query.classes.findFirst.mockResolvedValue(mockClass);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(null);

      await expect(service.create(createClassEnrollmentDto)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(createClassEnrollmentDto)).rejects.toThrow(
        `User with ID ${createClassEnrollmentDto.userGymId} is not enrolled in any gym`,
      );
      expect(mockDrizzle.insert).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockDrizzle.query.classes.findFirst.mockResolvedValue(mockClass);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym);
      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.create(createClassEnrollmentDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.create(createClassEnrollmentDto)).rejects.toThrow(
        'Error creating class enrollment',
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated class enrollments', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const classEnrollments = [
        mockClassEnrollment,
        {
          ...mockClassEnrollment,
          id: '5fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
      ];

      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.classEnrollments.findMany.mockResolvedValue(
        classEnrollments,
      );

      const result = await service.findAll(paginationDto);

      expect(result).toEqual({
        meta: {
          total: 25,
          page: 1,
          lastPage: 3,
        },
        data: classEnrollments,
      });
      expect(mockDrizzle.$count).toHaveBeenCalled();
      expect(mockDrizzle.query.classEnrollments.findMany).toHaveBeenCalledWith({
        limit: 10,
        offset: 0,
      });
    });

    it('should handle default pagination values', async () => {
      const paginationDto = {};
      mockDrizzle.$count.mockResolvedValue(5);
      mockDrizzle.query.classEnrollments.findMany.mockResolvedValue([
        mockClassEnrollment,
      ]);

      const result = await service.findAll(paginationDto);

      expect(result.meta.page).toBe(1);
      expect(mockDrizzle.query.classEnrollments.findMany).toHaveBeenCalledWith({
        limit: 10,
        offset: 0,
      });
    });

    it('should calculate correct offset for page 2', async () => {
      const paginationDto = { page: 2, limit: 10 };
      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.classEnrollments.findMany.mockResolvedValue([
        mockClassEnrollment,
      ]);

      await service.findAll(paginationDto);

      expect(mockDrizzle.query.classEnrollments.findMany).toHaveBeenCalledWith({
        limit: 10,
        offset: 10,
      });
    });
  });

  describe('findOne', () => {
    it('should return a class enrollment by id', async () => {
      const enrollmentId = '5fa85f64-5717-4562-b3fc-2c963f66afa5';
      mockDrizzle.query.classEnrollments.findFirst.mockResolvedValue(
        mockClassEnrollment,
      );

      const result = await service.findOne(enrollmentId);

      expect(result).toEqual(mockClassEnrollment);
      expect(mockDrizzle.query.classEnrollments.findFirst).toHaveBeenCalled();
    });

    it('should throw NotFoundException when class enrollment not found', async () => {
      const enrollmentId = 'non-existent-id';
      mockDrizzle.query.classEnrollments.findFirst.mockResolvedValue(null);

      await expect(service.findOne(enrollmentId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne(enrollmentId)).rejects.toThrow(
        `Class enrollment with ID ${enrollmentId} not found`,
      );
    });
  });

  describe('update', () => {
    const enrollmentId = '5fa85f64-5717-4562-b3fc-2c963f66afa5';

    it('should update a class enrollment successfully', async () => {
      const updateClassEnrollmentDto = { status: 'ATTENDED' as const };
      const updatedEnrollment = {
        ...mockClassEnrollment,
        status: 'ATTENDED',
      };

      mockDrizzle.returning.mockResolvedValue([updatedEnrollment]);

      const result = await service.update(
        enrollmentId,
        updateClassEnrollmentDto,
      );

      expect(result).toEqual(updatedEnrollment);
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith(updateClassEnrollmentDto);
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should throw NotFoundException when class enrollment not found during update', async () => {
      const updateClassEnrollmentDto = { status: 'ATTENDED' as const };

      mockDrizzle.returning.mockResolvedValue([]);

      await expect(
        service.update(enrollmentId, updateClassEnrollmentDto),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.update(enrollmentId, updateClassEnrollmentDto),
      ).rejects.toThrow(`Class enrollment with ID ${enrollmentId} not found`);
    });

    it('should throw InternalServerErrorException on database error during update', async () => {
      const updateClassEnrollmentDto = { status: 'ATTENDED' as const };

      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(
        service.update(enrollmentId, updateClassEnrollmentDto),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.update(enrollmentId, updateClassEnrollmentDto),
      ).rejects.toThrow('Error updating class enrollment');
    });
  });

  describe('remove', () => {
    it('should soft delete a class enrollment successfully', async () => {
      const enrollmentId = '5fa85f64-5717-4562-b3fc-2c963f66afa5';
      const deletedEnrollment = {
        ...mockClassEnrollment,
        isActive: false,
        isDeleted: true,
      };

      mockDrizzle.returning.mockResolvedValue([deletedEnrollment]);

      const result = await service.remove(enrollmentId);

      expect(result).toEqual(deletedEnrollment);
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith({
        isActive: false,
        isDeleted: true,
      });
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should throw NotFoundException when class enrollment not found during remove', async () => {
      const enrollmentId = 'non-existent-id';

      mockDrizzle.returning.mockResolvedValue([]);

      await expect(service.remove(enrollmentId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.remove(enrollmentId)).rejects.toThrow(
        `Class enrollment with ID ${enrollmentId} not found`,
      );
    });

    it('should throw InternalServerErrorException on database error during remove', async () => {
      const enrollmentId = '5fa85f64-5717-4562-b3fc-2c963f66afa5';

      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.remove(enrollmentId)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.remove(enrollmentId)).rejects.toThrow(
        'Error updating class enrollment',
      );
    });
  });
});
