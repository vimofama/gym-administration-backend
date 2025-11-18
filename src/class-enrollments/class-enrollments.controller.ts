import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ClassEnrollmentsService } from './class-enrollments.service';
import { CreateClassEnrollmentDto } from './dto/create-class-enrollment.dto';
import { UpdateClassEnrollmentDto } from './dto/update-class-enrollment.dto';
import { PaginationDto } from '@/common';
import { Auth, GetUser } from '@/auth/decorators';
import { ValidRoles } from '@/auth/interfaces';
import { UserEntity } from '@/users/entities/user.entity';

@ApiTags('Class Enrollments')
@ApiBearerAuth('JWT-auth')
@Auth()
@Controller('class-enrollments')
export class ClassEnrollmentsController {
  constructor(
    private readonly classEnrollmentsService: ClassEnrollmentsService,
  ) {}

  @Post()
  @Auth(
    ValidRoles.super_admin,
    ValidRoles.admin,
    ValidRoles.coach,
    ValidRoles.member,
  )
  @ApiOperation({
    summary: 'Inscribir usuario en una clase',
    description:
      'Crea una nueva inscripción de un usuario (userGym) en una clase específica. ' +
      'Valida que la clase y el userGym existan antes de crear la inscripción. ' +
      'La inscripción debe realizarse al menos 2 horas antes del inicio de la clase.',
  })
  @ApiResponse({
    status: 201,
    description: 'Inscripción creada exitosamente.',
    schema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        classId: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          description: 'UUID de la clase',
        },
        userGymId: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          description: 'UUID de la relación usuario-gimnasio',
        },
        status: {
          type: 'string',
          enum: ['ENROLLED', 'ATTENDED', 'ABSENT', 'CANCELLED'],
          example: 'ENROLLED',
          description: 'Estado de la inscripción',
        },
        enrollmentDate: {
          type: 'string',
          format: 'date-time',
          example: '2025-11-04T10:00:00.000Z',
          description: 'Fecha de inscripción',
        },
        isActive: { type: 'boolean', example: true },
        isDeleted: { type: 'boolean', example: false },
        createdAt: {
          type: 'string',
          format: 'date-time',
          example: '2025-11-04T10:00:00.000Z',
        },
        updatedAt: {
          type: 'string',
          format: 'date-time',
          example: '2025-11-04T10:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o inscripción duplicada.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 400 },
        message: {
          type: 'array',
          items: { type: 'string' },
          example: ['classId must be a UUID', 'userGymId should not be empty'],
        },
        error: { type: 'string', example: 'Bad Request' },
      },
    },
  })
  @ApiResponse({
    status: 403,
    description: 'Usuario no tiene membresía activa en ningún gym.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 403 },
        message: {
          type: 'string',
          example: 'User does not have an active gym membership',
        },
        error: { type: 'string', example: 'Forbidden' },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Clase o UserGym no encontrado.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 404 },
        message: {
          type: 'string',
          example: 'Class with ID ... not found',
        },
        error: { type: 'string', example: 'Not Found' },
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor.',
  })
  create(
    @Body() createClassEnrollmentDto: CreateClassEnrollmentDto,
    @GetUser() user: UserEntity,
  ) {
    return this.classEnrollmentsService.create(createClassEnrollmentDto, user);
  }

  @Get()
  @ApiOperation({
    summary: 'Obtener todas las inscripciones',
    description:
      'Lista todas las inscripciones de clases con paginación. ' +
      'Solo incluye inscripciones activas (isActive=true, isDeleted=false).',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Número de página (default: 1)',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Cantidad de resultados por página (default: 10, max: 50)',
    example: 10,
  })
  @ApiResponse({
    status: 200,
    description: 'Lista de inscripciones obtenida exitosamente.',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            format: 'uuid',
            example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          },
          classId: {
            type: 'string',
            format: 'uuid',
            example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          },
          userGymId: {
            type: 'string',
            format: 'uuid',
            example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          },
          status: {
            type: 'string',
            enum: ['ENROLLED', 'ATTENDED', 'ABSENT', 'CANCELLED'],
            example: 'ENROLLED',
          },
          enrollmentDate: {
            type: 'string',
            format: 'date-time',
            example: '2025-11-04T10:00:00.000Z',
          },
          isActive: { type: 'boolean', example: true },
          createdAt: {
            type: 'string',
            format: 'date-time',
            example: '2025-11-04T10:00:00.000Z',
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Parámetros de paginación inválidos.',
  })
  @ApiResponse({
    status: 403,
    description: 'Usuario no tiene membresía activa en ningún gym.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 403 },
        message: {
          type: 'string',
          example: 'User does not have an active gym membership',
        },
        error: { type: 'string', example: 'Forbidden' },
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor.',
  })
  findAll(@Query() paginationDto: PaginationDto, @GetUser() user: UserEntity) {
    return this.classEnrollmentsService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener una inscripción por ID',
    description:
      'Retorna la información completa de una inscripción específica.',
  })
  @ApiParam({
    name: 'id',
    type: 'string',
    format: 'uuid',
    description: 'UUID de la inscripción',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiResponse({
    status: 200,
    description: 'Inscripción encontrada exitosamente.',
    schema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        classId: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        userGymId: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        status: {
          type: 'string',
          enum: ['ENROLLED', 'ATTENDED', 'ABSENT', 'CANCELLED'],
          example: 'ENROLLED',
        },
        enrollmentDate: {
          type: 'string',
          format: 'date-time',
          example: '2025-11-04T10:00:00.000Z',
        },
        isActive: { type: 'boolean', example: true },
        isDeleted: { type: 'boolean', example: false },
        createdAt: {
          type: 'string',
          format: 'date-time',
          example: '2025-11-04T10:00:00.000Z',
        },
        updatedAt: {
          type: 'string',
          format: 'date-time',
          example: '2025-11-04T10:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'ID inválido (no es un UUID válido).',
  })
  @ApiResponse({
    status: 403,
    description: 'Usuario no tiene membresía activa en ningún gym.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 403 },
        message: {
          type: 'string',
          example: 'User does not have an active gym membership',
        },
        error: { type: 'string', example: 'Forbidden' },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Inscripción no encontrada.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 404 },
        message: {
          type: 'string',
          example:
            'ClassEnrollment with ID 3fa85f64-5717-4562-b3fc-2c963f66afa6 not found',
        },
        error: { type: 'string', example: 'Not Found' },
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor.',
  })
  findOne(@Param('id', ParseUUIDPipe) id: string, @GetUser() user: UserEntity) {
    return this.classEnrollmentsService.findOne(id, user);
  }

  @Patch(':id')
  @Auth(
    ValidRoles.super_admin,
    ValidRoles.admin,
    ValidRoles.coach,
    ValidRoles.member,
  )
  @ApiOperation({
    summary: 'Actualizar una inscripción',
    description:
      'Actualiza la información de una inscripción existente. ' +
      'Comúnmente usado para cambiar el estado (ej: ENROLLED → ATTENDED).',
  })
  @ApiParam({
    name: 'id',
    type: 'string',
    format: 'uuid',
    description: 'UUID de la inscripción a actualizar',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiResponse({
    status: 200,
    description: 'Inscripción actualizada exitosamente.',
    schema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        classId: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        userGymId: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        status: {
          type: 'string',
          enum: ['ENROLLED', 'ATTENDED', 'ABSENT', 'CANCELLED'],
          example: 'ATTENDED',
          description: 'Estado actualizado',
        },
        updatedAt: {
          type: 'string',
          format: 'date-time',
          example: '2025-11-04T14:30:00.000Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos.',
  })
  @ApiResponse({
    status: 403,
    description:
      'Usuario no tiene membresía activa en ningún gym o intenta modificar inscripción de otro usuario.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 403 },
        message: {
          type: 'string',
          example: 'User does not have an active gym membership',
        },
        error: { type: 'string', example: 'Forbidden' },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Inscripción no encontrada.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor.',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateClassEnrollmentDto: UpdateClassEnrollmentDto,
    @GetUser() user: UserEntity,
  ) {
    return this.classEnrollmentsService.update(
      id,
      updateClassEnrollmentDto,
      user,
    );
  }

  @Delete(':id')
  @Auth(
    ValidRoles.super_admin,
    ValidRoles.admin,
    ValidRoles.coach,
    ValidRoles.member,
  )
  @ApiOperation({
    summary: 'Eliminar una inscripción (soft delete)',
    description:
      'Realiza un soft delete de la inscripción marcándola como eliminada (isDeleted=true, isActive=false). ' +
      'El registro permanece en la base de datos para auditoría.',
  })
  @ApiParam({
    name: 'id',
    type: 'string',
    format: 'uuid',
    description: 'UUID de la inscripción a eliminar',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiResponse({
    status: 200,
    description: 'Inscripción eliminada exitosamente (soft delete).',
    schema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        classId: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        userGymId: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        status: { type: 'string', example: 'CANCELLED' },
        isActive: { type: 'boolean', example: false },
        isDeleted: { type: 'boolean', example: true },
        updatedAt: {
          type: 'string',
          format: 'date-time',
          example: '2025-11-04T15:00:00.000Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'ID inválido.',
  })
  @ApiResponse({
    status: 403,
    description:
      'Usuario no tiene membresía activa en ningún gym o intenta eliminar inscripción de otro usuario.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 403 },
        message: {
          type: 'string',
          example: 'User does not have an active gym membership',
        },
        error: { type: 'string', example: 'Forbidden' },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Inscripción no encontrada.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor.',
  })
  remove(@Param('id', ParseUUIDPipe) id: string, @GetUser() user: UserEntity) {
    return this.classEnrollmentsService.remove(id, user);
  }
}
