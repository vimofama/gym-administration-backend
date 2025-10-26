import { IsEmail, IsString, IsOptional, IsEnum, IsDateString, MinLength, IsPhoneNumber, IsUUID } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsOptional()
  @IsPhoneNumber()
  phone?: string;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsEnum(['SUPER_ADMIN', 'ADMIN', 'COACH', 'MEMBER'])
  role?: 'SUPER_ADMIN' | 'ADMIN' | 'COACH' | 'MEMBER';
}

export class CreateUserGymDto {
  @IsUUID()
  userId: string;

  @IsUUID()
  gymId: string;

  @IsOptional()
  @IsString()
  membershipType?: string;

  @IsOptional()
  @IsEnum(['ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED'])
  membershipStatus?: 'ACTIVE' | 'PENDING' | 'PAUSED' | 'CANCELLED' | 'EXPIRED';

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}