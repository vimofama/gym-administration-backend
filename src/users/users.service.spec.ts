import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';

// Mock de bcrypt
jest.mock('bcryptjs');

describe('UsersService', () => {
  let service: UsersService;
  let mockDrizzle: any;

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
    jest.clearAllMocks();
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
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);
      mockDrizzle.returning.mockResolvedValue([mockUser]);

      const result = await service.create(createUserDto);

      expect(mockDrizzle.query.users.findFirst).toHaveBeenCalled();
      expect(bcrypt.hash).toHaveBeenCalledWith('Password123!', 10);
      expect(mockDrizzle.insert).toHaveBeenCalled();
      expect(mockDrizzle.values).toHaveBeenCalledWith({
        ...createUserDto,
        password: '$2b$10$hashedPassword',
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw ConflictException if email already exists', async () => {
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);

      await expect(service.create(createUserDto)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.create(createUserDto)).rejects.toThrow(
        `User with email ${createUserDto.email} already exists`,
      );
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);
      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.create(createUserDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.create(createUserDto)).rejects.toThrow(
        'Failed to create user',
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated users', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const users = [
        mockUser,
        {
          ...mockUser,
          id: '3fa85f64-5717-4562-b3fc-2c963f66afb7',
          email: 'jane.doe@example.com',
        },
      ];

      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.users.findMany.mockResolvedValue(users);

      const result = await service.findAll(paginationDto);

      expect(result).toEqual({
        meta: {
          total: 25,
          page: 1,
          lastPage: 3,
        },
        data: users,
      });
      expect(mockDrizzle.$count).toHaveBeenCalled();
      expect(mockDrizzle.query.users.findMany).toHaveBeenCalledWith({
        limit: 10,
        offset: 0,
      });
    });

    it('should handle default pagination values', async () => {
      const paginationDto = {};
      mockDrizzle.$count.mockResolvedValue(5);
      mockDrizzle.query.users.findMany.mockResolvedValue([mockUser]);

      const result = await service.findAll(paginationDto);

      expect(result.meta.page).toBe(1);
      expect(mockDrizzle.query.users.findMany).toHaveBeenCalledWith({
        limit: 10,
        offset: 0,
      });
    });

    it('should calculate correct offset for page 2', async () => {
      const paginationDto = { page: 2, limit: 10 };
      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.users.findMany.mockResolvedValue([mockUser]);

      await service.findAll(paginationDto);

      expect(mockDrizzle.query.users.findMany).toHaveBeenCalledWith({
        limit: 10,
        offset: 10,
      });
    });
  });

  describe('findOne', () => {
    it('should return a user by id', async () => {
      const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);

      const result = await service.findOne(userId);

      expect(result).toEqual(mockUser);
      expect(mockDrizzle.query.users.findFirst).toHaveBeenCalled();
    });

    it('should throw NotFoundException when user not found', async () => {
      const userId = 'non-existent-id';
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);

      await expect(service.findOne(userId)).rejects.toThrow(NotFoundException);
      await expect(service.findOne(userId)).rejects.toThrow(
        `User with ID ${userId} not found`,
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

    it('should update a user successfully', async () => {
      const updateUserDto = { firstName: 'Johnny' };
      const updatedUser = { ...mockUser, firstName: 'Johnny' };

      mockDrizzle.returning.mockResolvedValue([updatedUser]);

      const result = await service.update(userId, updateUserDto);

      expect(result).toEqual(updatedUser);
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith(updateUserDto);
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should hash password when updating password', async () => {
      const updateUserDto = { password: 'NewPassword123!' };
      const updatedUser = {
        ...mockUser,
        password: '$2b$10$newHashedPassword',
      };

      // Mock específico para este caso
      (bcrypt.hash as jest.Mock).mockResolvedValueOnce(
        '$2b$10$newHashedPassword',
      );
      mockDrizzle.returning.mockResolvedValue([updatedUser]);

      await service.update(userId, updateUserDto);

      expect(bcrypt.hash).toHaveBeenCalledWith('NewPassword123!', 10);
      expect(mockDrizzle.set).toHaveBeenCalledWith({
        password: '$2b$10$newHashedPassword',
      });
    });

    it('should allow updating email to same email (same user)', async () => {
      const updateUserDto = { email: 'john.doe@example.com' };
      const updatedUser = { ...mockUser };

      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      mockDrizzle.returning.mockResolvedValue([updatedUser]);

      const result = await service.update(userId, updateUserDto);

      expect(result).toEqual(updatedUser);
    });

    it('should throw ConflictException when updating to existing email', async () => {
      const updateUserDto = { email: 'existing@example.com' };
      const existingUser = {
        ...mockUser,
        id: 'different-id',
        email: 'existing@example.com',
      };

      mockDrizzle.query.users.findFirst.mockResolvedValue(existingUser);

      await expect(service.update(userId, updateUserDto)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.update(userId, updateUserDto)).rejects.toThrow(
        'User with email existing@example.com already exists',
      );
    });

    it('should throw NotFoundException when user not found during update', async () => {
      const updateUserDto = { firstName: 'Updated Name' };

      mockDrizzle.returning.mockResolvedValue([]);

      await expect(service.update(userId, updateUserDto)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.update(userId, updateUserDto)).rejects.toThrow(
        `User with ID ${userId} not found`,
      );
    });

    it('should throw InternalServerErrorException on database error during update', async () => {
      const updateUserDto = { firstName: 'Updated Name' };

      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.update(userId, updateUserDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.update(userId, updateUserDto)).rejects.toThrow(
        'Failed to update user',
      );
    });
  });

  describe('remove', () => {
    it('should soft delete a user successfully', async () => {
      const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const deletedUser = { ...mockUser, isActive: false, isDeleted: true };

      mockDrizzle.returning.mockResolvedValue([deletedUser]);

      const result = await service.remove(userId);

      expect(result).toEqual(deletedUser);
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith({
        isActive: false,
        isDeleted: true,
      });
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should throw NotFoundException when user not found during remove', async () => {
      const userId = 'non-existent-id';

      mockDrizzle.returning.mockResolvedValue([]);

      await expect(service.remove(userId)).rejects.toThrow(NotFoundException);
      await expect(service.remove(userId)).rejects.toThrow(
        `User with ID ${userId} not found`,
      );
    });

    it('should throw InternalServerErrorException on database error during remove', async () => {
      const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.remove(userId)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.remove(userId)).rejects.toThrow(
        'Failed to delete user',
      );
    });
  });
});
