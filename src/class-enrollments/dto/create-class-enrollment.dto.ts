import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsOptional, IsEnum, IsDateString } from 'class-validator';

export class CreateClassEnrollmentDto {
  @ApiProperty({
    description: 'UUID de la clase',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afb8',
    format: 'uuid',
  })
  @IsUUID()
  classId: string;

  @ApiProperty({
    description: 'UUID del usuario',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
    format: 'uuid',
  })
  @IsUUID()
  userId: string;

  @ApiPropertyOptional({
    description: 'Estado de la matrícula',
    enum: ['ENROLLED', 'ATTENDED', 'ABSENT', 'CANCELLED'],
    example: 'ENROLLED',
  })
  @IsOptional()
  @IsEnum(['ENROLLED', 'ATTENDED', 'ABSENT', 'CANCELLED'])
  status?: 'ENROLLED' | 'ATTENDED' | 'ABSENT' | 'CANCELLED';

  @ApiPropertyOptional({
    description: 'Fecha de la matrícula (ISO 8601)',
    example: '2025-10-26T11:00:00Z',
    type: String,
    format: 'date-time',
  })
  @IsOptional()
  @IsDateString()
  enrollmentDate?: string;
}
