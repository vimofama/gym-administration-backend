import { Test, TestingModule } from '@nestjs/testing';
import { UserGymsController } from './user-gyms.controller';
import { UserGymsService } from './user-gyms.service';
import { CreateUserGymDto } from './dto/create-user-gym.dto';
import { UpdateUserGymDto } from './dto/update-user-gym.dto';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

describe('UserGymsController', () => {
  let controller: UserGymsController;
  let service: UserGymsService;

  const mockUserGym = {
    id: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
    userId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    gymId: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
    membershipType: 'monthly',
    membershipStatus: 'ACTIVE',
    startDate: new Date('2025-10-26T15:00:00.000Z'),
    endDate: new Date('2026-10-26T15:00:00.000Z'),
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-26T15:00:00.000Z'),
    updatedAt: new Date('2025-10-26T15:00:00.000Z'),
  };

  const mockUserGymsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserGymsController],
      providers: [
        {
          provide: UserGymsService,
          useValue: mockUserGymsService,
        },
      ],
    }).compile();

    controller = module.get<UserGymsController>(UserGymsController);
    service = module.get<UserGymsService>(UserGymsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new user-gym relationship', async () => {
      const createUserGymDto: CreateUserGymDto = {
        userId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        gymId: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
        membershipType: 'monthly',
        membershipStatus: 'ACTIVE',
        startDate: new Date('2025-10-26T15:00:00.000Z'),
      };

      mockUserGymsService.create.mockResolvedValue(mockUserGym);

      const result = await controller.create(createUserGymDto);

      expect(result).toEqual(mockUserGym);
      expect(service.create).toHaveBeenCalledWith(createUserGymDto);
      expect(service.create).toHaveBeenCalledTimes(1);
    });

    it('should throw BadRequestException when user does not exist', async () => {
      const createUserGymDto: CreateUserGymDto = {
        userId: 'non-existent-user-id',
        gymId: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
        membershipType: 'monthly',
      };

      mockUserGymsService.create.mockRejectedValue(
        new BadRequestException(
          'User with id non-existent-user-id does not exist',
        ),
      );

      await expect(controller.create(createUserGymDto)).rejects.toThrow(
        BadRequestException,
      );
      expect(service.create).toHaveBeenCalledWith(createUserGymDto);
    });

    it('should throw BadRequestException when gym does not exist', async () => {
      const createUserGymDto: CreateUserGymDto = {
        userId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        gymId: 'non-existent-gym-id',
        membershipType: 'monthly',
      };

      mockUserGymsService.create.mockRejectedValue(
        new BadRequestException(
          'Gym with id non-existent-gym-id does not exist',
        ),
      );

      await expect(controller.create(createUserGymDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const createUserGymDto: CreateUserGymDto = {
        userId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        gymId: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
        membershipType: 'monthly',
      };

      mockUserGymsService.create.mockRejectedValue(
        new InternalServerErrorException('Error creating userGym'),
      );

      await expect(controller.create(createUserGymDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('findAll', () => {
    it('should return an array of user-gyms with pagination', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const expectedResult = {
        meta: {
          total: 25,
          page: 1,
          lastPage: 3,
        },
        data: [mockUserGym],
      };

      mockUserGymsService.findAll.mockResolvedValue(expectedResult);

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

      mockUserGymsService.findAll.mockResolvedValue(expectedResult);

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
        data: [mockUserGym],
      };

      mockUserGymsService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(paginationDto);

      expect(result).toEqual(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(paginationDto);
    });
  });

  describe('findOne', () => {
    it('should return a single user-gym relationship', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';

      mockUserGymsService.findOne.mockResolvedValue(mockUserGym);

      const result = await controller.findOne(userGymId);

      expect(result).toEqual(mockUserGym);
      expect(service.findOne).toHaveBeenCalledWith(userGymId);
      expect(service.findOne).toHaveBeenCalledTimes(1);
    });

    it('should throw NotFoundException when user-gym not found', async () => {
      const userGymId = 'non-existent-id';

      mockUserGymsService.findOne.mockRejectedValue(
        new NotFoundException(`UserGym with id ${userGymId} not found`),
      );

      await expect(controller.findOne(userGymId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.findOne).toHaveBeenCalledWith(userGymId);
    });
  });

  describe('update', () => {
    it('should update a user-gym relationship', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      const updateUserGymDto: UpdateUserGymDto = {
        membershipType: 'annual',
      };
      const updatedUserGym = { ...mockUserGym, membershipType: 'annual' };

      mockUserGymsService.update.mockResolvedValue(updatedUserGym);

      const result = await controller.update(userGymId, updateUserGymDto);

      expect(result).toEqual(updatedUserGym);
      expect(service.update).toHaveBeenCalledWith(userGymId, updateUserGymDto);
      expect(service.update).toHaveBeenCalledTimes(1);
    });

    it('should update membership type to DAILY', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      const updateUserGymDto: UpdateUserGymDto = {
        membershipType: 'daily',
      };
      const updatedUserGym = { ...mockUserGym, membershipType: 'daily' };

      mockUserGymsService.update.mockResolvedValue(updatedUserGym);

      const result = await controller.update(userGymId, updateUserGymDto);

      expect(result).toEqual(updatedUserGym);
      expect(service.update).toHaveBeenCalledWith(userGymId, updateUserGymDto);
    });

    it('should throw NotFoundException when user-gym not found', async () => {
      const userGymId = 'non-existent-id';
      const updateUserGymDto: UpdateUserGymDto = {
        membershipType: 'annual',
      };

      mockUserGymsService.update.mockRejectedValue(
        new NotFoundException(`UserGym with id ${userGymId} not found`),
      );

      await expect(
        controller.update(userGymId, updateUserGymDto),
      ).rejects.toThrow(NotFoundException);
      expect(service.update).toHaveBeenCalledWith(userGymId, updateUserGymDto);
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      const updateUserGymDto: UpdateUserGymDto = {
        membershipType: 'annual',
      };

      mockUserGymsService.update.mockRejectedValue(
        new InternalServerErrorException('Failed to update UserGym'),
      );

      await expect(
        controller.update(userGymId, updateUserGymDto),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('remove', () => {
    it('should soft delete a user-gym relationship', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      const deletedUserGym = {
        ...mockUserGym,
        isActive: false,
        isDeleted: true,
      };

      mockUserGymsService.remove.mockResolvedValue(deletedUserGym);

      const result = await controller.remove(userGymId);

      expect(result).toEqual(deletedUserGym);
      expect(service.remove).toHaveBeenCalledWith(userGymId);
      expect(service.remove).toHaveBeenCalledTimes(1);
    });

    it('should throw NotFoundException when user-gym not found', async () => {
      const userGymId = 'non-existent-id';

      mockUserGymsService.remove.mockRejectedValue(
        new NotFoundException(`UserGym with id ${userGymId} not found`),
      );

      await expect(controller.remove(userGymId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.remove).toHaveBeenCalledWith(userGymId);
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';

      mockUserGymsService.remove.mockRejectedValue(
        new InternalServerErrorException('Failed to delete UserGym'),
      );

      await expect(controller.remove(userGymId)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
