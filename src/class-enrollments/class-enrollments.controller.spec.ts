import { Test, TestingModule } from '@nestjs/testing';
import { ClassEnrollmentsController } from './class-enrollments.controller';
import { ClassEnrollmentsService } from './class-enrollments.service';
import { CreateClassEnrollmentDto } from './dto/create-class-enrollment.dto';
import { UpdateClassEnrollmentDto } from './dto/update-class-enrollment.dto';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

describe('ClassEnrollmentsController', () => {
  let controller: ClassEnrollmentsController;
  let service: ClassEnrollmentsService;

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

  const mockClassEnrollmentsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClassEnrollmentsController],
      providers: [
        {
          provide: ClassEnrollmentsService,
          useValue: mockClassEnrollmentsService,
        },
      ],
    }).compile();

    controller = module.get<ClassEnrollmentsController>(
      ClassEnrollmentsController,
    );
    service = module.get<ClassEnrollmentsService>(ClassEnrollmentsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a new class enrollment', async () => {
      const createClassEnrollmentDto: CreateClassEnrollmentDto = {
        classId: '1fa85f64-5717-4562-b3fc-2c963f66afa1',
        userGymId: '3fa85f64-5717-4562-b3fc-2c963f66afa3',
        status: 'ENROLLED',
      };

      mockClassEnrollmentsService.create.mockResolvedValue(mockClassEnrollment);

      const result = await controller.create(createClassEnrollmentDto);

      expect(result).toEqual(mockClassEnrollment);
      expect(service.create).toHaveBeenCalledWith(createClassEnrollmentDto);
      expect(service.create).toHaveBeenCalledTimes(1);
    });

    it('should throw BadRequestException when class does not exist', async () => {
      const createClassEnrollmentDto: CreateClassEnrollmentDto = {
        classId: 'non-existent-class-id',
        userGymId: '3fa85f64-5717-4562-b3fc-2c963f66afa3',
        status: 'ENROLLED',
      };

      mockClassEnrollmentsService.create.mockRejectedValue(
        new BadRequestException(
          'Class with ID non-existent-class-id not found',
        ),
      );

      await expect(controller.create(createClassEnrollmentDto)).rejects.toThrow(
        BadRequestException,
      );
      expect(service.create).toHaveBeenCalledWith(createClassEnrollmentDto);
    });

    it('should throw BadRequestException when user is not enrolled in any gym', async () => {
      const createClassEnrollmentDto: CreateClassEnrollmentDto = {
        classId: '1fa85f64-5717-4562-b3fc-2c963f66afa1',
        userGymId: 'non-existent-user-gym-id',
        status: 'ENROLLED',
      };

      mockClassEnrollmentsService.create.mockRejectedValue(
        new BadRequestException(
          'User with ID non-existent-user-gym-id is not enrolled in any gym',
        ),
      );

      await expect(controller.create(createClassEnrollmentDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const createClassEnrollmentDto: CreateClassEnrollmentDto = {
        classId: '1fa85f64-5717-4562-b3fc-2c963f66afa1',
        userGymId: '3fa85f64-5717-4562-b3fc-2c963f66afa3',
        status: 'ENROLLED',
      };

      mockClassEnrollmentsService.create.mockRejectedValue(
        new InternalServerErrorException('Error creating class enrollment'),
      );

      await expect(controller.create(createClassEnrollmentDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('findAll', () => {
    it('should return an array of class enrollments with pagination', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const expectedResult = {
        meta: {
          total: 25,
          page: 1,
          lastPage: 3,
        },
        data: [mockClassEnrollment],
      };

      mockClassEnrollmentsService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(paginationDto);

      expect(result).toEqual(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(paginationDto);
      expect(service.findAll).toHaveBeenCalledTimes(1);
    });

    it('should handle empty pagination query', async () => {
      const expectedResult = {
        meta: {
          total: 0,
          page: 1,
          lastPage: 0,
        },
        data: [],
      };

      mockClassEnrollmentsService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll({});

      expect(result).toEqual(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith({});
    });

    it('should return paginated results for page 2', async () => {
      const paginationDto = { page: 2, limit: 10 };
      const expectedResult = {
        meta: {
          total: 25,
          page: 2,
          lastPage: 3,
        },
        data: [mockClassEnrollment],
      };

      mockClassEnrollmentsService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(paginationDto);

      expect(result).toEqual(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(paginationDto);
    });
  });

  describe('findOne', () => {
    it('should return a single class enrollment', async () => {
      const enrollmentId = '5fa85f64-5717-4562-b3fc-2c963f66afa5';

      mockClassEnrollmentsService.findOne.mockResolvedValue(
        mockClassEnrollment,
      );

      const result = await controller.findOne(enrollmentId);

      expect(result).toEqual(mockClassEnrollment);
      expect(service.findOne).toHaveBeenCalledWith(enrollmentId);
      expect(service.findOne).toHaveBeenCalledTimes(1);
    });

    it('should throw NotFoundException when class enrollment not found', async () => {
      const enrollmentId = 'non-existent-id';

      mockClassEnrollmentsService.findOne.mockRejectedValue(
        new NotFoundException(
          `Class enrollment with ID ${enrollmentId} not found`,
        ),
      );

      await expect(controller.findOne(enrollmentId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.findOne).toHaveBeenCalledWith(enrollmentId);
    });
  });

  describe('update', () => {
    it('should update a class enrollment', async () => {
      const enrollmentId = '5fa85f64-5717-4562-b3fc-2c963f66afa5';
      const updateClassEnrollmentDto: UpdateClassEnrollmentDto = {
        status: 'ATTENDED',
      };
      const updatedEnrollment = { ...mockClassEnrollment, status: 'ATTENDED' };

      mockClassEnrollmentsService.update.mockResolvedValue(updatedEnrollment);

      const result = await controller.update(
        enrollmentId,
        updateClassEnrollmentDto,
      );

      expect(result).toEqual(updatedEnrollment);
      expect(service.update).toHaveBeenCalledWith(
        enrollmentId,
        updateClassEnrollmentDto,
      );
      expect(service.update).toHaveBeenCalledTimes(1);
    });

    it('should update enrollment status to CANCELLED', async () => {
      const enrollmentId = '5fa85f64-5717-4562-b3fc-2c963f66afa5';
      const updateClassEnrollmentDto: UpdateClassEnrollmentDto = {
        status: 'CANCELLED',
      };
      const updatedEnrollment = { ...mockClassEnrollment, status: 'CANCELLED' };

      mockClassEnrollmentsService.update.mockResolvedValue(updatedEnrollment);

      const result = await controller.update(
        enrollmentId,
        updateClassEnrollmentDto,
      );

      expect(result).toEqual(updatedEnrollment);
      expect(service.update).toHaveBeenCalledWith(
        enrollmentId,
        updateClassEnrollmentDto,
      );
    });

    it('should throw NotFoundException when class enrollment not found', async () => {
      const enrollmentId = 'non-existent-id';
      const updateClassEnrollmentDto: UpdateClassEnrollmentDto = {
        status: 'ATTENDED',
      };

      mockClassEnrollmentsService.update.mockRejectedValue(
        new NotFoundException(
          `Class enrollment with ID ${enrollmentId} not found`,
        ),
      );

      await expect(
        controller.update(enrollmentId, updateClassEnrollmentDto),
      ).rejects.toThrow(NotFoundException);
      expect(service.update).toHaveBeenCalledWith(
        enrollmentId,
        updateClassEnrollmentDto,
      );
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const enrollmentId = '5fa85f64-5717-4562-b3fc-2c963f66afa5';
      const updateClassEnrollmentDto: UpdateClassEnrollmentDto = {
        status: 'ATTENDED',
      };

      mockClassEnrollmentsService.update.mockRejectedValue(
        new InternalServerErrorException('Error updating class enrollment'),
      );

      await expect(
        controller.update(enrollmentId, updateClassEnrollmentDto),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('remove', () => {
    it('should soft delete a class enrollment', async () => {
      const enrollmentId = '5fa85f64-5717-4562-b3fc-2c963f66afa5';
      const deletedEnrollment = {
        ...mockClassEnrollment,
        isActive: false,
        isDeleted: true,
      };

      mockClassEnrollmentsService.remove.mockResolvedValue(deletedEnrollment);

      const result = await controller.remove(enrollmentId);

      expect(result).toEqual(deletedEnrollment);
      expect(service.remove).toHaveBeenCalledWith(enrollmentId);
      expect(service.remove).toHaveBeenCalledTimes(1);
    });

    it('should throw NotFoundException when class enrollment not found', async () => {
      const enrollmentId = 'non-existent-id';

      mockClassEnrollmentsService.remove.mockRejectedValue(
        new NotFoundException(
          `Class enrollment with ID ${enrollmentId} not found`,
        ),
      );

      await expect(controller.remove(enrollmentId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.remove).toHaveBeenCalledWith(enrollmentId);
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const enrollmentId = '5fa85f64-5717-4562-b3fc-2c963f66afa5';

      mockClassEnrollmentsService.remove.mockRejectedValue(
        new InternalServerErrorException('Error updating class enrollment'),
      );

      await expect(controller.remove(enrollmentId)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
