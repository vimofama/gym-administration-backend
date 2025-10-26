import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto, CreateUserGymDto } from './create-user.dto';

export class UpdateUserDto extends PartialType(CreateUserDto) {}

export class UpdateUserGymDto extends PartialType(CreateUserGymDto) {}
