import {
  IsEmail,
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  MinLength,
  IsPhoneNumber,
  IsUUID,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    description: 'Correo electrónico del usuario',
    example: 'user@example.com',
    type: String,
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: 'Contraseña (mínimo 6 caracteres)',
    example: 'P@ssw0rd',
    minLength: 6,
  })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ description: 'Nombre', example: 'Juan' })
  @IsString()
  firstName: string;

  @ApiProperty({ description: 'Apellido', example: 'Pérez' })
  @IsString()
  lastName: string;

  @ApiPropertyOptional({
    description: 'Teléfono en formato internacional',
    example: '+34123456789',
  })
  @IsOptional()
  @IsPhoneNumber()
  phone?: string;

  @ApiPropertyOptional({
    description: 'Fecha de nacimiento (ISO 8601)',
    example: '1990-01-01',
    type: String,
    format: 'date',
  })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({
    description: 'Rol del usuario',
    enum: ['SUPER_ADMIN', 'ADMIN', 'COACH', 'MEMBER'],
    example: 'MEMBER',
  })
  @IsOptional()
  @IsEnum(['SUPER_ADMIN', 'ADMIN', 'COACH', 'MEMBER'])
  role?: 'SUPER_ADMIN' | 'ADMIN' | 'COACH' | 'MEMBER';
}

export class CreateUserGymDto {
  @ApiProperty({
    description: 'UUID del usuario',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    format: 'uuid',
  })
  @IsUUID()
  userId: string;

  @ApiProperty({
    description: 'UUID del gimnasio',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afb7',
    format: 'uuid',
  })
  @IsUUID()
  gymId: string;

  @ApiPropertyOptional({
    description: 'Tipo de membresía (opcional)',
    example: 'monthly',
  })
  @IsOptional()
  @IsString()
  membershipType?: string;

  @ApiPropertyOptional({
    description: 'Estado de la membresía',
    enum: ['ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED'],
    example: 'ACTIVE',
  })
  @IsOptional()
  @IsEnum(['ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED'])
  membershipStatus?: 'ACTIVE' | 'PENDING' | 'PAUSED' | 'CANCELLED' | 'EXPIRED';

  @ApiPropertyOptional({
    description: 'Fecha de inicio de la membresía (ISO 8601)',
    example: '2025-10-01',
    type: String,
    format: 'date',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'Fecha de fin de la membresía (ISO 8601)',
    example: '2026-10-01',
    type: String,
    format: 'date',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}
