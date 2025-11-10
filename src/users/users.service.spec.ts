import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import bcrypt from 'bcryptjs';

import { DrizzleProvider } from '@/drizzle/drizzle.provider';

import { UsersService } from './users.service';

// Mock de bcrypt
jest.mock('bcryptjs');

// Mock de getUserGym
jest.mock('@/common/utils/check-gym-ownership.util', () => ({
  getUserGym: jest.fn(),
}));

// Importar el mock después de jest.mock
import * as checkGymOwnershipUtil from '@/common/utils/check-gym-ownership.util';
const mockGetUserGym = checkGymOwnershipUtil.getUserGym as jest.Mock;

describe('UsersService', () => {
  let service: UsersService;
  let mockDrizzle: any;

  const mockAuthUser = {
    id: 'admin-user-id',
    email: 'admin@example.com',
    password: '$2b$10$hashedPassword',
    firstName: 'Admin',
    lastName: 'User',
    phone: '+34123456789',
    dateOfBirth: new Date('1990-01-15T00:00:00.000Z'),
    role: 'ADMIN' as const,
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-26T15:00:00.000Z'),
    updatedAt: new Date('2025-10-26T15:00:00.000Z'),
  };

  const mockSuperAdmin = {
    ...mockAuthUser,
    id: 'super-admin-id',
    email: 'superadmin@example.com',
    role: 'SUPER_ADMIN' as const,
  };

  const mockAuthUserGym = {
    id: 'user-gym-id',
    userId: 'admin-user-id',
    gymId: 'gym-id-1',
    membershipType: 'monthly',
    membershipStatus: 'ACTIVE' as const,
    startDate: new Date('2025-10-01T00:00:00.000Z'),
    endDate: null,
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-01T00:00:00.000Z'),
    updatedAt: new Date('2025-10-01T00:00:00.000Z'),
  };

  const mockUser = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    email: 'john.doe@example.com',
    password: '$2b$10$hashedPassword',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+34123456789',
    dateOfBirth: new Date('1990-01-15T00:00:00.000Z'),
    role: 'MEMBER',
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-26T15:00:00.000Z'),
    updatedAt: new Date('2025-10-26T15:00:00.000Z'),
  };

  // Versión sin password para las respuestas sanitizadas
  const mockUserWithoutPassword = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    email: 'john.doe@example.com',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+34123456789',
    dateOfBirth: new Date('1990-01-15T00:00:00.000Z'),
    role: 'MEMBER',
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-26T15:00:00.000Z'),
    updatedAt: new Date('2025-10-26T15:00:00.000Z'),
  };

  const mockUserGym = {
    id: 'target-user-gym-id',
    userId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    gymId: 'gym-id-1', // Same gym as admin
    membershipType: 'monthly',
    membershipStatus: 'ACTIVE' as const,
    startDate: new Date('2025-10-01T00:00:00.000Z'),
    endDate: null,
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-01T00:00:00.000Z'),
    updatedAt: new Date('2025-10-01T00:00:00.000Z'),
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
          findMany: jest.fn(),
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
        UsersService,
        {
          provide: DrizzleProvider,
          useValue: mockDrizzle,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);

    // Mock de bcrypt
    (bcrypt.hash as jest.Mock) = jest
      .fn()
      .mockResolvedValue('$2b$10$hashedPassword');
  });

  afterEach(() => {
    jest.clearAllMocks(); // Solo limpia los contadores, no los mocks
  });

  describe('create', () => {
    const createUserDto = {
      email: 'john.doe@example.com',
      password: 'Password123!',
      firstName: 'John',
      lastName: 'Doe',
      phone: '+34123456789',
      dateOfBirth: new Date('1990-01-15T00:00:00.000Z'),
      role: 'MEMBER' as const,
    };

    it('should create a user successfully', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);
      mockDrizzle.returning.mockResolvedValue([mockUser]);

      const result = await service.create(createUserDto, mockAuthUser);

      expect(mockDrizzle.query.users.findFirst).toHaveBeenCalled();
      expect(bcrypt.hash).toHaveBeenCalledWith('Password123!', 10);
      expect(mockDrizzle.insert).toHaveBeenCalled();
      expect(mockDrizzle.values).toHaveBeenCalledWith({
        ...createUserDto,
        password: '$2b$10$hashedPassword',
      });
      expect(result).toEqual(mockUserWithoutPassword); // Sin password
    });

    it('should allow SUPER_ADMIN to create users', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);
      mockDrizzle.returning.mockResolvedValue([mockUser]);

      const result = await service.create(createUserDto, mockSuperAdmin);

      expect(result).toEqual(mockUserWithoutPassword); // Sin password
    });

    it('should throw ConflictException if email already exists', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);

      await expect(service.create(createUserDto, mockAuthUser)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.create(createUserDto, mockAuthUser)).rejects.toThrow(
        `User with email ${createUserDto.email} already exists`,
      );
    });

    it('should throw BadRequestException if ADMIN tries to create SUPER_ADMIN', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);

      const superAdminDto = { ...createUserDto, role: 'SUPER_ADMIN' as const };

      await expect(service.create(superAdminDto, mockAuthUser)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(superAdminDto, mockAuthUser)).rejects.toThrow(
        'ADMIN users cannot create SUPER_ADMIN users',
      );
    });

    it('should throw BadRequestException if ADMIN tries to create another ADMIN', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);

      const adminDto = { ...createUserDto, role: 'ADMIN' as const };

      await expect(service.create(adminDto, mockAuthUser)).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.create(adminDto, mockAuthUser)).rejects.toThrow(
        'ADMIN users cannot create other ADMIN users',
      );
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);
      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.create(createUserDto, mockAuthUser)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.create(createUserDto, mockAuthUser)).rejects.toThrow(
        'Failed to create user',
      );
    });
  });

  describe('findAll', () => {
    it('should return filtered users for ADMIN (only from their gym)', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const users = [mockUser];
      const userGyms = [mockUserGym];

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findMany.mockResolvedValue(userGyms);
      mockDrizzle.query.users.findMany.mockResolvedValue(users);

      const result = await service.findAll(paginationDto, mockAuthUser);

      expect(mockGetUserGym).toHaveBeenCalledWith(mockDrizzle, mockAuthUser.id);
      expect(result).toEqual({
        meta: {
          total: 1,
          page: 1,
          lastPage: 1,
        },
        data: [mockUserWithoutPassword], // Sin password
      });
    });

    it('should return all users for SUPER_ADMIN', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const users = [
        mockUser,
        {
          ...mockUser,
          id: '3fa85f64-5717-4562-b3fc-2c963f66afb7',
          email: 'jane.doe@example.com',
        },
      ];

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.users.findMany.mockResolvedValue(users);

      const result = await service.findAll(paginationDto, mockSuperAdmin);

      expect(result).toEqual({
        meta: {
          total: 25,
          page: 1,
          lastPage: 3,
        },
        data: [
          mockUserWithoutPassword,
          {
            ...mockUserWithoutPassword,
            id: '3fa85f64-5717-4562-b3fc-2c963f66afb7',
            email: 'jane.doe@example.com',
          },
        ], // Sin passwords
      });
      expect(mockDrizzle.$count).toHaveBeenCalled();
      expect(mockDrizzle.query.users.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 10,
          offset: 0,
        }),
      );
    });

    it('should throw ForbiddenException if user does not have active gym membership', async () => {
      const paginationDto = { page: 1, limit: 10 };
      mockGetUserGym.mockResolvedValue(null);

      await expect(
        service.findAll(paginationDto, mockAuthUser),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.findAll(paginationDto, mockAuthUser),
      ).rejects.toThrow('You must be assigned to a gym to view users'); // Mensaje correcto
    });

    it('should return empty data when gym has no users', async () => {
      const paginationDto = { page: 1, limit: 10 };

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.userGyms.findMany.mockResolvedValue([]);

      const result = await service.findAll(paginationDto, mockAuthUser);

      expect(result).toEqual({
        meta: {
          total: 0,
          page: 1,
          lastPage: 0,
        },
        data: [],
      });
    });
  });

  describe('findOne', () => {
    const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

    it('should return a user by id for user from same gym', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym);

      const result = await service.findOne(userId, mockAuthUser);

      expect(mockGetUserGym).toHaveBeenCalledWith(mockDrizzle, mockAuthUser.id);
      expect(result).toEqual(mockUserWithoutPassword); // Sin password
      expect(mockDrizzle.query.users.findFirst).toHaveBeenCalled();
    });

    it('should allow SUPER_ADMIN to view any user', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);

      const result = await service.findOne(userId, mockSuperAdmin);

      expect(result).toEqual(mockUserWithoutPassword); // Sin password
    });

    it('should throw ForbiddenException if user does not have active gym membership', async () => {
      mockGetUserGym.mockResolvedValue(null);
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser); // User existe

      await expect(service.findOne(userId, mockAuthUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.findOne(userId, mockAuthUser)).rejects.toThrow(
        'You must be assigned to a gym to view users', // Mensaje correcto
      );
    });

    it('should throw ForbiddenException if non-SUPER_ADMIN tries to view user from different gym', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(null); // User not in same gym

      await expect(service.findOne(userId, mockAuthUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.findOne(userId, mockAuthUser)).rejects.toThrow(
        'You can only view users from your own gym',
      );
    });

    it('should throw NotFoundException when user not found', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);

      await expect(service.findOne(userId, mockAuthUser)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.findOne(userId, mockAuthUser)).rejects.toThrow(
        `User with ID ${userId} not found`,
      );
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(service.findOne(userId, mockAuthUser)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.findOne(userId, mockAuthUser)).rejects.toThrow(
        'Failed to find user',
      );
    });
  });

  describe('findByEmail', () => {
    it('should return a user by email', async () => {
      const email = 'john.doe@example.com';
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);

      const result = await service.findByEmail(email);

      expect(result).toEqual(mockUser);
      expect(mockDrizzle.query.users.findFirst).toHaveBeenCalled();
    });

    it('should return undefined when user not found', async () => {
      const email = 'nonexistent@example.com';
      mockDrizzle.query.users.findFirst.mockResolvedValue(undefined);

      const result = await service.findByEmail(email);

      expect(result).toBeUndefined();
    });
  });

  describe('update', () => {
    const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

    it('should update a user successfully for same gym', async () => {
      const updateUserDto = { firstName: 'Johnny' };
      const updatedUser = { ...mockUser, firstName: 'Johnny' };

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValueOnce(mockUser); // User exists check
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym); // Ownership check
      mockDrizzle.returning.mockResolvedValue([updatedUser]);

      const result = await service.update(userId, updateUserDto, mockAuthUser);

      expect(mockGetUserGym).toHaveBeenCalledWith(mockDrizzle, mockAuthUser.id);
      expect(result).toEqual({
        ...mockUserWithoutPassword,
        firstName: 'Johnny',
      }); // Sin password
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith(updateUserDto);
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should allow SUPER_ADMIN to update any user', async () => {
      const updateUserDto = { firstName: 'Johnny' };
      const updatedUser = { ...mockUser, firstName: 'Johnny' };

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValueOnce(mockUser);
      mockDrizzle.returning.mockResolvedValue([updatedUser]);

      const result = await service.update(
        userId,
        updateUserDto,
        mockSuperAdmin,
      );

      expect(result).toEqual({
        ...mockUserWithoutPassword,
        firstName: 'Johnny',
      }); // Sin password
    });

    it('should hash password when updating password', async () => {
      const updateUserDto = { password: 'NewPassword123!' };
      const updatedUser = {
        ...mockUser,
        password: '$2b$10$newHashedPassword',
      };

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValueOnce(mockUser);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym);
      (bcrypt.hash as jest.Mock).mockResolvedValueOnce(
        '$2b$10$newHashedPassword',
      );
      mockDrizzle.returning.mockResolvedValue([updatedUser]);

      await service.update(userId, updateUserDto, mockAuthUser);

      expect(bcrypt.hash).toHaveBeenCalledWith('NewPassword123!', 10);
      expect(mockDrizzle.set).toHaveBeenCalledWith({
        password: '$2b$10$newHashedPassword',
      });
    });

    it('should allow updating email to same email (same user)', async () => {
      const updateUserDto = { email: 'john.doe@example.com' };
      const updatedUser = { ...mockUser };

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValueOnce(mockUser); // User exists
      mockDrizzle.query.users.findFirst.mockResolvedValueOnce(mockUser); // Email check returns same user
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym);
      mockDrizzle.returning.mockResolvedValue([updatedUser]);

      const result = await service.update(userId, updateUserDto, mockAuthUser);

      expect(result).toEqual(mockUserWithoutPassword); // Sin password
    });

    it('should throw ForbiddenException if user does not have active gym membership', async () => {
      const updateUserDto = { firstName: 'Updated' };

      mockGetUserGym.mockResolvedValue(null);
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser); // User existe

      await expect(
        service.update(userId, updateUserDto, mockAuthUser),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.update(userId, updateUserDto, mockAuthUser),
      ).rejects.toThrow('You must be assigned to a gym to update users'); // Mensaje correcto
    });

    it('should throw ForbiddenException if non-SUPER_ADMIN tries to update user from different gym', async () => {
      const updateUserDto = { firstName: 'Updated' };

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      // Configure findFirst to return the user on the first call (user exists check)
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      // Configure userGyms to return null (user not in same gym)
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(null);

      await expect(
        service.update(userId, updateUserDto, mockAuthUser),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw ConflictException when updating to existing email', async () => {
      const updateUserDto = { email: 'existing@example.com' };
      const existingUser = {
        ...mockUser,
        id: 'different-id',
        email: 'existing@example.com',
      };

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      // First call returns mockUser (user exists), second call returns existing user with different ID
      mockDrizzle.query.users.findFirst
        .mockResolvedValueOnce(mockUser)
        .mockResolvedValueOnce(existingUser);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym);

      await expect(
        service.update(userId, updateUserDto, mockAuthUser),
      ).rejects.toThrow(ConflictException);
    });

    it('should throw NotFoundException when user not found during update', async () => {
      const updateUserDto = { firstName: 'Updated Name' };

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValueOnce(null); // User doesn't exist

      await expect(
        service.update(userId, updateUserDto, mockAuthUser),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.update(userId, updateUserDto, mockAuthUser),
      ).rejects.toThrow(`User with ID ${userId} not found`);
    });

    it('should throw InternalServerErrorException on database error during update', async () => {
      const updateUserDto = { firstName: 'Updated Name' };

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(
        service.update(userId, updateUserDto, mockAuthUser),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.update(userId, updateUserDto, mockAuthUser),
      ).rejects.toThrow('Failed to update user');
    });
  });

  describe('remove', () => {
    const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

    it('should soft delete a user successfully for same gym', async () => {
      const deletedUser = { ...mockUser, isActive: false, isDeleted: true };

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValueOnce(mockUser); // User exists
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(mockUserGym); // Ownership check
      mockDrizzle.returning.mockResolvedValue([deletedUser]);

      const result = await service.remove(userId, mockAuthUser);

      expect(mockGetUserGym).toHaveBeenCalledWith(mockDrizzle, mockAuthUser.id);
      expect(result).toEqual({
        message: `User ${mockUser.email} deleted successfully`,
      });
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith({
        isActive: false,
        isDeleted: true,
      });
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should allow SUPER_ADMIN to delete any user', async () => {
      const deletedUser = { ...mockUser, isActive: false, isDeleted: true };

      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValueOnce(mockUser);
      mockDrizzle.returning.mockResolvedValue([deletedUser]);

      const result = await service.remove(userId, mockSuperAdmin);

      expect(result).toEqual({
        message: `User ${mockUser.email} deleted successfully`,
      });
    });

    it('should throw ForbiddenException if user does not have active gym membership', async () => {
      mockGetUserGym.mockResolvedValue(null);
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser); // User existe (sin Once para ambas llamadas)

      await expect(service.remove(userId, mockAuthUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.remove(userId, mockAuthUser)).rejects.toThrow(
        'You must be assigned to a gym to delete users',
      );
    });

    it('should throw ForbiddenException if non-SUPER_ADMIN tries to delete user from different gym', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValueOnce(mockUser);
      mockDrizzle.query.userGyms.findFirst.mockResolvedValue(null); // User not in same gym

      await expect(service.remove(userId, mockAuthUser)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException when user not found during remove', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockResolvedValueOnce(null); // User doesn't exist

      await expect(service.remove(userId, mockAuthUser)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.remove(userId, mockAuthUser)).rejects.toThrow(
        `User with ID ${userId} not found`,
      );
    });

    it('should throw InternalServerErrorException on database error during remove', async () => {
      mockGetUserGym.mockResolvedValue(mockAuthUserGym);
      mockDrizzle.query.users.findFirst.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(service.remove(userId, mockAuthUser)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.remove(userId, mockAuthUser)).rejects.toThrow(
        'Failed to delete user',
      );
    });
  });
});
