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
  ApiForbiddenResponse,
  ApiParam,
  ApiBody,
  ApiBearerAuth,
  getSchemaPath,
  ApiInternalServerErrorResponse,
} from '@nestjs/swagger';
import { Auth, GetUser } from '@/auth/decorators';
import { ValidRoles } from '@/auth/interfaces';
import { UserEntity } from '@/users/entities/user.entity';

@ApiTags('User-Gyms')
@ApiBearerAuth('JWT-auth')
@Auth()
@Controller('user-gyms')
export class UserGymsController {
  constructor(private readonly userGymsService: UserGymsService) {}

  @Post()
  @Auth(ValidRoles.super_admin, ValidRoles.admin)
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
    description: 'Usuario o gimnasio no existe, o datos inválidos',
  })
  @ApiForbiddenResponse({
    description:
      'Usuario no tiene membresía activa o intenta asignar usuarios a un gym que no es el suyo',
  })
  @ApiInternalServerErrorResponse({
    description: 'Error al crear la relación usuario-gimnasio',
  })
  create(
    @Body() createUserGymDto: CreateUserGymDto,
    @GetUser() user: UserEntity,
  ) {
    return this.userGymsService.create(createUserGymDto, user);
  }

  @Get()
  @Auth(ValidRoles.super_admin, ValidRoles.admin, ValidRoles.coach)
  @ApiOperation({ summary: 'Listar relaciones usuario-gimnasio (paginado)' })
  @ApiForbiddenResponse({
    description: 'Usuario no tiene membresía activa',
  })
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
                example: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
              },
              userId: {
                type: 'string',
                format: 'uuid',
                example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
              },
              gymId: {
                type: 'string',
                format: 'uuid',
                example: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
              },
              membershipType: { type: 'string', example: 'monthly' },
              membershipStatus: {
                type: 'string',
                enum: ['ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED'],
                example: 'ACTIVE',
              },
              startDate: {
                type: 'string',
                format: 'date-time',
                example: '2025-10-26T15:00:00.000Z',
              },
              endDate: {
                type: 'string',
                format: 'date-time',
                example: '2026-10-26T15:00:00.000Z',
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
        },
      },
    },
  })
  findAll(@Query() paginationDto: PaginationDto, @GetUser() user: UserEntity) {
    return this.userGymsService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una relación usuario-gimnasio por ID' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la relación usuario-gimnasio',
    example: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
  })
  @ApiForbiddenResponse({
    description:
      'Usuario no tiene membresía activa o intenta ver un user-gym de otro gimnasio',
  })
  @ApiOkResponse({
    description: 'Relación usuario-gimnasio encontrada',
    schema: {
      properties: {
        id: {
          type: 'string',
          format: 'uuid',
          example: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
        },
        userId: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        gymId: {
          type: 'string',
          format: 'uuid',
          example: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
        },
        membershipType: { type: 'string', example: 'monthly' },
        membershipStatus: {
          type: 'string',
          enum: ['ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED'],
          example: 'ACTIVE',
        },
        startDate: {
          type: 'string',
          format: 'date-time',
          example: '2025-10-26T15:00:00.000Z',
        },
        endDate: {
          type: 'string',
          format: 'date-time',
          example: '2026-10-26T15:00:00.000Z',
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
  })
  @ApiNotFoundResponse({
    description: 'Relación usuario-gimnasio no encontrada',
  })
  @ApiInternalServerErrorResponse({
    description: 'Error al obtener la relación usuario-gimnasio',
  })
  findOne(@Param('id', ParseUUIDPipe) id: string, @GetUser() user: UserEntity) {
    return this.userGymsService.findOne(id, user);
  }

  @Patch(':id')
  @Auth(ValidRoles.super_admin, ValidRoles.admin, ValidRoles.coach)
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
          example: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
        },
        userId: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        gymId: {
          type: 'string',
          format: 'uuid',
          example: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
        },
        membershipType: { type: 'string', example: 'annual' },
        membershipStatus: {
          type: 'string',
          enum: ['ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED'],
          example: 'ACTIVE',
        },
        startDate: {
          type: 'string',
          format: 'date-time',
          example: '2025-10-26T15:00:00.000Z',
        },
        endDate: {
          type: 'string',
          format: 'date-time',
          example: '2026-10-26T15:00:00.000Z',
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
  })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiForbiddenResponse({
    description:
      'Usuario no tiene membresía activa o intenta actualizar un user-gym de otro gimnasio',
  })
  @ApiNotFoundResponse({
    description: 'Relación usuario-gimnasio no encontrada',
  })
  @ApiInternalServerErrorResponse({
    description: 'Error al actualizar la relación usuario-gimnasio',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserGymDto: UpdateUserGymDto,
    @GetUser() user: UserEntity,
  ) {
    return this.userGymsService.update(id, updateUserGymDto, user);
  }

  @Delete(':id')
  @Auth(ValidRoles.super_admin, ValidRoles.admin, ValidRoles.coach)
  @ApiOperation({
    summary: 'Eliminar (soft delete) una relación usuario-gimnasio',
  })
  @ApiParam({
    name: 'id',
    description: 'UUID de la relación usuario-gimnasio a eliminar',
    example: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
  })
  @ApiForbiddenResponse({
    description:
      'Usuario no tiene membresía activa o intenta eliminar un user-gym de otro gimnasio',
  })
  @ApiOkResponse({
    description:
      'Relación usuario-gimnasio eliminada (soft delete) exitosamente',
    schema: {
      properties: {
        id: {
          type: 'string',
          format: 'uuid',
          example: '5fa85f64-5717-4562-b3fc-2c963f66afa8',
        },
        userId: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        gymId: {
          type: 'string',
          format: 'uuid',
          example: '4fa85f64-5717-4562-b3fc-2c963f66afa7',
        },
        membershipType: { type: 'string', example: 'monthly' },
        membershipStatus: {
          type: 'string',
          enum: ['ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED'],
          example: 'CANCELLED',
        },
        isActive: { type: 'boolean', example: false },
        isDeleted: { type: 'boolean', example: true },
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
  })
  @ApiNotFoundResponse({
    description: 'Relación usuario-gimnasio no encontrada',
  })
  @ApiInternalServerErrorResponse({
    description: 'Error al eliminar la relación usuario-gimnasio',
  })
  remove(@Param('id', ParseUUIDPipe) id: string, @GetUser() user: UserEntity) {
    return this.userGymsService.remove(id, user);
  }
}
