import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import * as checkGymOwnershipUtil from '@/common/utils/check-gym-ownership.util';

import { UserGymsService } from './user-gyms.service';

describe('UserGymsService', () => {
  let service: UserGymsService;
  let mockDrizzle: any;

  const mockAuthUser = {
    id: '1fa85f64-5717-4562-b3fc-2c963f66afa1',
    email: 'admin@example.com',
    password: 'hashedPassword123',
    firstName: 'Admin',
    lastName: 'User',
    role: 'ADMIN' as const,
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-01-01T00:00:00.000Z'),
  };

  const mockSuperAdmin = {
    id: '2fa85f64-5717-4562-b3fc-2c963f66afa2',
    email: 'superadmin@example.com',
    password: 'hashedPassword123',
    firstName: 'Super',
    lastName: 'Admin',
    role: 'SUPER_ADMIN' as const,
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-01-01T00:00:00.000Z'),
  };

  const mockAuthUserGym = {
    id: '8fa85f64-5717-4562-b3fc-2c963f66afa8',
    userId: '1fa85f64-5717-4562-b3fc-2c963f66afa1',
    gymId: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
    membershipType: 'monthly',
    membershipStatus: 'ACTIVE' as const,
    startDate: new Date('2025-01-01T00:00:00.000Z'),
    endDate: new Date('2026-01-01T00:00:00.000Z'),
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-01-01T00:00:00.000Z'),
  };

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
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.returning.mockResolvedValue([mockUserGym]);

      const result = await service.create(createUserGymDto, mockAuthUser);

      expect(checkGymOwnershipUtil.getUserGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockAuthUser.id,
      );
      expect(mockDrizzle.query.users.findFirst).toHaveBeenCalled();
      expect(mockDrizzle.query.gyms.findFirst).toHaveBeenCalled();
      expect(mockDrizzle.insert).toHaveBeenCalled();
      expect(mockDrizzle.values).toHaveBeenCalledWith(createUserGymDto);
      expect(result).toEqual(mockUserGym);
    });

    it('should allow SUPER_ADMIN to create user-gym for any gym', async () => {
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue({
        ...mockAuthUserGym,
        gymId: 'different-gym-id',
      });
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.returning.mockResolvedValue([mockUserGym]);

      const result = await service.create(createUserGymDto, mockSuperAdmin);

      expect(result).toEqual(mockUserGym);
      expect(mockDrizzle.insert).toHaveBeenCalled();
    });

    it('should throw ForbiddenException if user does not have active gym membership', async () => {
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue(null);

      await expect(
        service.create(createUserGymDto, mockAuthUser),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.create(createUserGymDto, mockAuthUser),
      ).rejects.toThrow(
        'You must be assigned to a gym to create user-gym relationships',
      );
      expect(mockDrizzle.insert).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException if non-SUPER_ADMIN tries to assign to different gym', async () => {
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue({
        ...mockAuthUserGym,
        gymId: 'different-gym-id',
      });

      await expect(
        service.create(createUserGymDto, mockAuthUser),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.create(createUserGymDto, mockAuthUser),
      ).rejects.toThrow('You can only assign users to your own gym');
      expect(mockDrizzle.insert).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if user does not exist', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);

      await expect(
        service.create(createUserGymDto, mockAuthUser),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.create(createUserGymDto, mockAuthUser),
      ).rejects.toThrow(
        `User with id ${createUserGymDto.userId} does not exist`,
      );
      expect(mockDrizzle.insert).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException if gym does not exist', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(null);

      await expect(
        service.create(createUserGymDto, mockAuthUser),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.create(createUserGymDto, mockAuthUser),
      ).rejects.toThrow(`Gym with id ${createUserGymDto.gymId} does not exist`);
      expect(mockDrizzle.insert).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on database error', async () => {
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);
      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(
        service.create(createUserGymDto, mockAuthUser),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.create(createUserGymDto, mockAuthUser),
      ).rejects.toThrow('Error creating userGym');
    });
  });

  describe('findAll', () => {
    it('should return paginated user-gyms filtered by ADMIN gym', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const userGyms = [
        mockUserGym,
        {
          ...mockUserGym,
          id: '5fa85f64-5717-4562-b3fc-2c963f66afa9',
        },
      ];

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.userGyms.findMany.mockResolvedValue(userGyms);

      const result = await service.findAll(paginationDto, mockAuthUser);

      expect(checkGymOwnershipUtil.getUserGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockAuthUser.id,
      );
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

    it('should allow SUPER_ADMIN to view all user-gyms', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const userGyms = [mockUserGym];

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.$count.mockResolvedValue(50);
      mockDrizzle.query.userGyms.findMany.mockResolvedValue(userGyms);

      const result = await service.findAll(paginationDto, mockSuperAdmin);

      expect(result.meta.total).toBe(50);
      expect(mockDrizzle.query.userGyms.findMany).toHaveBeenCalled();
    });

    it('should throw ForbiddenException if user does not have active gym membership', async () => {
      const paginationDto = { page: 1, limit: 10 };
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue(null);

      await expect(
        service.findAll(paginationDto, mockAuthUser),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.findAll(paginationDto, mockAuthUser),
      ).rejects.toThrow(
        'You must be assigned to a gym to view user-gym relationships',
      );
    });

    it('should handle default pagination values', async () => {
      const paginationDto = {};
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.$count.mockResolvedValue(5);
      mockDrizzle.query.userGyms.findMany.mockResolvedValue([mockUserGym]);

      const result = await service.findAll(paginationDto, mockAuthUser);

      expect(result.meta.page).toBe(1);
      expect(mockDrizzle.query.userGyms.findMany).toHaveBeenCalledWith({
        where: expect.anything(),
        limit: 10,
        offset: 0,
      });
    });

    it('should calculate correct offset for page 2', async () => {
      const paginationDto = { page: 2, limit: 10 };
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.userGyms.findMany.mockResolvedValue([mockUserGym]);

      await service.findAll(paginationDto, mockAuthUser);

      expect(mockDrizzle.query.userGyms.findMany).toHaveBeenCalledWith({
        where: expect.anything(),
        limit: 10,
        offset: 10,
      });
    });
  });

  describe('findOne', () => {
    it('should return a user-gym relationship by id for user from same gym', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym);

      const result = await service.findOne(userGymId, mockAuthUser);

      expect(checkGymOwnershipUtil.getUserGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockAuthUser.id,
      );
      expect(result).toEqual(mockUserGym);
      expect(mockDrizzle.query.userGyms.findFirst).toHaveBeenCalled();
    });

    it('should allow SUPER_ADMIN to view any user-gym', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      const differentGymUserGym = { ...mockUserGym, gymId: 'different-gym-id' };

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(
        differentGymUserGym,
      );

      const result = await service.findOne(userGymId, mockSuperAdmin);

      expect(result).toEqual(differentGymUserGym);
    });

    it('should throw ForbiddenException if user does not have active gym membership', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue(null);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym); // UserGym existe

      await expect(service.findOne(userGymId, mockAuthUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.findOne(userGymId, mockAuthUser)).rejects.toThrow(
        'You must be assigned to a gym to view user-gym relationships',
      );
    });

    it('should throw ForbiddenException if non-SUPER_ADMIN tries to view user-gym from different gym', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      const differentGymUserGym = { ...mockUserGym, gymId: 'different-gym-id' };

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(
        differentGymUserGym,
      );

      await expect(service.findOne(userGymId, mockAuthUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.findOne(userGymId, mockAuthUser)).rejects.toThrow(
        'You can only view user-gym relationships from your own gym',
      );
    });

    it('should throw NotFoundException when user-gym not found', async () => {
      const userGymId = 'non-existent-id';
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(null);

      await expect(service.findOne(userGymId, mockAuthUser)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne(userGymId, mockAuthUser)).rejects.toThrow(
        `UserGym with id ${userGymId} not found`,
      );
    });

    it('should throw InternalServerErrorException on unexpected error', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(service.findOne(userGymId, mockAuthUser)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.findOne(userGymId, mockAuthUser)).rejects.toThrow(
        'Failed to find UserGym',
      );
    });
  });

  describe('update', () => {
    const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';

    it('should update a user-gym relationship successfully', async () => {
      const updateUserGymDto = { membershipType: 'annual' };
      const updatedUserGym = { ...mockUserGym, membershipType: 'annual' };

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym);
      mockDrizzle.returning.mockResolvedValue([updatedUserGym]);

      const result = await service.update(
        userGymId,
        updateUserGymDto,
        mockAuthUser,
      );

      expect(checkGymOwnershipUtil.getUserGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockAuthUser.id,
      );
      expect(result).toEqual(updatedUserGym);
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith(updateUserGymDto);
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should allow SUPER_ADMIN to update any user-gym', async () => {
      const updateUserGymDto = { membershipType: 'annual' };
      const differentGymUserGym = { ...mockUserGym, gymId: 'different-gym-id' };
      const updatedUserGym = {
        ...differentGymUserGym,
        membershipType: 'annual',
      };

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(
        differentGymUserGym,
      );
      mockDrizzle.returning.mockResolvedValue([updatedUserGym]);

      const result = await service.update(
        userGymId,
        updateUserGymDto,
        mockSuperAdmin,
      );

      expect(result).toEqual(updatedUserGym);
    });

    it('should throw ForbiddenException if user does not have active gym membership', async () => {
      const updateUserGymDto = { membershipType: 'annual' };
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue(null);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym); // UserGym existe

      await expect(
        service.update(userGymId, updateUserGymDto, mockAuthUser),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.update(userGymId, updateUserGymDto, mockAuthUser),
      ).rejects.toThrow(
        'You must be assigned to a gym to update user-gym relationships',
      );
    });

    it('should throw ForbiddenException if non-SUPER_ADMIN tries to update user-gym from different gym', async () => {
      const updateUserGymDto = { membershipType: 'annual' };
      const differentGymUserGym = { ...mockUserGym, gymId: 'different-gym-id' };

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(
        differentGymUserGym,
      );

      await expect(
        service.update(userGymId, updateUserGymDto, mockAuthUser),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.update(userGymId, updateUserGymDto, mockAuthUser),
      ).rejects.toThrow(
        'You can only update user-gym relationships from your own gym',
      );
    });

    it('should throw NotFoundException when user-gym not found during update', async () => {
      const updateUserGymDto = { membershipType: 'annual' };

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(null);

      await expect(
        service.update(userGymId, updateUserGymDto, mockAuthUser),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.update(userGymId, updateUserGymDto, mockAuthUser),
      ).rejects.toThrow(`UserGym with id ${userGymId} not found`);
    });

    it('should throw InternalServerErrorException on database error during update', async () => {
      const updateUserGymDto = { membershipType: 'annual' };

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(
        service.update(userGymId, updateUserGymDto, mockAuthUser),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.update(userGymId, updateUserGymDto, mockAuthUser),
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

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym);
      mockDrizzle.returning.mockResolvedValue([deletedUserGym]);

      const result = await service.remove(userGymId, mockAuthUser);

      expect(checkGymOwnershipUtil.getUserGym).toHaveBeenCalledWith(
        mockDrizzle,
        mockAuthUser.id,
      );
      expect(result).toEqual(deletedUserGym);
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith({
        isActive: false,
        isDeleted: true,
      });
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should allow SUPER_ADMIN to delete any user-gym', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      const differentGymUserGym = { ...mockUserGym, gymId: 'different-gym-id' };
      const deletedUserGym = {
        ...differentGymUserGym,
        isActive: false,
        isDeleted: true,
      };

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(
        differentGymUserGym,
      );
      mockDrizzle.returning.mockResolvedValue([deletedUserGym]);

      const result = await service.remove(userGymId, mockSuperAdmin);

      expect(result).toEqual(deletedUserGym);
    });

    it('should throw ForbiddenException if user does not have active gym membership', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      jest.spyOn(checkGymOwnershipUtil, 'getUserGym').mockResolvedValue(null);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym); // UserGym existe

      await expect(service.remove(userGymId, mockAuthUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.remove(userGymId, mockAuthUser)).rejects.toThrow(
        'You must be assigned to a gym to remove user-gym relationships',
      );
    });

    it('should throw ForbiddenException if non-SUPER_ADMIN tries to delete user-gym from different gym', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
      const differentGymUserGym = { ...mockUserGym, gymId: 'different-gym-id' };

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(
        differentGymUserGym,
      );

      await expect(service.remove(userGymId, mockAuthUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.remove(userGymId, mockAuthUser)).rejects.toThrow(
        'You can only remove user-gym relationships from your own gym',
      );
    });

    it('should throw NotFoundException when user-gym not found during remove', async () => {
      const userGymId = 'non-existent-id';

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(null);

      await expect(service.remove(userGymId, mockAuthUser)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.remove(userGymId, mockAuthUser)).rejects.toThrow(
        `UserGym with id ${userGymId} not found`,
      );
    });

    it('should throw InternalServerErrorException on database error during remove', async () => {
      const userGymId = '5fa85f64-5717-4562-b3fc-2c963f66afa8';

      jest
        .spyOn(checkGymOwnershipUtil, 'getUserGym')
        .mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findFirst.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(service.remove(userGymId, mockAuthUser)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.remove(userGymId, mockAuthUser)).rejects.toThrow(
        'Failed to delete UserGym',
      );
    });
  });
});
