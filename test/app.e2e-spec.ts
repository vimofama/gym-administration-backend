import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import request from 'supertest';

import { AppModule } from './../src/app.module';

describe('Auth & Gyms Flow (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Authentication Flow', () => {
    it('should login successfully with SUPER_ADMIN credentials', async () => {
      const loginDto = {
        email: 'test@google.com',
        password: '123456',
      };

      const response = await request(app.getHttpServer())
        .post('/auth')
        .send(loginDto)
        .expect(200);

      // Verificar estructura de la respuesta
      expect(response.body).toHaveProperty('access_token');
      expect(response.body).toHaveProperty('refresh_token');

      // Verificar que los tokens sean strings no vacíos
      expect(typeof response.body.access_token).toBe('string');
      expect(response.body.access_token.length).toBeGreaterThan(0);
      expect(typeof response.body.refresh_token).toBe('string');
      expect(response.body.refresh_token.length).toBeGreaterThan(0);

      // Guardar token para los siguientes tests
      accessToken = response.body.access_token;
    });

    it('should fail login with invalid credentials', async () => {
      const loginDto = {
        email: 'test@google.com',
        password: 'wrong_password',
      };

      await request(app.getHttpServer())
        .post('/auth')
        .send(loginDto)
        .expect(401);
    });
  });

  describe('Gyms Management Flow', () => {
    it('should get all gyms as SUPER_ADMIN', async () => {
      const response = await request(app.getHttpServer())
        .get('/gyms')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      // Verificar que la respuesta tenga la estructura correcta
      expect(response.body).toHaveProperty('meta');
      expect(response.body).toHaveProperty('data');

      // Verificar metadata de paginación
      expect(response.body.meta).toHaveProperty('total');
      expect(response.body.meta).toHaveProperty('page');
      expect(response.body.meta).toHaveProperty('lastPage');

      // Verificar que data sea un array
      expect(Array.isArray(response.body.data)).toBe(true);

      // Verificar que hay al menos 2 gimnasios
      expect(response.body.data.length).toBeGreaterThanOrEqual(2);

      // Verificar estructura de los gimnasios
      const gyms = response.body.data;

      // Verificar que los gimnasios esperados estén en la respuesta
      const gymNames = gyms.map((gym: any) => gym.name);
      expect(gymNames).toContain('Tillman - Robel');
      expect(gymNames).toContain('Hickle - Metz');

      // Verificar gimnasio 1: Tillman - Robel
      const tillmanGym = gyms.find(
        (gym: any) => gym.name === 'Tillman - Robel',
      );
      expect(tillmanGym).toBeDefined();
      expect(tillmanGym).toMatchObject({
        id: '3579bca4-77a6-46d7-b6e0-37b4417bab7f',
        name: 'Tillman - Robel',
        address: '36190 Jacobs Square',
        city: 'West Alfonso',
        country: "Cote d'Ivoire",
        phone: '+593999999999',
        email: 'Trudie.Leuschke10@gmail.com',
        isActive: true,
        isDeleted: false,
      });
      expect(tillmanGym).toHaveProperty('createdAt');
      expect(tillmanGym).toHaveProperty('updatedAt');

      // Verificar gimnasio 2: Hickle - Metz
      const hickleGym = gyms.find((gym: any) => gym.name === 'Hickle - Metz');
      expect(hickleGym).toBeDefined();
      expect(hickleGym).toMatchObject({
        id: '6371deae-cc29-4726-a35c-d1ac744906e2',
        name: 'Hickle - Metz',
        address: '42712 Hobart Keys',
        city: 'Port Wilfrid',
        country: 'Saint Barthelemy',
        phone: '+593999999999',
        email: 'Gudrun.Dickinson93@yahoo.com',
        isActive: true,
        isDeleted: false,
      });
      expect(hickleGym).toHaveProperty('createdAt');
      expect(hickleGym).toHaveProperty('updatedAt');

      // Verificar propiedades comunes de todos los gimnasios
      gyms.forEach((gym: any) => {
        expect(gym).toHaveProperty('id');
        expect(gym).toHaveProperty('name');
        expect(gym).toHaveProperty('address');
        expect(gym).toHaveProperty('city');
        expect(gym).toHaveProperty('country');
        expect(gym).toHaveProperty('phone');
        expect(gym).toHaveProperty('email');
        expect(gym).toHaveProperty('isActive');
        expect(gym).toHaveProperty('isDeleted');
        expect(gym).toHaveProperty('createdAt');
        expect(gym).toHaveProperty('updatedAt');

        // Validar tipos
        expect(typeof gym.id).toBe('string');
        expect(typeof gym.name).toBe('string');
        expect(typeof gym.isActive).toBe('boolean');
        expect(typeof gym.isDeleted).toBe('boolean');

        // Verificar formato UUID
        expect(gym.id).toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
        );

        // Verificar que solo están activos y no eliminados
        expect(gym.isActive).toBe(true);
        expect(gym.isDeleted).toBe(false);
      });
    });

    it('should fail to get gyms without authentication', async () => {
      await request(app.getHttpServer()).get('/gyms').expect(401);
    });

    it('should fail to get gyms with invalid token', async () => {
      await request(app.getHttpServer())
        .get('/gyms')
        .set('Authorization', 'Bearer invalid_token_here')
        .expect(401);
    });

    it('should get a specific gym by id', async () => {
      const gymId = '3579bca4-77a6-46d7-b6e0-37b4417bab7f';

      const response = await request(app.getHttpServer())
        .get(`/gyms/${gymId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        id: gymId,
        name: 'Tillman - Robel',
        address: '36190 Jacobs Square',
        city: 'West Alfonso',
        country: "Cote d'Ivoire",
        phone: '+593999999999',
        email: 'Trudie.Leuschke10@gmail.com',
        isActive: true,
        isDeleted: false,
      });
    });
  });

  describe('Complete Flow: Login → Get Gyms → Verify Data', () => {
    it('should complete the entire flow successfully', async () => {
      // Step 1: Login as SUPER_ADMIN
      const loginResponse = await request(app.getHttpServer())
        .post('/auth')
        .send({
          email: 'test@google.com',
          password: '123456',
        })
        .expect(200);

      const token = loginResponse.body.access_token;
      const refreshToken = loginResponse.body.refresh_token;

      // Verificar que se obtuvieron los tokens
      expect(token).toBeDefined();
      expect(refreshToken).toBeDefined();

      // Step 2: Get all gyms using the token
      const gymsResponse = await request(app.getHttpServer())
        .get('/gyms')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Step 3: Verify gyms data
      expect(gymsResponse.body).toHaveProperty('data');
      expect(gymsResponse.body).toHaveProperty('meta');
      const gyms = gymsResponse.body.data;

      expect(gyms.length).toBeGreaterThanOrEqual(2);

      // Verificar que ambos gimnasios esperados están presentes
      const gymIds = gyms.map((gym: any) => gym.id);
      expect(gymIds).toContain('3579bca4-77a6-46d7-b6e0-37b4417bab7f');
      expect(gymIds).toContain('6371deae-cc29-4726-a35c-d1ac744906e2');

      // Step 4: Verify user can access specific gym details
      const specificGymResponse = await request(app.getHttpServer())
        .get('/gyms/3579bca4-77a6-46d7-b6e0-37b4417bab7f')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(specificGymResponse.body.name).toBe('Tillman - Robel');

      // Step 5: Refresh token using the refresh_token
      const refreshResponse = await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({ refresh_token: refreshToken })
        .expect(200);

      // Verificar que se obtienen nuevos tokens
      expect(refreshResponse.body).toHaveProperty('access_token');
      expect(refreshResponse.body).toHaveProperty('refresh_token');
      expect(typeof refreshResponse.body.access_token).toBe('string');
      expect(refreshResponse.body.access_token.length).toBeGreaterThan(0);
      expect(typeof refreshResponse.body.refresh_token).toBe('string');
      expect(refreshResponse.body.refresh_token.length).toBeGreaterThan(0);

      // Step 6: Verify new token works by accessing gyms again
      const newToken = refreshResponse.body.access_token;
      const gymsWithNewTokenResponse = await request(app.getHttpServer())
        .get('/gyms')
        .set('Authorization', `Bearer ${newToken}`)
        .expect(200);

      // Verificar que el nuevo token funciona correctamente
      expect(gymsWithNewTokenResponse.body).toHaveProperty('data');
      expect(Array.isArray(gymsWithNewTokenResponse.body.data)).toBe(true);
      expect(gymsWithNewTokenResponse.body.data.length).toBeGreaterThanOrEqual(2);
    });
  });
});
