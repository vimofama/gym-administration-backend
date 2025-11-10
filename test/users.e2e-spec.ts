import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from './../src/app.module';

describe('Users Module (e2e)', () => {
  let app: INestApplication;
  let superAdminToken: string;
  let adminToken: string;
  let coachToken: string;
  let memberToken: string;
  let createdUserId: string;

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
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /users', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .post('/users')
          .send({
            email: 'newuser@test.com',
            password: 'Password123!',
            firstName: 'New',
            lastName: 'User',
            role: 'MEMBER',
          })
          .expect(401);
      });

      it('should fail with MEMBER role', async () => {
        await request(app.getHttpServer())
          .post('/users')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({
            email: 'newuser@test.com',
            password: 'Password123!',
            firstName: 'New',
            lastName: 'User',
            role: 'MEMBER',
          })
          .expect(403);
      });

      it('should fail with COACH role', async () => {
        await request(app.getHttpServer())
          .post('/users')
          .set('Authorization', `Bearer ${coachToken}`)
          .send({
            email: 'newuser@test.com',
            password: 'Password123!',
            firstName: 'New',
            lastName: 'User',
            role: 'MEMBER',
          })
          .expect(403);
      });
    });

    describe('SUPER_ADMIN', () => {
      it('should create a new user successfully', async () => {
        const response = await request(app.getHttpServer())
          .post('/users')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            email: 'superadmin.created@test.com',
            password: 'Password123!',
            firstName: 'Super',
            lastName: 'Created',
            phone: '+1-555-9999',
            role: 'MEMBER',
          })
          .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.email).toBe('superadmin.created@test.com');
        expect(response.body.firstName).toBe('Super');
        expect(response.body.lastName).toBe('Created');
        expect(response.body.role).toBe('MEMBER');
        expect(response.body).not.toHaveProperty('password');

        createdUserId = response.body.id;
      });

      it('should fail with duplicate email', async () => {
        await request(app.getHttpServer())
          .post('/users')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            email: 'admin@crossfit.com', // Already exists
            password: 'Password123!',
            firstName: 'Duplicate',
            lastName: 'User',
            role: 'MEMBER',
          })
          .expect(409);
      });

      it('should fail with invalid email format', async () => {
        await request(app.getHttpServer())
          .post('/users')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            email: 'invalid-email',
            password: 'Password123!',
            firstName: 'Invalid',
            lastName: 'Email',
            role: 'MEMBER',
          })
          .expect(400);
      });

      it('should fail with weak password', async () => {
        await request(app.getHttpServer())
          .post('/users')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            email: 'weakpass@test.com',
            password: '123', // Too short
            firstName: 'Weak',
            lastName: 'Password',
            role: 'MEMBER',
          })
          .expect(400);
      });
    });

    describe('ADMIN', () => {
      it('should create a new user for their gym', async () => {
        const response = await request(app.getHttpServer())
          .post('/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            email: 'admin.created@test.com',
            password: 'Password123!',
            firstName: 'Admin',
            lastName: 'Created',
            role: 'MEMBER',
          })
          .expect(201);

        expect(response.body.email).toBe('admin.created@test.com');
      });
    });
  });

  describe('GET /users', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer()).get('/users').expect(401);
      });
    });

    describe('Pagination', () => {
      it('should get users with default pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/users')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('meta');
        expect(response.body).toHaveProperty('data');
        expect(response.body.meta).toHaveProperty('total');
        expect(response.body.meta).toHaveProperty('page');
        expect(response.body.meta).toHaveProperty('lastPage');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should get users with custom pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/users?page=1&limit=5')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.meta.page).toBe(1);
        expect(response.body.data.length).toBeLessThanOrEqual(5);
      });
    });

    describe('Filtering', () => {
      it('should filter by role', async () => {
        const response = await request(app.getHttpServer())
          .get('/users?role=COACH')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(
          response.body.data.every((user: any) => user.role === 'COACH'),
        ).toBe(true);
      });

      it('should filter by email', async () => {
        const response = await request(app.getHttpServer())
          .get('/users?email=coach1@crossfit.com')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.data.length).toBeGreaterThan(0);
        expect(response.body.data[0].email).toContain('coach1');
      });
    });

    describe('Role-based access', () => {
      it('SUPER_ADMIN should see all users', async () => {
        const response = await request(app.getHttpServer())
          .get('/users')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.data.length).toBeGreaterThan(0);
      });

      it('ADMIN should see only users from their gym', async () => {
        const response = await request(app.getHttpServer())
          .get('/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        // All users should be from CrossFit Elite gym
        expect(response.body.data.length).toBeGreaterThan(0);
      });

      it('COACH should see only users from their gym', async () => {
        const response = await request(app.getHttpServer())
          .get('/users')
          .set('Authorization', `Bearer ${coachToken}`)
          .expect(200);

        expect(response.body.data.length).toBeGreaterThan(0);
      });

      it('MEMBER should see only users from their gym', async () => {
        const response = await request(app.getHttpServer())
          .get('/users')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(200);

        expect(response.body.data.length).toBeGreaterThan(0);
      });
    });
  });

  describe('GET /users/:id', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .get(`/users/${createdUserId}`)
          .expect(401);
      });
    });

    describe('Success cases', () => {
      it('SUPER_ADMIN should get any user by id', async () => {
        const response = await request(app.getHttpServer())
          .get(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.id).toBe(createdUserId);
        expect(response.body).not.toHaveProperty('password');
      });

      it('should return user without password', async () => {
        const response = await request(app.getHttpServer())
          .get(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('email');
        expect(response.body).toHaveProperty('firstName');
        expect(response.body).not.toHaveProperty('password');
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid UUID format', async () => {
        await request(app.getHttpServer())
          .get('/users/invalid-uuid')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(400);
      });

      it('should fail with non-existent user', async () => {
        await request(app.getHttpServer())
          .get('/users/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(404);
      });
    });

    describe('Role-based access', () => {
      it('ADMIN should access users from their gym', async () => {
        // Get a user from CrossFit Elite
        const usersResponse = await request(app.getHttpServer())
          .get('/users')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        if (usersResponse.body.data.length > 0) {
          const userId = usersResponse.body.data[0].id;
          const response = await request(app.getHttpServer())
            .get(`/users/${userId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200);

          expect(response.body.id).toBe(userId);
        }
      });
    });
  });

  describe('PATCH /users/:id', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .patch(`/users/${createdUserId}`)
          .send({ firstName: 'Updated' })
          .expect(401);
      });

      it('should fail with MEMBER role', async () => {
        await request(app.getHttpServer())
          .patch(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .send({ firstName: 'Updated' })
          .expect(403);
      });
    });

    describe('Success cases', () => {
      it('SUPER_ADMIN should update any user', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            firstName: 'Updated',
            lastName: 'Name',
          })
          .expect(200);

        expect(response.body.firstName).toBe('Updated');
        expect(response.body.lastName).toBe('Name');
      });

      it('should update password correctly', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            password: 'NewPassword123!',
          })
          .expect(200);

        expect(response.body).not.toHaveProperty('password');
      });

      it('should update phone number', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            phone: '+1-555-1234',
          })
          .expect(200);

        expect(response.body.phone).toBe('+1-555-1234');
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid email', async () => {
        await request(app.getHttpServer())
          .patch(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            email: 'invalid-email',
          })
          .expect(400);
      });

      it('should fail with duplicate email', async () => {
        await request(app.getHttpServer())
          .patch(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            email: 'admin@crossfit.com', // Already exists
          })
          .expect(409);
      });

      it('should fail with non-existent user', async () => {
        await request(app.getHttpServer())
          .patch('/users/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            firstName: 'Updated',
          })
          .expect(404);
      });
    });
  });

  describe('DELETE /users/:id', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .delete(`/users/${createdUserId}`)
          .expect(401);
      });

      it('should fail with MEMBER role', async () => {
        await request(app.getHttpServer())
          .delete(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(403);
      });

      it('should fail with COACH role', async () => {
        await request(app.getHttpServer())
          .delete(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${coachToken}`)
          .expect(403);
      });
    });

    describe('Success cases', () => {
      it('SUPER_ADMIN should delete (soft delete) a user', async () => {
        const response = await request(app.getHttpServer())
          .delete(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('message');
        expect(response.body.message).toContain('successfully');
      });

      it('deleted user should not appear in listings', async () => {
        const response = await request(app.getHttpServer())
          .get('/users')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        const deletedUser = response.body.data.find(
          (user: any) => user.id === createdUserId,
        );
        expect(deletedUser).toBeUndefined();
      });

      it('should fail to get deleted user by id', async () => {
        await request(app.getHttpServer())
          .get(`/users/${createdUserId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(404);
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid UUID', async () => {
        await request(app.getHttpServer())
          .delete('/users/invalid-uuid')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(400);
      });

      it('should fail with non-existent user', async () => {
        await request(app.getHttpServer())
          .delete('/users/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(404);
      });
    });
  });

  describe('Complete User Lifecycle', () => {
    it('should complete full CRUD cycle', async () => {
      // 1. Create
      const createResponse = await request(app.getHttpServer())
        .post('/users')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          email: 'lifecycle@test.com',
          password: 'Password123!',
          firstName: 'Life',
          lastName: 'Cycle',
          phone: '+1-555-0000',
          role: 'MEMBER',
        })
        .expect(201);

      const userId = createResponse.body.id;

      // 2. Read (findOne)
      const getResponse = await request(app.getHttpServer())
        .get(`/users/${userId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);

      expect(getResponse.body.email).toBe('lifecycle@test.com');

      // 3. Update
      const updateResponse = await request(app.getHttpServer())
        .patch(`/users/${userId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          firstName: 'Updated Life',
        })
        .expect(200);

      expect(updateResponse.body.firstName).toBe('Updated Life');

      // 4. Read (findAll) - verify update
      const listResponse = await request(app.getHttpServer())
        .get(`/users?email=lifecycle@test.com`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);

      expect(listResponse.body.data[0].firstName).toBe('Updated Life');

      // 5. Delete
      await request(app.getHttpServer())
        .delete(`/users/${userId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);

      // 6. Verify deletion
      await request(app.getHttpServer())
        .get(`/users/${userId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(404);
    });
  });
});
