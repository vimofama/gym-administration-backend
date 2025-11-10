import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from './../src/app.module';

describe('User-Gyms Module (e2e)', () => {
  let app: INestApplication;
  let superAdminToken: string;
  let adminToken: string;
  let coachToken: string;
  let memberToken: string;
  let createdUserGymId: string;
  let testUserId: string;
  let testGymId: string;
  let adminGymId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Apply global validation pipe (same as main.ts)
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );

    await app.init();

    // Seed database
    await request(app.getHttpServer()).get('/seed').expect(200);

    // Login as different users to get tokens
    const superAdminLogin = await request(app.getHttpServer())
      .post('/auth')
      .send({ email: 'admin@crossfit.com', password: 'Admin123!' })
      .expect(200);
    superAdminToken = superAdminLogin.body.access_token;

    const adminLogin = await request(app.getHttpServer())
      .post('/auth')
      .send({ email: 'admin.gym2@crossfit.com', password: 'Admin123!' })
      .expect(200);
    adminToken = adminLogin.body.access_token;

    const coachLogin = await request(app.getHttpServer())
      .post('/auth')
      .send({ email: 'coach1@crossfit.com', password: 'Coach123!' })
      .expect(200);
    coachToken = coachLogin.body.access_token;

    const memberLogin = await request(app.getHttpServer())
      .post('/auth')
      .send({ email: 'member1@crossfit.com', password: 'Member123!' })
      .expect(200);
    memberToken = memberLogin.body.access_token;

    // Get test user and gym IDs from seed data
    // Create a test user for user-gym relationships
    const userResponse = await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        email: 'testusergym@test.com',
        password: 'Test123!',
        firstName: 'Test',
        lastName: 'UserGym',
        role: 'MEMBER',
      });
    testUserId = userResponse.body.id;

    // Get gym IDs from the seed data
    const gymsResponse = await request(app.getHttpServer())
      .get('/gyms')
      .set('Authorization', `Bearer ${superAdminToken}`);
    // Use second gym for admin (admin.gym2)
    testGymId = gymsResponse.body.data[0].id;

    // Get ADMIN's actual gym ID from their user data
    const adminUserResponse = await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${adminToken}`);
    const adminUserId = adminUserResponse.body.id;

    // Get admin's user-gym to find their gym
    const adminUserGymsResponse = await request(app.getHttpServer())
      .get('/user-gyms')
      .set('Authorization', `Bearer ${superAdminToken}`);
    const adminUserGym = adminUserGymsResponse.body.data.find(
      (ug: any) => ug.userId === adminUserId && ug.isActive,
    );
    adminGymId =
      adminUserGym?.gymId || gymsResponse.body.data[1]?.id || testGymId;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /user-gyms', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .post('/user-gyms')
          .send({
            userId: testUserId,
            gymId: testGymId,
            membershipType: 'monthly',
            membershipStatus: 'ACTIVE',
          })
          .expect(401);
      });

      it('should fail with MEMBER role', async () => {
        await request(app.getHttpServer())
          .post('/user-gyms')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({
            userId: testUserId,
            gymId: testGymId,
            membershipType: 'monthly',
            membershipStatus: 'ACTIVE',
          })
          .expect(403);
      });

      it('should fail with COACH role', async () => {
        await request(app.getHttpServer())
          .post('/user-gyms')
          .set('Authorization', `Bearer ${coachToken}`)
          .send({
            userId: testUserId,
            gymId: testGymId,
            membershipType: 'monthly',
            membershipStatus: 'ACTIVE',
          })
          .expect(403);
      });
    });

    describe('ADMIN', () => {
      it('should create a user-gym relationship successfully', async () => {
        const response = await request(app.getHttpServer())
          .post('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            userId: testUserId,
            gymId: testGymId,
            membershipType: 'monthly',
            membershipStatus: 'ACTIVE',
          })
          .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.userId).toBe(testUserId);
        expect(response.body.gymId).toBe(testGymId);
        expect(response.body.membershipType).toBe('monthly');
        expect(response.body.membershipStatus).toBe('ACTIVE');
        expect(response.body.isActive).toBe(true);
        expect(response.body.isDeleted).toBe(false);

        createdUserGymId = response.body.id;
      });

      it('should fail with non-existent user', async () => {
        await request(app.getHttpServer())
          .post('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            userId: '00000000-0000-0000-0000-000000000000',
            gymId: testGymId,
            membershipType: 'monthly',
            membershipStatus: 'ACTIVE',
          })
          .expect(400);
      });

      it('should fail with non-existent gym', async () => {
        await request(app.getHttpServer())
          .post('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            userId: testUserId,
            gymId: '00000000-0000-0000-0000-000000000000',
            membershipType: 'monthly',
            membershipStatus: 'ACTIVE',
          })
          .expect(400);
      });

      it('should fail with invalid UUID format', async () => {
        await request(app.getHttpServer())
          .post('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            userId: 'invalid-uuid',
            gymId: testGymId,
            membershipType: 'monthly',
            membershipStatus: 'ACTIVE',
          })
          .expect(400);
      });

      it('should fail with invalid membership status', async () => {
        await request(app.getHttpServer())
          .post('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            userId: testUserId,
            gymId: testGymId,
            membershipType: 'monthly',
            membershipStatus: 'INVALID_STATUS',
          })
          .expect(400);
      });
    });
  });

  describe('GET /user-gyms', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer()).get('/user-gyms').expect(401);
      });

      it('should fail with MEMBER role', async () => {
        await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(403);
      });
    });

    describe('Pagination', () => {
      it('should get user-gyms with default pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('meta');
        expect(response.body).toHaveProperty('data');
        expect(response.body.meta).toHaveProperty('total');
        expect(response.body.meta).toHaveProperty('page');
        expect(response.body.meta).toHaveProperty('lastPage');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should get user-gyms with custom pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/user-gyms?page=1&limit=5')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.meta.page).toBe(1);
        expect(response.body.data.length).toBeLessThanOrEqual(5);
      });
    });

    describe('Role-based access', () => {
      it('SUPER_ADMIN should see all user-gyms', async () => {
        const response = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.data.length).toBeGreaterThan(0);
      });

      it('ADMIN should see only user-gyms from their gym', async () => {
        const response = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.data.length).toBeGreaterThan(0);

        // All user-gyms should belong to the same gym (admin's gym)
        const gymIds = response.body.data.map((ug: any) => ug.gymId);
        const uniqueGymIds = [...new Set(gymIds)];

        // Should have only one unique gymId
        expect(uniqueGymIds.length).toBe(1);
      });

      it('COACH should see only user-gyms from their gym', async () => {
        const response = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${coachToken}`)
          .expect(200);

        expect(response.body.data.length).toBeGreaterThan(0);
      });
    });
  });

  describe('GET /user-gyms/:id', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .get(`/user-gyms/${createdUserGymId}`)
          .expect(401);
      });
    });

    describe('Success cases', () => {
      it('SUPER_ADMIN should get any user-gym by id', async () => {
        const response = await request(app.getHttpServer())
          .get(`/user-gyms/${createdUserGymId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.id).toBe(createdUserGymId);
        expect(response.body).toHaveProperty('userId');
        expect(response.body).toHaveProperty('gymId');
        expect(response.body).toHaveProperty('membershipType');
        expect(response.body).toHaveProperty('membershipStatus');
      });

      it('ADMIN should access user-gyms from their gym', async () => {
        // Get a user-gym from admin's gym
        const userGyms = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${adminToken}`);

        if (userGyms.body.data.length > 0) {
          const userGymId = userGyms.body.data[0].id;
          await request(app.getHttpServer())
            .get(`/user-gyms/${userGymId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200);
        }
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid UUID format', async () => {
        await request(app.getHttpServer())
          .get('/user-gyms/invalid-uuid')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(400);
      });

      it('should fail with non-existent user-gym', async () => {
        await request(app.getHttpServer())
          .get('/user-gyms/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(404);
      });
    });
  });

  describe('PATCH /user-gyms/:id', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .patch(`/user-gyms/${createdUserGymId}`)
          .send({ membershipType: 'annual' })
          .expect(401);
      });

      it('should fail with MEMBER role', async () => {
        await request(app.getHttpServer())
          .patch(`/user-gyms/${createdUserGymId}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .send({ membershipType: 'annual' })
          .expect(403);
      });
    });

    describe('Success cases', () => {
      it('SUPER_ADMIN should update any user-gym', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/user-gyms/${createdUserGymId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            membershipType: 'annual',
            membershipStatus: 'ACTIVE',
          })
          .expect(200);

        expect(response.body.membershipType).toBe('annual');
        expect(response.body.membershipStatus).toBe('ACTIVE');
      });

      it('should update membership status to PAUSED', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/user-gyms/${createdUserGymId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            membershipStatus: 'PAUSED',
          })
          .expect(200);

        expect(response.body.membershipStatus).toBe('PAUSED');
      });

      it('should update membership status to CANCELLED', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/user-gyms/${createdUserGymId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            membershipStatus: 'CANCELLED',
          })
          .expect(200);

        expect(response.body.membershipStatus).toBe('CANCELLED');
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid membership status', async () => {
        await request(app.getHttpServer())
          .patch(`/user-gyms/${createdUserGymId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            membershipStatus: 'INVALID_STATUS',
          })
          .expect(400);
      });

      it('should fail with non-existent user-gym', async () => {
        await request(app.getHttpServer())
          .patch('/user-gyms/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({ membershipType: 'annual' })
          .expect(404);
      });
    });
  });

  describe('DELETE /user-gyms/:id', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .delete(`/user-gyms/${createdUserGymId}`)
          .expect(401);
      });

      it('should fail with MEMBER role', async () => {
        await request(app.getHttpServer())
          .delete(`/user-gyms/${createdUserGymId}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(403);
      });
    });

    describe('Success cases', () => {
      it('SUPER_ADMIN should delete (soft delete) a user-gym', async () => {
        const response = await request(app.getHttpServer())
          .delete(`/user-gyms/${createdUserGymId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.isActive).toBe(false);
        expect(response.body.isDeleted).toBe(true);
      });

      it('deleted user-gym should not appear in listings', async () => {
        const response = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        const deletedUserGym = response.body.data.find(
          (ug: any) => ug.id === createdUserGymId,
        );
        expect(deletedUserGym).toBeUndefined();
      });

      it('should fail to get deleted user-gym by id', async () => {
        await request(app.getHttpServer())
          .get(`/user-gyms/${createdUserGymId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(404);
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid UUID', async () => {
        await request(app.getHttpServer())
          .delete('/user-gyms/invalid-uuid')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(400);
      });

      it('should fail with non-existent user-gym', async () => {
        await request(app.getHttpServer())
          .delete('/user-gyms/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(404);
      });
    });
  });

  describe('Complete User-Gym Lifecycle', () => {
    it('should complete full CRUD cycle', async () => {
      // Create a new test user for the lifecycle test
      const newUserResponse = await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          email: 'lifecycle.test@test.com',
          password: 'Test123!',
          firstName: 'Lifecycle',
          lastName: 'Test',
          role: 'MEMBER',
        })
        .expect(201);
      const lifecycleUserId = newUserResponse.body.id;

      // 1. Create
      const createResponse = await request(app.getHttpServer())
        .post('/user-gyms')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          userId: lifecycleUserId,
          gymId: testGymId,
          membershipType: 'monthly',
          membershipStatus: 'PENDING',
        })
        .expect(201);

      const userGymId = createResponse.body.id;

      // 2. Read
      const getResponse = await request(app.getHttpServer())
        .get(`/user-gyms/${userGymId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);

      expect(getResponse.body.membershipStatus).toBe('PENDING');

      // 3. Update
      await request(app.getHttpServer())
        .patch(`/user-gyms/${userGymId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          membershipStatus: 'ACTIVE',
          membershipType: 'annual',
        })
        .expect(200);

      // 4. Verify update in list
      const listResponse = await request(app.getHttpServer())
        .get('/user-gyms')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);

      const updatedUserGym = listResponse.body.data.find(
        (ug: any) => ug.id === userGymId,
      );
      expect(updatedUserGym.membershipStatus).toBe('ACTIVE');
      expect(updatedUserGym.membershipType).toBe('annual');

      // 5. Delete
      await request(app.getHttpServer())
        .delete(`/user-gyms/${userGymId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);

      // 6. Verify deletion
      await request(app.getHttpServer())
        .get(`/user-gyms/${userGymId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(404);
    });
  });
});
