import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import { JwtService } from '@nestjs/jwt';
import {
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';

// Mock de bcryptjs
jest.mock('bcryptjs');

describe('AuthService', () => {
  let service: AuthService;
  let mockDrizzle: any;
  let mockJwtService: any;

  const mockUser = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    email: 'john.doe@example.com',
    password: '$2b$10$hashedPassword',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+34123456789',
    dateOfBirth: new Date('1990-01-15T00:00:00.000Z'),
    role: 'MEMBER' as const,
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-26T15:00:00.000Z'),
    updatedAt: new Date('2025-10-26T15:00:00.000Z'),
  };

  beforeEach(async () => {
    // Mock de Drizzle ORM
    mockDrizzle = {
      query: {
        users: {
          findFirst: jest.fn(),
        },
      },
    };

    // Mock de JwtService
    mockJwtService = {
      signAsync: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: DrizzleProvider,
          useValue: mockDrizzle,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);

    // Mock de bcrypt
    (bcrypt.compare as jest.Mock) = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    const loginDto = {
      email: 'john.doe@example.com',
      password: 'Password123!',
    };

    it('should login successfully and return access token', async () => {
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockJwtService.signAsync.mockResolvedValue('mock-jwt-token');

      const result = await service.login(loginDto);

      expect(mockDrizzle.query.users.findFirst).toHaveBeenCalled();
      expect(bcrypt.compare).toHaveBeenCalledWith(
        loginDto.password,
        mockUser.password,
      );
      expect(mockJwtService.signAsync).toHaveBeenCalledWith(
        {
          sub: mockUser.id,
          email: loginDto.email,
        },
        { expiresIn: 3600 },
      );
      expect(result).toEqual({
        access_token: 'mock-jwt-token',
      });
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockDrizzle.query.users.findFirst.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.login(loginDto)).rejects.toThrow(
        'Invalid credentials',
      );
      expect(bcrypt.compare).not.toHaveBeenCalled();
      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      mockDrizzle.query.users.findFirst.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(service.login(loginDto)).rejects.toThrow(
        'Invalid credentials',
      );
      expect(bcrypt.compare).toHaveBeenCalledWith(
        loginDto.password,
        mockUser.password,
      );
      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on database error', async () => {
      mockDrizzle.query.users.findFirst.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(service.login(loginDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.login(loginDto)).rejects.toThrow(
        'Error during login',
      );
    });
  });

  describe('checkAuthStatus', () => {
    it('should return user data with new access token', async () => {
      const { password, ...userWithoutPassword } = mockUser;
      mockJwtService.signAsync.mockResolvedValue('new-jwt-token');

      const result = await service.checkAuthStatus(mockUser as any);

      expect(mockJwtService.signAsync).toHaveBeenCalledWith(
        {
          sub: mockUser.id,
          email: mockUser.email,
        },
        { expiresIn: 3600 },
      );
      expect(result).toEqual({
        ...userWithoutPassword,
        access_token: 'new-jwt-token',
      });
    });

    it('should not include password in response', async () => {
      mockJwtService.signAsync.mockResolvedValue('new-jwt-token');

      const result = await service.checkAuthStatus(mockUser as any);

      expect(result).not.toHaveProperty('password');
      expect(result).toHaveProperty('access_token');
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('email');
    });
  });
});
