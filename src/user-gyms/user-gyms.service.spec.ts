import { Test, TestingModule } from '@nestjs/testing';
import { UserGymsService } from './user-gyms.service';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

describe('UserGymsService', () => {
  let service: UserGymsService;
  let mockDrizzle: any;

  const mockUser = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    email: 'john.doe@example.com',
    firstName: 'John',
    lastName: 'Doe',
    isActive: true,
    isDeleted: false,
  };

  const mockGym = {
    id: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
    name: 'CrossFit Centro',
    address: 'Calle Falsa 123',
    isActive: true,
    isDeleted: false,
  };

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
        users: {
          findFirst: jest.fn(),
        },
        gyms: {
          findFirst: jest.fn(),
        },
        userGyms: {
          findMany: jest.fn(),
          findFirst: jest.fn(),
        },
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserGymsService,
        {
          provide: DrizzleProvider,
          useValue: mockDrizzle,
        },
      ],
    }).compile();

    service = module.get<UserGymsService>(UserGymsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createUserGymDto = {
      userId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
      gymId: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
      membershipType: 'monthly',
      membershipStatus: 'ACTIVE' as const,
      startDate: new Date('2025-10-26T15:00:00.000Z'),
    };

    it('should create a user-gym relationship successfully', async () => {
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.returning.mockResolvedValue([mockUserGym]);

      const result = await service.create(createUserGymDto);

      expect(mockDrizzle.query.users.findFirst).toHaveBeenCalled();
      expect(mockDrizzle.query.gyms.findFirst).toHaveBeenCalled();
      expect(mockDrizzle.insert).toHaveBeenCalled();
      expect(mockDrizzle.values).toHaveBeenCalledWith(createUserGymDto);
      expect(result).toEqual(mockUserGym);
    });

    it('should throw BadRequestException if user does not exist', async () => {
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);

      await expect(service.create(createUserGymDto)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(createUserGymDto)).rejects.toThrow(
        `User with id ${createUserGymDto.userId} does not exist`,
      );
      expect(mockDrizzle.insert).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if gym does not exist', async () => {
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(null);

      await expect(service.create(createUserGymDto)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(createUserGymDto)).rejects.toThrow(
        `Gym with id ${createUserGymDto.gymId} does not exist`,
      );
      expect(mockDrizzle.insert).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.create(createUserGymDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.create(createUserGymDto)).rejects.toThrow(
        'Error creating userGym',
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated user-gyms', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const userGyms = [
        mockUserGym,
        {
          ...mockUserGym,
          id: '5fa85f64-5717-4562-b3fc-2c963f66afa9',
        },
      ];

      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.userGyms.findMany.mockResolvedValue(userGyms);

      const result = await service.findAll(paginationDto);

      expect(result).toEqual({
        meta: {
          total: 25,
          page: 1,
          lastPage: 3,
        },
        data: userGyms,
      });
      expect(mockDrizzle.$count).toHaveBeenCalled();
      expect(mockDrizzle.query.userGyms.findMany).toHaveBeenCalledWith({
        where: expect.anything(),
        limit: 10,
        offset: 0,
      });
    });

    it('should handle default pagination values', async () => {
      const paginationDto = {};
      mockDrizzle.$count.mockResolvedValue(5);
      mockDrizzle.query.userGyms.findMany.mockResolvedValue([mockUserGym]);

      const result = await service.findAll(paginationDto);

      expect(result.meta.page).toBe(1);
      expect(mockDrizzle.query.userGyms.findMany).toHaveBeenCalledWith({
        where: expect.anything(),
        limit: 10,
        offset: 0,
      });
    });

    it('should calculate correct offset for page 2', async () => {
      const paginationDto = { page: 2, limit: 10 };
      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.userGyms.findMany.mockResolvedValue([mockUserGym]);

      await service.findAll(paginationDto);

      expect(mockDrizzle.query.userGyms.findMany).toHaveBeenCalledWith({
        where: expect.anything(),
        limit: 10,
        offset: 10,
      });
    });
  });

  describe('findOne', () => {
    it('should return a user-gym relationship by id', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym);

      const result = await service.findOne(userGymId);

      expect(result).toEqual(mockUserGym);
      expect(mockDrizzle.query.userGyms.findFirst).toHaveBeenCalled();
    });

    it('should throw NotFoundException when user-gym not found', async () => {
      const userGymId = 'non-existent-id';
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(null);

      await expect(service.findOne(userGymId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne(userGymId)).rejects.toThrow(
        `UserGym with id ${userGymId} not found`,
      );
    });
  });

  describe('update', () => {
    const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';

    it('should update a user-gym relationship successfully', async () => {
      const updateUserGymDto = { membershipType: 'annual' };
      const updatedUserGym = { ...mockUserGym, membershipType: 'annual' };

      mockDrizzle.returning.mockResolvedValue([updatedUserGym]);

      const result = await service.update(userGymId, updateUserGymDto);

      expect(result).toEqual(updatedUserGym);
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith(updateUserGymDto);
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should throw NotFoundException when user-gym not found during update', async () => {
      const updateUserGymDto = { membershipType: 'annual' };

      mockDrizzle.returning.mockResolvedValue([]);

      await expect(
        service.update(userGymId, updateUserGymDto),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.update(userGymId, updateUserGymDto),
      ).rejects.toThrow(`UserGym with id ${userGymId} not found`);
    });

    it('should throw InternalServerErrorException on database error during update', async () => {
      const updateUserGymDto = { membershipType: 'annual' };

      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(
        service.update(userGymId, updateUserGymDto),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.update(userGymId, updateUserGymDto),
      ).rejects.toThrow('Failed to update UserGym');
    });
  });

  describe('remove', () => {
    it('should soft delete a user-gym relationship successfully', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      const deletedUserGym = {
        ...mockUserGym,
        isActive: false,
        isDeleted: true,
      };

      mockDrizzle.returning.mockResolvedValue([deletedUserGym]);

      const result = await service.remove(userGymId);

      expect(result).toEqual(deletedUserGym);
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith({
        isActive: false,
        isDeleted: true,
      });
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should throw NotFoundException when user-gym not found during remove', async () => {
      const userGymId = 'non-existent-id';

      mockDrizzle.returning.mockResolvedValue([]);

      await expect(service.remove(userGymId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.remove(userGymId)).rejects.toThrow(
        `UserGym with id ${userGymId} not found`,
      );
    });

    it('should throw InternalServerErrorException on database error during remove', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';

      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.remove(userGymId)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.remove(userGymId)).rejects.toThrow(
        'Failed to delete UserGym',
      );
    });
  });
});
