import { PartialType } from '@nestjs/swagger';
import { CreateUserDto, CreateUserGymDto } from './create-user.dto';

export class UpdateUserDto extends PartialType(CreateUserDto) {}

export class UpdateUserGymDto extends PartialType(CreateUserGymDto) {}
