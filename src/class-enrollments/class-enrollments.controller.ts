import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { ClassEnrollmentsService } from './class-enrollments.service';
import { CreateClassEnrollmentDto } from './dto/create-class-enrollment.dto';
import { UpdateClassEnrollmentDto } from './dto/update-class-enrollment.dto';

@Controller('class-enrollments')
export class ClassEnrollmentsController {
  constructor(
    private readonly classEnrollmentsService: ClassEnrollmentsService,
  ) {}

  @Post()
  create(@Body() createClassEnrollmentDto: CreateClassEnrollmentDto) {
    return this.classEnrollmentsService.create(createClassEnrollmentDto);
  }

  @Get()
  findAll() {
    return this.classEnrollmentsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.classEnrollmentsService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateClassEnrollmentDto: UpdateClassEnrollmentDto,
  ) {
    return this.classEnrollmentsService.update(+id, updateClassEnrollmentDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.classEnrollmentsService.remove(+id);
  }
}
