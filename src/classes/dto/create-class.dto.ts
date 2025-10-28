import {
  IsString,
  IsUUID,
  IsInt,
  IsDateString,
  IsEnum,
  IsOptional,
  Min,
  Matches,
  IsDate,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateClassDto {
  @ApiProperty({ description: 'Nombre de la clase', example: 'WOD Morning' })
  @IsString()
  name: string;

  @ApiPropertyOptional({
    description: 'Descripción de la clase',
    example: 'Entrenamiento de alta intensidad',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    description: 'UUID del gimnasio donde se imparte',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    format: 'uuid',
  })
  @IsUUID()
  gymId: string;

  @ApiProperty({
    description: 'UUID del instructor (userId)',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa7',
    format: 'uuid',
  })
  @IsUUID()
  instructorId: string;

  @ApiProperty({ description: 'Capacidad máxima de la clase', example: 20 })
  @IsInt()
  @Min(1)
  capacity: number;

  @ApiProperty({ description: 'Duración en minutos', example: 60 })
  @IsInt()
  @Min(1)
  duration: number;

  @ApiProperty({
    description: 'Nivel de dificultad',
    enum: ['beginner', 'intermediate', 'advanced'],
    example: 'beginner',
  })
  @IsEnum(['beginner', 'intermediate', 'advanced'])
  difficulty: string;

  @ApiProperty({
    description: 'Fecha de la clase',
    example: '2025-10-26T00:00:00.000Z',
    type: Date,
  })
  @Type(() => Date)
  @IsDate()
  date: Date;

  @ApiProperty({
    description: 'Hora de inicio en formato HH:mm',
    example: '09:00',
  })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'startTime must be in HH:mm format',
  })
  startTime: string;

  @ApiProperty({
    description: 'Hora de fin en formato HH:mm',
    example: '10:00',
  })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'endTime must be in HH:mm format',
  })
  endTime: string;

  @ApiPropertyOptional({
    description: 'Estado de la clase',
    enum: ['SCHEDULED', 'ONGOING', 'COMPLETED', 'CANCELLED'],
    example: 'SCHEDULED',
  })
  @IsOptional()
  @IsEnum(['SCHEDULED', 'ONGOING', 'COMPLETED', 'CANCELLED'])
  status?: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
}
