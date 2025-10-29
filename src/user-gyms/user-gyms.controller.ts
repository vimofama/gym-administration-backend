import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { UserGymsService } from './user-gyms.service';
import { CreateUserGymDto } from './dto/create-user-gym.dto';
import { UpdateUserGymDto } from './dto/update-user-gym.dto';
import { PaginationDto } from '@/common';

@Controller('user-gyms')
export class UserGymsController {
  constructor(private readonly userGymsService: UserGymsService) {}

  @Post()
  create(@Body() createUserGymDto: CreateUserGymDto) {
    return this.userGymsService.create(createUserGymDto);
  }

  @Get()
  findAll(@Query() paginationDto: PaginationDto) {
    return this.userGymsService.findAll(paginationDto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.userGymsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserGymDto: UpdateUserGymDto,
  ) {
    return this.userGymsService.update(id, updateUserGymDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.userGymsService.remove(id);
  }
}
