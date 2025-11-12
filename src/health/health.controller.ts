import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  MemoryHealthIndicator,
} from '@nestjs/terminus';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { DrizzleHealthIndicator } from './drizzle-health.indicator';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private memory: MemoryHealthIndicator,
    private db: DrizzleHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  @ApiOperation({
    summary: 'Verifica el estado de salud del servidor',
    description:
      'Endpoint de health check que verifica la conectividad de la base de datos y el uso de memoria. ' +
      'Útil para monitoreo y validación de disponibilidad del backend.',
  })
  @ApiResponse({
    status: 200,
    description: 'El servidor y sus dependencias están funcionando correctamente',
    schema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          example: 'ok',
          description: 'Estado general del sistema',
        },
        info: {
          type: 'object',
          description: 'Información de componentes saludables',
          properties: {
            drizzle_database: {
              type: 'object',
              properties: {
                status: {
                  type: 'string',
                  example: 'up',
                },
                message: {
                  type: 'string',
                  example: 'Database is healthy',
                },
              },
            },
            memory_heap: {
              type: 'object',
              properties: {
                status: {
                  type: 'string',
                  example: 'up',
                },
              },
            },
          },
        },
        error: {
          type: 'object',
          description: 'Errores de componentes no saludables (vacío si todo está bien)',
          example: {},
        },
        details: {
          type: 'object',
          description: 'Detalles completos de todos los componentes verificados',
          properties: {
            drizzle_database: {
              type: 'object',
              properties: {
                status: {
                  type: 'string',
                  example: 'up',
                },
                message: {
                  type: 'string',
                  example: 'Database is healthy',
                },
              },
            },
            memory_heap: {
              type: 'object',
              properties: {
                status: {
                  type: 'string',
                  example: 'up',
                },
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 503,
    description: 'El servidor o alguna de sus dependencias no está disponible',
    schema: {
      example: {
        status: 'error',
        info: {
          memory_heap: {
            status: 'up',
          },
        },
        error: {
          drizzle_database: {
            status: 'down',
            message: 'Database check failed',
          },
        },
        details: {
          memory_heap: {
            status: 'up',
          },
          drizzle_database: {
            status: 'down',
            message: 'Database check failed',
          },
        },
      },
    },
  })
  check() {
    return this.health.check([
      () => this.db.isHealthy('drizzle_database'),
      () => this.memory.checkHeap('memory_heap', 150 * 1024 * 1024),
    ]);
  }
}
