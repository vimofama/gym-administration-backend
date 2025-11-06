import {
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { CreateGymDto } from './dto/create-gym.dto';
import { UpdateGymDto } from './dto/update-gym.dto';
import { GymsController } from './gyms.controller';
import { GymsService } from './gyms.service';

describe('GymsController', () => {
  let controller: GymsController;
  let service: GymsService;

  const mockUser = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa9',
    email: 'test@example.com',
    password: 'hashedpassword',
    firstName: 'Test',
    lastName: 'User',
    role: 'ADMIN' as const,
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-26T10:00:00Z'),
    updatedAt: new Date('2025-10-26T10:00:00Z'),
  };

  const mockGym = {
    id: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    name: 'CrossFit Centro',
    description: 'Gimnasio especializado',
    address: 'Calle Falsa 123',
    city: 'Madrid',
    state: 'Comunidad de Madrid',
    country: 'España',
    zipCode: '28013',
    phone: '+34123456789',
    email: 'info@crossfitcentro.com',
    isActive: true,
    isDeleted: false,
    createdAt: new Date('2025-10-26T15:00:00.000Z'),
    updatedAt: new Date('2025-10-26T15:00:00.000Z'),
  };

  const mockGymsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GymsController],
      providers: [
        {
          provide: GymsService,
          useValue: mockGymsService,
        },
      ],
    }).compile();

    controller = module.get<GymsController>(GymsController);
    service = module.get<GymsService>(GymsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a gym', async () => {
      const createGymDto: CreateGymDto = {
        name: 'CrossFit Centro',
        description: 'Gimnasio especializado',
        address: 'Calle Falsa 123',
        city: 'Madrid',
        state: 'Comunidad de Madrid',
        country: 'España',
        zipCode: '28013',
        phone: '+34123456789',
        email: 'info@crossfitcentro.com',
      };

      mockGymsService.create.mockResolvedValue(mockGym);

      const result = await controller.create(createGymDto);

      expect(result).toEqual(mockGym);
      expect(service.create).toHaveBeenCalledWith(createGymDto);
      expect(service.create).toHaveBeenCalledTimes(1);
    });

    it('should throw InternalServerErrorException when service fails', async () => {
      const createGymDto: CreateGymDto = {
        name: 'CrossFit Centro',
        address: 'Calle Falsa 123',
        city: 'Madrid',
        country: 'España',
        phone: '+34123456789',
        email: 'info@crossfitcentro.com',
      };

      mockGymsService.create.mockRejectedValue(
        new InternalServerErrorException('Failed to create gym'),
      );

      await expect(controller.create(createGymDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated gyms with default pagination', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const paginatedResponse = {
        meta: {
          total: 25,
          page: 1,
          lastPage: 3,
        },
        data: [mockGym],
      };

      mockGymsService.findAll.mockResolvedValue(paginatedResponse);

      const result = await controller.findAll(paginationDto);

      expect(result).toEqual(paginatedResponse);
      expect(service.findAll).toHaveBeenCalledWith(paginationDto);
    });

    it('should return paginated gyms with custom pagination', async () => {
      const paginationDto = { page: 2, limit: 5 };
      const paginatedResponse = {
        meta: {
          total: 25,
          page: 2,
          lastPage: 5,
        },
        data: [mockGym],
      };

      mockGymsService.findAll.mockResolvedValue(paginatedResponse);

      const result = await controller.findAll(paginationDto);

      expect(result).toEqual(paginatedResponse);
      expect(service.findAll).toHaveBeenCalledWith(paginationDto);
    });

    it('should return empty array when no gyms found', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const paginatedResponse = {
        meta: {
          total: 0,
          page: 1,
          lastPage: 0,
        },
        data: [],
      };

      mockGymsService.findAll.mockResolvedValue(paginatedResponse);

      const result = await controller.findAll(paginationDto);

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });
  });

  describe('findOne', () => {
    it('should return a gym by id', async () => {
      const gymId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

      mockGymsService.findOne.mockResolvedValue(mockGym);

      const result = await controller.findOne(gymId, mockUser);

      expect(result).toEqual(mockGym);
      expect(service.findOne).toHaveBeenCalledWith(gymId, mockUser);
      expect(service.findOne).toHaveBeenCalledTimes(1);
    });

    it('should throw ForbiddenException if user does not have active gym', async () => {
      const gymId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

      mockGymsService.findOne.mockRejectedValue(
        new ForbiddenException('User does not have an active gym membership'),
      );

      await expect(controller.findOne(gymId, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw ForbiddenException if user tries to view different gym', async () => {
      const gymId = 'different-gym-id';

      mockGymsService.findOne.mockRejectedValue(
        new ForbiddenException('You can only view your own gym'),
      );

      await expect(controller.findOne(gymId, mockUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(controller.findOne(gymId, mockUser)).rejects.toThrow(
        'You can only view your own gym',
      );
    });

    it('should throw NotFoundException when gym not found', async () => {
      const gymId = 'non-existent-id';

      mockGymsService.findOne.mockRejectedValue(
        new NotFoundException(`Gym with id ${gymId} not found`),
      );

      await expect(controller.findOne(gymId, mockUser)).rejects.toThrow(
        NotFoundException,
      );
      await expect(controller.findOne(gymId, mockUser)).rejects.toThrow(
        `Gym with id ${gymId} not found`,
      );
    });
  });

  describe('update', () => {
    it('should update a gym', async () => {
      const gymId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const updateGymDto: UpdateGymDto = {
        name: 'CrossFit Centro Updated',
        description: 'Descripción actualizada',
      };
      const updatedGym = { ...mockGym, ...updateGymDto };

      mockGymsService.update.mockResolvedValue(updatedGym);

      const result = await controller.update(gymId, updateGymDto);

      expect(result).toEqual(updatedGym);
      expect(service.update).toHaveBeenCalledWith(gymId, updateGymDto);
      expect(service.update).toHaveBeenCalledTimes(1);
    });

    it('should throw NotFoundException when gym not found during update', async () => {
      const gymId = 'non-existent-id';
      const updateGymDto: UpdateGymDto = { name: 'Updated Name' };

      mockGymsService.update.mockRejectedValue(
        new NotFoundException(`Gym with id ${gymId} not found`),
      );

      await expect(controller.update(gymId, updateGymDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should update only provided fields', async () => {
      const gymId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const updateGymDto: UpdateGymDto = { name: 'New Name Only' };
      const updatedGym = { ...mockGym, name: 'New Name Only' };

      mockGymsService.update.mockResolvedValue(updatedGym);

      const result = await controller.update(gymId, updateGymDto);

      expect(result.name).toBe('New Name Only');
      expect(result.email).toBe(mockGym.email); // Otros campos no cambian
    });
  });

  describe('remove', () => {
    it('should soft delete a gym', async () => {
      const gymId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const deletedGym = { ...mockGym, isActive: false, isDeleted: true };

      mockGymsService.remove.mockResolvedValue(deletedGym);

      const result = await controller.remove(gymId);

      expect(result).toEqual(deletedGym);
      expect(result.isActive).toBe(false);
      expect(result.isDeleted).toBe(true);
      expect(service.remove).toHaveBeenCalledWith(gymId);
      expect(service.remove).toHaveBeenCalledTimes(1);
    });

    it('should throw NotFoundException when gym not found during remove', async () => {
      const gymId = 'non-existent-id';

      mockGymsService.remove.mockRejectedValue(
        new NotFoundException(`Gym with id ${gymId} not found`),
      );

      await expect(controller.remove(gymId)).rejects.toThrow(NotFoundException);
    });
  });
});
