import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsEmail, IsPhoneNumber } from 'class-validator';

export class CreateGymDto {
  @ApiProperty({
    description: 'Nombre del gimnasio',
    example: 'CrossFit Centro',
    type: String,
    required: true,
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'Descripción breve del gimnasio',
    example: 'Gimnasio especializado en CrossFit y entrenamiento funcional',
    type: String,
    required: false,
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'Dirección física del gimnasio',
    example: 'Calle Falsa 123',
    type: String,
    required: true,
  })
  @IsString()
  address: string;

  @ApiProperty({
    description: 'Ciudad donde se ubica el gimnasio',
    example: 'Madrid',
    type: String,
    required: true,
  })
  @IsString()
  city: string;

  @ApiProperty({
    description: 'Provincia/estado (opcional)',
    example: 'Comunidad de Madrid',
    type: String,
    required: false,
  })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiProperty({
    description: 'País donde se ubica el gimnasio',
    example: 'España',
    type: String,
    required: true,
  })
  @IsString()
  country: string;

  @ApiProperty({
    description: 'Código postal (opcional)',
    example: '28013',
    type: String,
    required: false,
  })
  @IsOptional()
  @IsString()
  zipCode?: string;

  @ApiProperty({
    description: 'Teléfono de contacto en formato internacional',
    example: '+34123456789',
    type: String,
    required: true,
  })
  @IsPhoneNumber()
  phone: string;

  @ApiProperty({
    description: 'Email de contacto del gimnasio',
    example: 'info@crossfitcentro.com',
    type: String,
    required: true,
  })
  @IsEmail()
  email: string;
}
