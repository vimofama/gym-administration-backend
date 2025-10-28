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
import { GymsService } from './gyms.service';
import { CreateGymDto } from './dto/create-gym.dto';
import { UpdateGymDto } from './dto/update-gym.dto';
import { PaginationDto } from '@/common';
import {
  ApiTags,
  ApiOperation,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiQuery,
  ApiParam,
  ApiBody,
  getSchemaPath,
} from '@nestjs/swagger';

@Controller('gyms')
@ApiTags('Gyms')
export class GymsController {
  constructor(private readonly gymsService: GymsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear un gimnasio' })
  @ApiBody({ type: CreateGymDto })
  @ApiCreatedResponse({
    description: 'Gimnasio creado',
    schema: {
      allOf: [
        { $ref: getSchemaPath(CreateGymDto) },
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
  create(@Body() createGymDto: CreateGymDto) {
    return this.gymsService.create(createGymDto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar gimnasios (paginado)' })
  @ApiOkResponse({
    description: 'Lista paginada de gimnasios',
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
          items: { $ref: getSchemaPath(CreateGymDto) },
        },
      },
    },
  })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.gymsService.findAll(paginationDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un gimnasio por id' })
  @ApiParam({
    name: 'id',
    description: 'UUID del gimnasio',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiOkResponse({
    description: 'Gimnasio encontrado',
    schema: { $ref: getSchemaPath(CreateGymDto) },
  })
  @ApiNotFoundResponse({ description: 'Gimnasio no encontrado' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.gymsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un gimnasio' })
  @ApiParam({
    name: 'id',
    description: 'UUID del gimnasio',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiBody({ type: UpdateGymDto })
  @ApiOkResponse({
    description: 'Gimnasio actualizado',
    schema: { $ref: getSchemaPath(CreateGymDto) },
  })
  @ApiBadRequestResponse({ description: 'Datos inválidos o estado inválido' })
  @ApiNotFoundResponse({ description: 'Gimnasio no encontrado' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateGymDto: UpdateGymDto,
  ) {
    return this.gymsService.update(id, updateGymDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar (soft) un gimnasio' })
  @ApiParam({
    name: 'id',
    description: 'UUID del gimnasio',
    example: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
  })
  @ApiOkResponse({
    description: 'Gimnasio eliminado (soft)',
    schema: { $ref: getSchemaPath(CreateGymDto) },
  })
  @ApiNotFoundResponse({ description: 'Gimnasio no encontrado' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.gymsService.remove(id);
  }
}
