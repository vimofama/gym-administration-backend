import { PartialType } from '@nestjs/swagger';
import { CreateUserGymDto } from './create-user-gym.dto';

export class UpdateUserGymDto extends PartialType(CreateUserGymDto) {}
