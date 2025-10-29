import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { UserGymsService } from './user-gyms.service';
import { CreateUserGymDto } from './dto/create-user-gym.dto';
import { UpdateUserGymDto } from './dto/update-user-gym.dto';
import { PaginationDto } from '@/common';
import {
  ApiTags,
  ApiOperation,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiParam,
  ApiBody,
  getSchemaPath,
  ApiInternalServerErrorResponse,
} from '@nestjs/swagger';

@Controller('user-gyms')
@ApiTags('User-Gyms')
export class UserGymsController {
  constructor(private readonly userGymsService: UserGymsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear una relación usuario-gimnasio (membresía)' })
  @ApiBody({ type: CreateUserGymDto })
  @ApiCreatedResponse({
    description: 'Relación usuario-gimnasio creada exitosamente',
    schema: {
      allOf: [
        { $ref: getSchemaPath(CreateUserGymDto) },
        {
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
              example: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
            },
            isActive: { type: 'boolean', example: true },
            isDeleted: { type: 'boolean', example: false },
            createdAt: {
              type: 'string',
              format: 'date-time',
              example: '2025-10-26T15:00:00.000Z',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              example: '2025-10-26T15:00:00.000Z',
            },
          },
        },
      ],
    },
  })
  @ApiBadRequestResponse({ 
    description: 'Usuario o gimnasio no existe, o datos inválidos' 
  })
  @ApiInternalServerErrorResponse({ 
    description: 'Error al crear la relación usuario-gimnasio' 
  })
  create(@Body() createUserGymDto: CreateUserGymDto) {
    return this.userGymsService.create(createUserGymDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar relaciones usuario-gimnasio (paginado)' })
  @ApiOkResponse({
    description: 'Lista paginada de relaciones usuario-gimnasio',
    schema: {
      properties: {
        meta: {
          type: 'object',
          properties: {
            total: { type: 'number', example: 25 },
            page: { type: 'number', example: 1 },
            lastPage: { type: 'number', example: 3 },
          },
        },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { 
                type: 'string', 
                format: 'uuid',
                example: '5fa85f64-5717-4562-b3fc-2c963f66afa8' 
              },
              userId: { 
                type: 'string', 
                format: 'uuid',
                example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' 
              },
              gymId: { 
                type: 'string', 
                format: 'uuid',
                example: '4fa85f64-5717-4562-b3fc-2c963f66afa7' 
              },
              membershipType: { type: 'string', example: 'monthly' },
              membershipStatus: { 
                type: 'string', 
                enum: ['ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED'],
                example: 'ACTIVE' 
              },
              startDate: { 
                type: 'string', 
                format: 'date-time',
                example: '2025-10-26T15:00:00.000Z' 
              },
              endDate: { 
                type: 'string', 
                format: 'date-time',
                example: '2026-10-26T15:00:00.000Z' 
              },
              isActive: { type: 'boolean', example: true },
              isDeleted: { type: 'boolean', example: false },
              createdAt: { 
                type: 'string', 
                format: 'date-time',
                example: '2025-10-26T15:00:00.000Z' 
              },
              updatedAt: { 
                type: 'string', 
                format: 'date-time',
                example: '2025-10-26T15:00:00.000Z' 
              },
            },
          },
        },
      },
    },
  })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.userGymsService.findAll(paginationDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una relación usuario-gimnasio por ID' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la relación usuario-gimnasio',
    example: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
  })
  @ApiOkResponse({
    description: 'Relación usuario-gimnasio encontrada',
    schema: {
      properties: {
        id: { 
          type: 'string', 
          format: 'uuid',
          example: '5fa85f64-5717-4562-b3fc-2c963f66afa8' 
        },
        userId: { 
          type: 'string', 
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' 
        },
        gymId: { 
          type: 'string', 
          format: 'uuid',
          example: '4fa85f64-5717-4562-b3fc-2c963f66afa7' 
        },
        membershipType: { type: 'string', example: 'monthly' },
        membershipStatus: { 
          type: 'string', 
          enum: ['ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED'],
          example: 'ACTIVE' 
        },
        startDate: { 
          type: 'string', 
          format: 'date-time',
          example: '2025-10-26T15:00:00.000Z' 
        },
        endDate: { 
          type: 'string', 
          format: 'date-time',
          example: '2026-10-26T15:00:00.000Z' 
        },
        isActive: { type: 'boolean', example: true },
        isDeleted: { type: 'boolean', example: false },
        createdAt: { 
          type: 'string', 
          format: 'date-time',
          example: '2025-10-26T15:00:00.000Z' 
        },
        updatedAt: { 
          type: 'string', 
          format: 'date-time',
          example: '2025-10-26T15:00:00.000Z' 
        },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Relación usuario-gimnasio no encontrada' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.userGymsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una relación usuario-gimnasio' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la relación usuario-gimnasio a actualizar',
    example: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
  })
  @ApiBody({ type: UpdateUserGymDto })
  @ApiOkResponse({
    description: 'Relación usuario-gimnasio actualizada exitosamente',
    schema: {
      properties: {
        id: { 
          type: 'string', 
          format: 'uuid',
          example: '5fa85f64-5717-4562-b3fc-2c963f66afa8' 
        },
        userId: { 
          type: 'string', 
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' 
        },
        gymId: { 
          type: 'string', 
          format: 'uuid',
          example: '4fa85f64-5717-4562-b3fc-2c963f66afa7' 
        },
        membershipType: { type: 'string', example: 'annual' },
        membershipStatus: { 
          type: 'string', 
          enum: ['ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED'],
          example: 'ACTIVE' 
        },
        startDate: { 
          type: 'string', 
          format: 'date-time',
          example: '2025-10-26T15:00:00.000Z' 
        },
        endDate: { 
          type: 'string', 
          format: 'date-time',
          example: '2026-10-26T15:00:00.000Z' 
        },
        isActive: { type: 'boolean', example: true },
        isDeleted: { type: 'boolean', example: false },
        createdAt: { 
          type: 'string', 
          format: 'date-time',
          example: '2025-10-26T15:00:00.000Z' 
        },
        updatedAt: { 
          type: 'string', 
          format: 'date-time',
          example: '2025-10-26T15:00:00.000Z' 
        },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiNotFoundResponse({ description: 'Relación usuario-gimnasio no encontrada' })
  @ApiInternalServerErrorResponse({ 
    description: 'Error al actualizar la relación usuario-gimnasio' 
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserGymDto: UpdateUserGymDto,
  ) {
    return this.userGymsService.update(id, updateUserGymDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar (soft delete) una relación usuario-gimnasio' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la relación usuario-gimnasio a eliminar',
    example: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
  })
  @ApiOkResponse({
    description: 'Relación usuario-gimnasio eliminada (soft delete) exitosamente',
    schema: {
      properties: {
        id: { 
          type: 'string', 
          format: 'uuid',
          example: '5fa85f64-5717-4562-b3fc-2c963f66afa8' 
        },
        userId: { 
          type: 'string', 
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6' 
        },
        gymId: { 
          type: 'string', 
          format: 'uuid',
          example: '4fa85f64-5717-4562-b3fc-2c963f66afa7' 
        },
        membershipType: { type: 'string', example: 'monthly' },
        membershipStatus: { 
          type: 'string', 
          enum: ['ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED'],
          example: 'CANCELLED' 
        },
        isActive: { type: 'boolean', example: false },
        isDeleted: { type: 'boolean', example: true },
        createdAt: { 
          type: 'string', 
          format: 'date-time',
          example: '2025-10-26T15:00:00.000Z' 
        },
        updatedAt: { 
          type: 'string', 
          format: 'date-time',
          example: '2025-10-26T15:00:00.000Z' 
        },
      },
    },
  })
  @ApiNotFoundResponse({ description: 'Relación usuario-gimnasio no encontrada' })
  @ApiInternalServerErrorResponse({ 
    description: 'Error al eliminar la relación usuario-gimnasio' 
  })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.userGymsService.remove(id);
  }
}
