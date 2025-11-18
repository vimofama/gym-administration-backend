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
import { ClassesService, findAllResponse } from './classes.service';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';
import { PaginationDto } from '@/common';
import { ClassEntity } from '@/classes/entities/class.entity';
import {
  ApiTags,
  ApiOperation,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiParam,
  ApiBody,
  ApiBearerAuth,
  getSchemaPath,
} from '@nestjs/swagger';
import { Auth, GetUser } from '@/auth/decorators';
import { ValidRoles } from '@/auth/interfaces';
import { UserEntity } from '@/users/entities/user.entity';

@ApiTags('Classes')
@ApiBearerAuth('JWT-auth')
@Auth()
@Controller('classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  @Auth(ValidRoles.super_admin, ValidRoles.admin, ValidRoles.coach)
  @ApiOperation({ summary: 'Crear una nueva clase' })
  @ApiBody({ type: CreateClassDto })
  @ApiCreatedResponse({
    description: 'Clase creada',
    schema: {
      allOf: [
        { $ref: getSchemaPath(CreateClassDto) },
        {
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
              example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
            },
            isActive: { type: 'boolean', example: true },
            isDeleted: { type: 'boolean', example: false },
            createdAt: {
              type: 'string',
              format: 'date-time',
              example: '2025-10-26T15:00:00.000Z',
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              example: '2025-10-26T15:00:00.000Z',
            },
          },
        },
      ],
    },
  })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiForbiddenResponse({
    description:
      'Usuario no tiene membresía activa o intenta crear clase para otro gym',
  })
  create(
    @Body() createClassDto: CreateClassDto,
    @GetUser() user: UserEntity,
  ): Promise<ClassEntity> {
    return this.classesService.create(createClassDto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Listar clases (paginado)' })
  @ApiOkResponse({
    description: 'Lista paginada de clases',
    schema: {
      type: 'object',
      properties: {
        meta: {
          type: 'object',
          properties: {
            total: { type: 'integer', example: 100 },
            page: { type: 'integer', example: 1 },
            lastPage: { type: 'integer', example: 10 },
          },
        },
        data: {
          type: 'array',
          items: { $ref: getSchemaPath(CreateClassDto) },
        },
      },
    },
  })
  @ApiForbiddenResponse({
    description: 'Usuario no tiene membresía activa en ningún gym',
  })
  findAll(
    @Query() paginationDto: PaginationDto,
    @GetUser() user: UserEntity,
  ): Promise<findAllResponse> {
    return this.classesService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener una clase por id' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la clase',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiOkResponse({
    description: 'Clase encontrada',
    schema: { $ref: getSchemaPath(CreateClassDto) },
  })
  @ApiForbiddenResponse({
    description: 'Usuario no tiene membresía activa en ningún gym',
  })
  @ApiNotFoundResponse({
    description: 'Clase no encontrada o no pertenece a tu gym',
  })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser() user: UserEntity,
  ): Promise<ClassEntity> {
    return this.classesService.findOne(id, user);
  }

  @Patch(':id')
  @Auth(ValidRoles.super_admin, ValidRoles.admin, ValidRoles.coach)
  @ApiOperation({ summary: 'Actualizar una clase' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la clase',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiBody({ type: UpdateClassDto })
  @ApiOkResponse({
    description: 'Clase actualizada',
    schema: { $ref: getSchemaPath(CreateClassDto) },
  })
  @ApiBadRequestResponse({ description: 'Datos inválidos o estado inválido' })
  @ApiForbiddenResponse({
    description:
      'Usuario no tiene membresía activa o la clase no pertenece a su gym',
  })
  @ApiNotFoundResponse({ description: 'Clase no encontrada' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateClassDto: UpdateClassDto,
    @GetUser() user: UserEntity,
  ): Promise<ClassEntity> {
    return this.classesService.update(id, updateClassDto, user);
  }

  @Delete(':id')
  @Auth(ValidRoles.super_admin, ValidRoles.admin, ValidRoles.coach)
  @ApiOperation({ summary: 'Eliminar (soft delete) una clase' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la clase',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiOkResponse({
    description: 'Clase eliminada correctamente',
    schema: { $ref: getSchemaPath(CreateClassDto) },
  })
  @ApiForbiddenResponse({
    description:
      'Usuario no tiene membresía activa o la clase no pertenece a su gym',
  })
  @ApiNotFoundResponse({ description: 'Clase no encontrada' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @GetUser() user: UserEntity,
  ): Promise<ClassEntity> {
    return this.classesService.remove(id, user);
  }
}
