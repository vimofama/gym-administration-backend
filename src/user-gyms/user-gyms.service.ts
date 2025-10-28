import { Injectable } from '@nestjs/common';
import { CreateUserGymDto } from './dto/create-user-gym.dto';
import { UpdateUserGymDto } from './dto/update-user-gym.dto';

@Injectable()
export class UserGymsService {
  create(createUserGymDto: CreateUserGymDto) {
    return 'This action adds a new userGym';
  }

  findAll() {
    return `This action returns all userGyms`;
  }

  findOne(id: number) {
    return `This action returns a #${id} userGym`;
  }

  update(id: number, updateUserGymDto: UpdateUserGymDto) {
    return `This action updates a #${id} userGym`;
  }

  remove(id: number) {
    return `This action removes a #${id} userGym`;
  }
}
