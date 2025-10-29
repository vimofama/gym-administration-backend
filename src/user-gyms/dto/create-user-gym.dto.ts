import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsOptional, IsString, IsEnum, IsDate } from 'class-validator';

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
    description: 'Fecha de inicio de la membresía',
    example: '2025-10-01',
    type: String,
    format: 'date',
  })
  @IsOptional()
  @IsDate()
  startDate?: Date;

  @ApiPropertyOptional({
    description: 'Fecha de fin de la membresía',
    example: '2026-10-01',
    type: String,
    format: 'date',
  })
  @IsOptional()
  @IsDate()
  endDate?: Date;
}
