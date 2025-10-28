import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

describe('UsersController', () => {
  let controller: UsersController;
  let service: UsersService;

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

  const mockUsersService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    findByEmail: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a new user', async () => {
      const createUserDto: CreateUserDto = {
        email: 'john.doe@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
        phone: '+34123456789',
        dateOfBirth: new Date('1990-01-15T00:00:00.000Z'),
        role: 'MEMBER',
      };

      mockUsersService.create.mockResolvedValue(mockUser);

      const result = await controller.create(createUserDto);

      expect(result).toEqual(mockUser);
      expect(service.create).toHaveBeenCalledWith(createUserDto);
      expect(service.create).toHaveBeenCalledTimes(1);
    });

    it('should throw ConflictException when email already exists', async () => {
      const createUserDto: CreateUserDto = {
        email: 'john.doe@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
        phone: '+34123456789',
        dateOfBirth: new Date('1990-01-15T00:00:00.000Z'),
        role: 'MEMBER',
      };

      mockUsersService.create.mockRejectedValue(
        new ConflictException(
          'User with email john.doe@example.com already exists',
        ),
      );

      await expect(controller.create(createUserDto)).rejects.toThrow(
        ConflictException,
      );
      expect(service.create).toHaveBeenCalledWith(createUserDto);
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const createUserDto: CreateUserDto = {
        email: 'john.doe@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
        phone: '+34123456789',
        dateOfBirth: new Date('1990-01-15T00:00:00.000Z'),
        role: 'MEMBER',
      };

      mockUsersService.create.mockRejectedValue(
        new InternalServerErrorException('Failed to create user'),
      );

      await expect(controller.create(createUserDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('findAll', () => {
    it('should return an array of users with pagination', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const expectedResult = {
        meta: {
          total: 25,
          page: 1,
          lastPage: 3,
        },
        data: [mockUser],
      };

      mockUsersService.findAll.mockResolvedValue(expectedResult);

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

      mockUsersService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll({});

      expect(result).toEqual(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith({});
    });
  });

  describe('findOne', () => {
    it('should return a single user', async () => {
      const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

      mockUsersService.findOne.mockResolvedValue(mockUser);

      const result = await controller.findOne(userId);

      expect(result).toEqual(mockUser);
      expect(service.findOne).toHaveBeenCalledWith(userId);
      expect(service.findOne).toHaveBeenCalledTimes(1);
    });

    it('should throw NotFoundException when user not found', async () => {
      const userId = 'non-existent-id';

      mockUsersService.findOne.mockRejectedValue(
        new NotFoundException(`User with ID ${userId} not found`),
      );

      await expect(controller.findOne(userId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.findOne).toHaveBeenCalledWith(userId);
    });
  });

  describe('update', () => {
    it('should update a user', async () => {
      const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const updateUserDto: UpdateUserDto = {
        firstName: 'Johnny',
      };
      const updatedUser = { ...mockUser, firstName: 'Johnny' };

      mockUsersService.update.mockResolvedValue(updatedUser);

      const result = await controller.update(userId, updateUserDto);

      expect(result).toEqual(updatedUser);
      expect(service.update).toHaveBeenCalledWith(userId, updateUserDto);
      expect(service.update).toHaveBeenCalledTimes(1);
    });

    it('should update user password', async () => {
      const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const updateUserDto: UpdateUserDto = {
        password: 'NewPassword123!',
      };
      const updatedUser = {
        ...mockUser,
        password: '$2b$10$newHashedPassword',
      };

      mockUsersService.update.mockResolvedValue(updatedUser);

      const result = await controller.update(userId, updateUserDto);

      expect(result).toEqual(updatedUser);
      expect(service.update).toHaveBeenCalledWith(userId, updateUserDto);
    });

    it('should throw NotFoundException when user not found', async () => {
      const userId = 'non-existent-id';
      const updateUserDto: UpdateUserDto = {
        firstName: 'Johnny',
      };

      mockUsersService.update.mockRejectedValue(
        new NotFoundException(`User with ID ${userId} not found`),
      );

      await expect(controller.update(userId, updateUserDto)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.update).toHaveBeenCalledWith(userId, updateUserDto);
    });

    it('should throw ConflictException when updating to existing email', async () => {
      const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const updateUserDto: UpdateUserDto = {
        email: 'existing@example.com',
      };

      mockUsersService.update.mockRejectedValue(
        new ConflictException(
          'User with email existing@example.com already exists',
        ),
      );

      await expect(controller.update(userId, updateUserDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const updateUserDto: UpdateUserDto = {
        firstName: 'Johnny',
      };

      mockUsersService.update.mockRejectedValue(
        new InternalServerErrorException('Failed to update user'),
      );

      await expect(controller.update(userId, updateUserDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('remove', () => {
    it('should soft delete a user', async () => {
      const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const deletedUser = { ...mockUser, isActive: false, isDeleted: true };

      mockUsersService.remove.mockResolvedValue(deletedUser);

      const result = await controller.remove(userId);

      expect(result).toEqual(deletedUser);
      expect(service.remove).toHaveBeenCalledWith(userId);
      expect(service.remove).toHaveBeenCalledTimes(1);
    });

    it('should throw NotFoundException when user not found', async () => {
      const userId = 'non-existent-id';

      mockUsersService.remove.mockRejectedValue(
        new NotFoundException(`User with ID ${userId} not found`),
      );

      await expect(controller.remove(userId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.remove).toHaveBeenCalledWith(userId);
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const userId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

      mockUsersService.remove.mockRejectedValue(
        new InternalServerErrorException('Failed to delete user'),
      );

      await expect(controller.remove(userId)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
