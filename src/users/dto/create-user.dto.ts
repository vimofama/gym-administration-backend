import {
  IsEmail,
  IsString,
  IsOptional,
  IsEnum,
  MinLength,
  IsPhoneNumber,
  IsDate,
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
    description: 'Fecha de nacimiento',
    example: '1990-01-01',
    type: Date,
    format: 'date',
  })
  @IsOptional()
  @IsDate()
  dateOfBirth?: Date;

  @ApiPropertyOptional({
    description: 'Rol del usuario',
    enum: ['SUPER_ADMIN', 'ADMIN', 'COACH', 'MEMBER'],
    example: 'MEMBER',
  })
  @IsOptional()
  @IsEnum(['SUPER_ADMIN', 'ADMIN', 'COACH', 'MEMBER'])
  role?: 'SUPER_ADMIN' | 'ADMIN' | 'COACH' | 'MEMBER';
}
