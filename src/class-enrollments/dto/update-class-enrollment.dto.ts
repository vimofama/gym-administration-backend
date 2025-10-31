import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum } from 'class-validator';

export class UpdateClassEnrollmentDto {
  @ApiPropertyOptional({
    description: 'Estado de la matrícula',
    enum: ['ENROLLED', 'ATTENDED', 'ABSENT', 'CANCELLED'],
    example: 'ENROLLED',
  })
  @IsOptional()
  @IsEnum(['ENROLLED', 'ATTENDED', 'ABSENT', 'CANCELLED'])
  status?: 'ENROLLED' | 'ATTENDED' | 'ABSENT' | 'CANCELLED';
}
