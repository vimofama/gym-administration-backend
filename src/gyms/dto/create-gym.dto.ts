import { IsString, IsOptional, IsEmail, IsPhoneNumber } from 'class-validator';

export class CreateGymDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  address: string;

  @IsString()
  city: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsString()
  country: string;

  @IsOptional()
  @IsString()
  zipCode?: string;

  @IsPhoneNumber()
  phone: string;

  @IsEmail()
  email: string;
}