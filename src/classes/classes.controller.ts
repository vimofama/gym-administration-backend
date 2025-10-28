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
  ApiNotFoundResponse,
  ApiParam,
  ApiBody,
  getSchemaPath,
} from '@nestjs/swagger';

@Controller('classes')
@ApiTags('Classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Post()
  @ApiOperation({ summary: 'Crear una clase' })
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
  create(@Body() createClassDto: CreateClassDto): Promise<ClassEntity> {
    return this.classesService.create(createClassDto);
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
  findAll(@Query() paginationDto: PaginationDto): Promise<findAllResponse> {
    return this.classesService.findAll(paginationDto);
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
  @ApiNotFoundResponse({ description: 'Clase no encontrada' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<ClassEntity> {
    return this.classesService.findOne(id);
  }

  @Patch(':id')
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
  @ApiNotFoundResponse({ description: 'Clase no encontrada' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateClassDto: UpdateClassDto,
  ): Promise<ClassEntity> {
    return this.classesService.update(id, updateClassDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar (soft) una clase' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la clase',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiOkResponse({
    description: 'Clase eliminada (soft)',
    schema: { $ref: getSchemaPath(CreateClassDto) },
  })
  @ApiNotFoundResponse({ description: 'Clase no encontrada' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<ClassEntity> {
    return this.classesService.remove(id);
  }
}
