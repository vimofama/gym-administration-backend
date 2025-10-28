import { Injectable } from '@nestjs/common';
import { CreateClassEnrollmentDto } from './dto/create-class-enrollment.dto';
import { UpdateClassEnrollmentDto } from './dto/update-class-enrollment.dto';

@Injectable()
export class ClassEnrollmentsService {
  create(createClassEnrollmentDto: CreateClassEnrollmentDto) {
    return 'This action adds a new classEnrollment';
  }

  findAll() {
    return `This action returns all classEnrollments`;
  }

  findOne(id: number) {
    return `This action returns a #${id} classEnrollment`;
  }

  update(id: number, updateClassEnrollmentDto: UpdateClassEnrollmentDto) {
    return `This action updates a #${id} classEnrollment`;
  }

  remove(id: number) {
    return `This action removes a #${id} classEnrollment`;
  }
}
