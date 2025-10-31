import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ClassEnrollmentsService } from './class-enrollments.service';
import { CreateClassEnrollmentDto } from './dto/create-class-enrollment.dto';
import { UpdateClassEnrollmentDto } from './dto/update-class-enrollment.dto';
import { PaginationDto } from '@/common';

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
  findAll(@Query() paginationDto: PaginationDto) {
    return this.classEnrollmentsService.findAll(paginationDto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.classEnrollmentsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateClassEnrollmentDto: UpdateClassEnrollmentDto,
  ) {
    return this.classEnrollmentsService.update(id, updateClassEnrollmentDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.classEnrollmentsService.remove(id);
  }
}
