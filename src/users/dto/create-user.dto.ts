import {
  IsEmail,
  IsString,
  IsOptional,
  IsEnum,
  MinLength,
  IsDate,
  Matches,
  IsNotEmpty,
  Contains,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    description: 'Correo electrónico del usuario',
    example: 'user@example.com',
    type: String,
  })
  @IsNotEmpty({ message: 'El email es obligatorio' })
  @IsEmail(
    { require_tld: true },
    { message: 'Debe proporcionar un correo electrónico válido con dominio' },
  )
  @Contains('@', { message: 'El email debe contener @' })
  email: string;

  @ApiProperty({
    description:
      'Contraseña (mínimo 6 caracteres, debe contener al menos una mayúscula, una minúscula, un número y un carácter especial)',
    example: 'P@ssw0rd',
    minLength: 6,
  })
  @IsString()
  @MinLength(6, {
    message: 'La contraseña debe tener al menos 6 caracteres',
  })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$/, {
    message:
      'La contraseña debe contener al menos una mayúscula, una minúscula, un número y un carácter especial',
  })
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
  @IsString()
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
