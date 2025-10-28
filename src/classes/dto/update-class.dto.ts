import { PartialType } from '@nestjs/swagger';
import { CreateClassDto, CreateClassEnrollmentDto } from './create-class.dto';

export class UpdateClassDto extends PartialType(CreateClassDto) {}

export class UpdateClassEnrollmentDto extends PartialType(
  CreateClassEnrollmentDto,
) {}
