import { IsString, IsUUID, IsInt, IsDateString, IsEnum, IsOptional, Min, Matches } from 'class-validator';

export class CreateClassDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsUUID()
  gymId: string;

  @IsUUID()
  instructorId: string;

  @IsInt()
  @Min(1)
  capacity: number;

  @IsInt()
  @Min(1)
  duration: number;

  @IsEnum(['beginner', 'intermediate', 'advanced'])
  difficulty: string;

  @IsDateString()
  date: string;

  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'startTime must be in HH:mm format',
  })
  startTime: string;

  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'endTime must be in HH:mm format',
  })
  endTime: string;

  @IsOptional()
  @IsEnum(['SCHEDULED', 'ONGOING', 'COMPLETED', 'CANCELLED'])
  status?: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
}

export class CreateClassEnrollmentDto {
  @IsUUID()
  classId: string;

  @IsUUID()
  userId: string;

  @IsOptional()
  @IsEnum(['ENROLLED', 'ATTENDED', 'ABSENT', 'CANCELLED'])
  status?: 'ENROLLED' | 'ATTENDED' | 'ABSENT' | 'CANCELLED';

  @IsOptional()
  @IsDateString()
  enrollmentDate?: string;
}