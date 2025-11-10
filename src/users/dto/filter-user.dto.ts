import { IsOptional, IsEmail, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@/common';

export class FilterUserDto extends PaginationDto {
  @ApiPropertyOptional({
    description: 'Filtrar por rol del usuario',
    enum: ['SUPER_ADMIN', 'ADMIN', 'COACH', 'MEMBER'],
    example: 'COACH',
  })
  @IsOptional()
  @IsEnum(['SUPER_ADMIN', 'ADMIN', 'COACH', 'MEMBER'])
  role?: 'SUPER_ADMIN' | 'ADMIN' | 'COACH' | 'MEMBER';

  @ApiPropertyOptional({
    description: 'Filtrar por email (búsqueda parcial)',
    example: 'coach1',
  })
  @IsOptional()
  @IsEmail()
  email?: string;
}
