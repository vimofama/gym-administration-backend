import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Auth, GetUser } from './decorators';
import { UserEntity } from '@/users/entities/user.entity';
import { ValidRoles } from './interfaces';
import { AuthGuard } from '@nestjs/passport';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Login de usuario',
    description:
      'Autentica un usuario con email y contraseña. Retorna access token (15 min) y refresh token (7 días).',
  })
  @ApiResponse({
    status: 200,
    description: 'Login exitoso. Retorna información del usuario autenticado y tokens JWT.',
    schema: {
      type: 'object',
      properties: {
        user: {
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
              nullable: true,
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
              example: '2025-10-26T15:00:00.000Z',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              example: '2025-10-26T15:00:00.000Z',
            },
          },
          description: 'Información completa del usuario autenticado (sin contraseña)',
        },
        access_token: {
          type: 'string',
          example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          description: 'Access token JWT válido por 15 minutos',
        },
        refresh_token: {
          type: 'string',
          example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          description: 'Refresh token JWT válido por 7 días',
        },
      },
      required: ['user', 'access_token', 'refresh_token'],
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Credenciales inválidas o usuario inactivo.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 401 },
        message: { type: 'string', example: 'Invalid credentials' },
        error: { type: 'string', example: 'Unauthorized' },
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor durante el login.',
  })
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Refrescar access token',
    description:
      'Genera un nuevo par de tokens (access + refresh) usando un refresh token válido. ' +
      'El refresh token anterior sigue siendo válido hasta su expiración (stateless).',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        refresh_token: {
          type: 'string',
          example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          description: 'Refresh token JWT obtenido en el login',
        },
      },
      required: ['refresh_token'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Tokens refrescados exitosamente. Retorna información del usuario actualizada y nuevos tokens.',
    schema: {
      type: 'object',
      properties: {
        user: {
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
              nullable: true,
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
              example: '2025-10-26T15:00:00.000Z',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              example: '2025-10-26T15:00:00.000Z',
            },
          },
          description: 'Información completa del usuario (sin contraseña)',
        },
        access_token: {
          type: 'string',
          example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          description: 'Nuevo access token válido por 15 minutos',
        },
        refresh_token: {
          type: 'string',
          example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          description: 'Nuevo refresh token válido por 7 días',
        },
      },
      required: ['user', 'access_token', 'refresh_token'],
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Refresh token inválido, expirado o usuario no encontrado.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 401 },
        message: { type: 'string', example: 'Invalid refresh token' },
        error: { type: 'string', example: 'Unauthorized' },
      },
    },
  })
  @ApiResponse({
    status: 500,
    description: 'Error interno del servidor durante el refresh.',
  })
  refreshToken(@Body('refresh_token') refreshToken: string) {
    return this.authService.refreshToken(refreshToken);
  }

  @UseGuards(AuthGuard())
  @Get('profile')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Obtener perfil del usuario autenticado',
    description:
      'Retorna la información completa del usuario actualmente autenticado (sin contraseña).',
  })
  @ApiResponse({
    status: 200,
    description: 'Perfil del usuario obtenido exitosamente.',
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
  @ApiResponse({
    status: 401,
    description: 'No autenticado. Token inválido, expirado o no proporcionado.',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 401 },
        message: { type: 'string', example: 'Unauthorized' },
      },
    },
  })
  getProfile(@Request() req) {
    return req.user;
  }

  @Get('private')
  @Auth(ValidRoles.member, ValidRoles.admin)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Ruta privada de ejemplo',
    description:
      'Endpoint de prueba protegido por autenticación y rol de usuario. ' +
      'Requiere rol MEMBER o superior.',
  })
  @ApiResponse({
    status: 200,
    description: 'Acceso autorizado. Retorna confirmación y datos del usuario.',
    schema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean', example: true },
        user: {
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
            role: { type: 'string', example: 'MEMBER' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'No autenticado o token inválido.',
  })
  @ApiResponse({
    status: 403,
    description:
      'Acceso denegado. El usuario no tiene el rol requerido (MEMBER).',
    schema: {
      type: 'object',
      properties: {
        statusCode: { type: 'number', example: 403 },
        message: {
          type: 'string',
          example: 'Forbidden resource - User needs a valid role',
        },
        error: { type: 'string', example: 'Forbidden' },
      },
    },
  })
  privateRoute(@GetUser() user: UserEntity) {
    return {
      ok: true,
      user,
    };
  }
}
