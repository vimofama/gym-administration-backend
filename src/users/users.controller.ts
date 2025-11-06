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
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
  ApiForbiddenResponse,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationDto } from '@/common';
import { Auth, GetUser } from '@/auth/decorators';
import { ValidRoles } from '@/auth/interfaces';
import { UserEntity } from './entities/user.entity';

@ApiTags('Users')
@Auth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Auth(ValidRoles.admin, ValidRoles.super_admin)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Crear un nuevo usuario',
    description:
      'Crea un nuevo usuario en el sistema. La contraseña se hashea automáticamente con bcrypt. ' +
      'Requiere rol de ADMIN. Los ADMIN solo pueden crear usuarios para su propio gimnasio.',
  })
  @ApiResponse({
    status: 201,
    description: 'Usuario creado exitosamente.',
    schema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        email: { type: 'string', example: 'john.doe@example.com' },
        firstName: { type: 'string', example: 'John' },
        lastName: { type: 'string', example: 'Doe' },
        phone: { type: 'string', example: '+34123456789' },
        dateOfBirth: {
          type: 'string',
          format: 'date-time',
          example: '1990-01-15T00:00:00.000Z',
        },
        role: {
          type: 'string',
          enum: ['SUPER_ADMIN', 'ADMIN', 'COACH', 'MEMBER'],
          example: 'MEMBER',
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
    description: 'Datos inválidos o email ya existe.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 400 },
        message: {
          type: 'array',
          items: { type: 'string' },
          example: ['email must be an email', 'password is too short'],
        },
        error: { type: 'string', example: 'Bad Request' },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado.',
  })
  @ApiForbiddenResponse({
    description:
      'Acceso denegado. El usuario no tiene membresía activa en ningún gimnasio.',
  })
  @ApiResponse({
    status: 403,
    description: 'Acceso denegado. Requiere rol de ADMIN.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor.',
  })
  create(@Body() createUserDto: CreateUserDto, @GetUser() user: UserEntity) {
    return this.usersService.create(createUserDto, user);
  }

  @Get()
  @Auth(ValidRoles.admin, ValidRoles.super_admin)
  @ApiOperation({
    summary: 'Obtener todos los usuarios',
    description:
      'Lista todos los usuarios con paginación. No retorna contraseñas. ' +
      'Solo incluye usuarios activos (isActive=true, isDeleted=false). ' +
      'Los ADMIN solo ven usuarios de su gimnasio, SUPER_ADMIN ve todos.',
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
    description: 'Lista de usuarios obtenida exitosamente.',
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
          email: { type: 'string', example: 'john.doe@example.com' },
          firstName: { type: 'string', example: 'John' },
          lastName: { type: 'string', example: 'Doe' },
          phone: { type: 'string', example: '+34123456789' },
          role: { type: 'string', example: 'MEMBER' },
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
  @ApiForbiddenResponse({
    description:
      'Acceso denegado. El usuario no tiene membresía activa en ningún gimnasio.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor.',
  })
  findAll(@Query() paginationDto: PaginationDto, @GetUser() user: UserEntity) {
    return this.usersService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Obtener un usuario por ID',
    description:
      'Retorna la información completa de un usuario específico (sin contraseña). ' +
      'Los ADMIN solo pueden ver usuarios de su gimnasio, SUPER_ADMIN puede ver cualquier usuario.',
  })
  @ApiParam({
    name: 'id',
    type: 'string',
    format: 'uuid',
    description: 'UUID del usuario',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuario encontrado exitosamente.',
    schema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        email: { type: 'string', example: 'john.doe@example.com' },
        firstName: { type: 'string', example: 'John' },
        lastName: { type: 'string', example: 'Doe' },
        phone: { type: 'string', example: '+34123456789' },
        dateOfBirth: {
          type: 'string',
          format: 'date-time',
          example: '1990-01-15T00:00:00.000Z',
        },
        role: { type: 'string', example: 'MEMBER' },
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
  @ApiForbiddenResponse({
    description:
      'Acceso denegado. El usuario no tiene membresía activa o el usuario objetivo no pertenece al mismo gimnasio.',
  })
  @ApiResponse({
    status: 404,
    description: 'Usuario no encontrado.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 404 },
        message: {
          type: 'string',
          example:
            'User with ID 3fa85f64-5717-4562-b3fc-2c963f66afa6 not found',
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
    return this.usersService.findOne(id, user);
  }

  @Patch(':id')
  @Auth(ValidRoles.admin, ValidRoles.super_admin)
  @ApiOperation({
    summary: 'Actualizar un usuario',
    description:
      'Actualiza la información de un usuario existente. ' +
      'Si se actualiza la contraseña, se hashea automáticamente. ' +
      'Valida que el email sea único si se está actualizando. ' +
      'Los ADMIN solo pueden actualizar usuarios de su gimnasio, SUPER_ADMIN puede actualizar cualquier usuario.',
  })
  @ApiParam({
    name: 'id',
    type: 'string',
    format: 'uuid',
    description: 'UUID del usuario a actualizar',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuario actualizado exitosamente.',
    schema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        email: { type: 'string', example: 'john.updated@example.com' },
        firstName: { type: 'string', example: 'John' },
        lastName: { type: 'string', example: 'Doe Updated' },
        phone: { type: 'string', example: '+34987654321' },
        role: { type: 'string', example: 'MEMBER' },
        isActive: { type: 'boolean', example: true },
        updatedAt: {
          type: 'string',
          format: 'date-time',
          example: '2025-11-04T12:30:00.000Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos o email ya existe.',
  })
  @ApiForbiddenResponse({
    description:
      'Acceso denegado. El usuario no tiene membresía activa o el usuario objetivo no pertenece al mismo gimnasio.',
  })
  @ApiResponse({
    status: 404,
    description: 'Usuario no encontrado.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor.',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
    @GetUser() user: UserEntity,
  ) {
    return this.usersService.update(id, updateUserDto, user);
  }

  @Delete(':id')
  @Auth(ValidRoles.admin, ValidRoles.super_admin)
  @ApiOperation({
    summary: 'Eliminar un usuario (soft delete)',
    description:
      'Realiza un soft delete del usuario marcándolo como eliminado (isDeleted=true, isActive=false). ' +
      'El registro permanece en la base de datos para auditoría. ' +
      'Los ADMIN solo pueden eliminar usuarios de su gimnasio, SUPER_ADMIN puede eliminar cualquier usuario.',
  })
  @ApiParam({
    name: 'id',
    type: 'string',
    format: 'uuid',
    description: 'UUID del usuario a eliminar',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiResponse({
    status: 200,
    description: 'Usuario eliminado exitosamente (soft delete).',
    schema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          format: 'uuid',
          example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
        },
        email: { type: 'string', example: 'john.doe@example.com' },
        firstName: { type: 'string', example: 'John' },
        lastName: { type: 'string', example: 'Doe' },
        isActive: { type: 'boolean', example: false },
        isDeleted: { type: 'boolean', example: true },
        updatedAt: {
          type: 'string',
          format: 'date-time',
          example: '2025-11-04T12:45:00.000Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'ID inválido.',
  })
  @ApiForbiddenResponse({
    description:
      'Acceso denegado. El usuario no tiene membresía activa o el usuario objetivo no pertenece al mismo gimnasio.',
  })
  @ApiResponse({
    status: 404,
    description: 'Usuario no encontrado.',
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor.',
  })
  remove(@Param('id', ParseUUIDPipe) id: string, @GetUser() user: UserEntity) {
    return this.usersService.remove(id, user);
  }
}
