import { Test, TestingModule } from '@nestjs/testing';
import { GymsService } from './gyms.service';
import { DrizzleAsyncProvider } from '@/drizzle/drizzle.provider';
import {
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';

describe('GymsService', () => {
  let service: GymsService;
  let mockDrizzle: any;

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
        gyms: {
          findMany: jest.fn(),
          findFirst: jest.fn(),
        },
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GymsService,
        {
          provide: DrizzleAsyncProvider,
          useValue: mockDrizzle,
        },
      ],
    }).compile();

    service = module.get<GymsService>(GymsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a gym successfully', async () => {
      const createGymDto = {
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

      mockDrizzle.returning.mockResolvedValue([mockGym]);

      const result = await service.create(createGymDto);

      expect(result).toEqual(mockGym);
      expect(mockDrizzle.insert).toHaveBeenCalled();
      expect(mockDrizzle.values).toHaveBeenCalledWith(createGymDto);
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on database error', async () => {
      const createGymDto = {
        name: 'CrossFit Centro',
        address: 'Calle Falsa 123',
        city: 'Madrid',
        country: 'España',
        phone: '+34123456789',
        email: 'info@crossfitcentro.com',
      };

      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.create(createGymDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.create(createGymDto)).rejects.toThrow(
        'Failed to create gym',
      );
    });
  });

  describe('findAll', () => {
    it('should return paginated gyms', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const gyms = [
        mockGym,
        {
          ...mockGym,
          id: '3fa85f64-5717-4562-b3fc-2c963f66afb7',
          name: 'CrossFit Norte',
        },
      ];

      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.gyms.findMany.mockResolvedValue(gyms);

      const result = await service.findAll(paginationDto);

      expect(result).toEqual({
        meta: {
          total: 25,
          page: 1,
          lastPage: 3,
        },
        data: gyms,
      });
      expect(mockDrizzle.$count).toHaveBeenCalled();
      expect(mockDrizzle.query.gyms.findMany).toHaveBeenCalledWith({
        limit: 10,
        offset: 0,
      });
    });

    it('should handle default pagination values', async () => {
      const paginationDto = {};
      mockDrizzle.$count.mockResolvedValue(5);
      mockDrizzle.query.gyms.findMany.mockResolvedValue([mockGym]);

      const result = await service.findAll(paginationDto);

      expect(result.meta.page).toBe(1);
      expect(mockDrizzle.query.gyms.findMany).toHaveBeenCalledWith({
        limit: 10,
        offset: 0,
      });
    });

    it('should calculate correct offset for page 2', async () => {
      const paginationDto = { page: 2, limit: 10 };
      mockDrizzle.$count.mockResolvedValue(25);
      mockDrizzle.query.gyms.findMany.mockResolvedValue([mockGym]);

      await service.findAll(paginationDto);

      expect(mockDrizzle.query.gyms.findMany).toHaveBeenCalledWith({
        limit: 10,
        offset: 10,
      });
    });
  });

  describe('findOne', () => {
    it('should return a gym by id', async () => {
      const gymId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(mockGym);

      const result = await service.findOne(gymId);

      expect(result).toEqual(mockGym);
      expect(mockDrizzle.query.gyms.findFirst).toHaveBeenCalled();
    });

    it('should throw NotFoundException when gym not found', async () => {
      const gymId = 'non-existent-id';
      mockDrizzle.query.gyms.findFirst.mockResolvedValue(null);

      await expect(service.findOne(gymId)).rejects.toThrow(NotFoundException);
      await expect(service.findOne(gymId)).rejects.toThrow(
        `Gym with id ${gymId} not found`,
      );
    });
  });

  describe('update', () => {
    it('should update a gym successfully', async () => {
      const gymId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const updateGymDto = { name: 'CrossFit Centro Updated' };
      const updatedGym = { ...mockGym, name: 'CrossFit Centro Updated' };

      mockDrizzle.returning.mockResolvedValue([updatedGym]);

      const result = await service.update(gymId, updateGymDto);

      expect(result).toEqual(updatedGym);
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith(updateGymDto);
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should throw NotFoundException when gym not found during update', async () => {
      const gymId = 'non-existent-id';
      const updateGymDto = { name: 'Updated Name' };

      mockDrizzle.returning.mockResolvedValue([]);

      await expect(service.update(gymId, updateGymDto)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.update(gymId, updateGymDto)).rejects.toThrow(
        `Gym with id ${gymId} not found`,
      );
    });

    it('should throw InternalServerErrorException on database error during update', async () => {
      const gymId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const updateGymDto = { name: 'Updated Name' };

      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.update(gymId, updateGymDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.update(gymId, updateGymDto)).rejects.toThrow(
        'Failed to update gym',
      );
    });
  });

  describe('remove', () => {
    it('should soft delete a gym successfully', async () => {
      const gymId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
      const deletedGym = { ...mockGym, isActive: false, isDeleted: true };

      mockDrizzle.returning.mockResolvedValue([deletedGym]);

      const result = await service.remove(gymId);

      expect(result).toEqual(deletedGym);
      expect(mockDrizzle.update).toHaveBeenCalled();
      expect(mockDrizzle.set).toHaveBeenCalledWith({
        isActive: false,
        isDeleted: true,
      });
      expect(mockDrizzle.where).toHaveBeenCalled();
      expect(mockDrizzle.returning).toHaveBeenCalled();
    });

    it('should throw NotFoundException when gym not found during remove', async () => {
      const gymId = 'non-existent-id';

      mockDrizzle.returning.mockResolvedValue([]);

      await expect(service.remove(gymId)).rejects.toThrow(NotFoundException);
      await expect(service.remove(gymId)).rejects.toThrow(
        `Gym with id ${gymId} not found`,
      );
    });

    it('should throw InternalServerErrorException on database error during remove', async () => {
      const gymId = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

      mockDrizzle.returning.mockRejectedValue(new Error('Database error'));

      await expect(service.remove(gymId)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.remove(gymId)).rejects.toThrow(
        'Failed to remove gym',
      );
    });
  });
});
