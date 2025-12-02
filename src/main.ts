import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const port = process.env.PORT || 3000;

  const app = await NestFactory.create(AppModule);

  app.enableCors();

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('CrossFit Administration API')
    .setDescription(
      'API para la gestión de gimnasios CrossFit, usuarios, clases e inscripciones. ' +
        'Incluye autenticación JWT con access tokens y refresh tokens.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Ingresa tu JWT access token',
        in: 'header',
      },
      'JWT-auth', // Este nombre debe coincidir con el usado en @ApiBearerAuth()
    )
    .addTag('Authentication', 'Endpoints de autenticación y gestión de tokens')
    .addTag('Users', 'Gestión de usuarios del sistema')
    .addTag('Gyms', 'Gestión de gimnasios')
    .addTag('Classes', 'Gestión de clases programadas')
    .addTag('User-Gyms', 'Relaciones de membresía usuario-gimnasio')
    .addTag('Class Enrollments', 'Inscripciones de usuarios en clases')
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, documentFactory, {
    jsonDocumentUrl: 'api/docs/json',
  });

  await app.listen(port);
  logger.log(`Application is running on port: ${port}`);
}
bootstrap();
