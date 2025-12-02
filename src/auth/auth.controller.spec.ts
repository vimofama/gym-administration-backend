import {
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

describe('AuthController', () => {
  let controller: AuthController;
  let service: AuthService;

  const mockUser = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    email: 'john.doe@example.com',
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

  const mockAuthService = {
    login: jest.fn(),
    refreshToken: jest.fn(),
    checkAuthStatus: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should login successfully and return access token', async () => {
      const loginDto: LoginDto = {
        email: 'john.doe@example.com',
        password: 'Password123!',
      };

      const expectedResult = {
        user: {
          id: mockUser.id,
          email: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          phone: mockUser.phone,
          dateOfBirth: mockUser.dateOfBirth,
          role: mockUser.role,
          isActive: mockUser.isActive,
          isDeleted: mockUser.isDeleted,
          createdAt: mockUser.createdAt,
          updatedAt: mockUser.updatedAt,
        },
        access_token: 'mock-jwt-token',
        refresh_token: 'mock-refresh-token',
      };

      mockAuthService.login.mockResolvedValue(expectedResult);

      const result = await controller.login(loginDto);

      expect(result).toEqual(expectedResult);
      expect(service.login).toHaveBeenCalledWith(loginDto);
      expect(service.login).toHaveBeenCalledTimes(1);
    });

    it('should throw UnauthorizedException with invalid credentials', async () => {
      const loginDto: LoginDto = {
        email: 'wrong@example.com',
        password: 'wrongpassword',
      };

      mockAuthService.login.mockRejectedValue(
        new UnauthorizedException('Invalid credentials'),
      );

      await expect(controller.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(controller.login(loginDto)).rejects.toThrow(
        'Invalid credentials',
      );
      expect(service.login).toHaveBeenCalledWith(loginDto);
    });

    it('should throw UnauthorizedException when user not found', async () => {
      const loginDto: LoginDto = {
        email: 'nonexistent@example.com',
        password: 'Password123!',
      };

      mockAuthService.login.mockRejectedValue(
        new UnauthorizedException('Invalid credentials'),
      );

      await expect(controller.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(service.login).toHaveBeenCalledWith(loginDto);
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const loginDto: LoginDto = {
        email: 'john.doe@example.com',
        password: 'Password123!',
      };

      mockAuthService.login.mockRejectedValue(
        new InternalServerErrorException('Error during login'),
      );

      await expect(controller.login(loginDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully and return user with new tokens', async () => {
      const refreshToken = 'valid-refresh-token';
      const expectedResult = {
        user: {
          id: mockUser.id,
          email: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          phone: mockUser.phone,
          dateOfBirth: mockUser.dateOfBirth,
          role: mockUser.role,
          isActive: mockUser.isActive,
          isDeleted: mockUser.isDeleted,
          createdAt: mockUser.createdAt,
          updatedAt: mockUser.updatedAt,
        },
        access_token: 'new-access-token',
        refresh_token: 'new-refresh-token',
      };

      mockAuthService.refreshToken.mockResolvedValue(expectedResult);

      const result = await controller.refreshToken(refreshToken);

      expect(result).toEqual(expectedResult);
      expect(service.refreshToken).toHaveBeenCalledWith(refreshToken);
      expect(service.refreshToken).toHaveBeenCalledTimes(1);
    });

    it('should throw UnauthorizedException with invalid refresh token', async () => {
      const invalidRefreshToken = 'invalid-refresh-token';

      mockAuthService.refreshToken.mockRejectedValue(
        new UnauthorizedException('Invalid refresh token'),
      );

      await expect(controller.refreshToken(invalidRefreshToken)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(controller.refreshToken(invalidRefreshToken)).rejects.toThrow(
        'Invalid refresh token',
      );
      expect(service.refreshToken).toHaveBeenCalledWith(invalidRefreshToken);
    });

    it('should throw UnauthorizedException when user not found', async () => {
      const refreshToken = 'valid-refresh-token';

      mockAuthService.refreshToken.mockRejectedValue(
        new UnauthorizedException('User not found'),
      );

      await expect(controller.refreshToken(refreshToken)).rejects.toThrow(
        UnauthorizedException,
      );
      expect(service.refreshToken).toHaveBeenCalledWith(refreshToken);
    });

    it('should throw InternalServerErrorException on service error', async () => {
      const refreshToken = 'valid-refresh-token';

      mockAuthService.refreshToken.mockRejectedValue(
        new InternalServerErrorException('Error during token refresh'),
      );

      await expect(controller.refreshToken(refreshToken)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('getProfile', () => {
    it('should return user profile from request', () => {
      const mockRequest = {
        user: mockUser,
      };

      const result = controller.getProfile(mockRequest);

      expect(result).toEqual(mockUser);
    });

    it('should return user without password field', () => {
      const mockRequest = {
        user: mockUser,
      };

      const result = controller.getProfile(mockRequest);

      expect(result).not.toHaveProperty('password');
    });
  });

  describe('privateRoute', () => {
    it('should return ok with user data for authorized member', () => {
      const result = controller.privateRoute(mockUser as any);

      expect(result).toEqual({
        ok: true,
        user: mockUser,
      });
    });

    it('should return user information in private route', () => {
      const result = controller.privateRoute(mockUser as any);

      expect(result.ok).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.user.email).toBe('john.doe@example.com');
    });
  });
});
