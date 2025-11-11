import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from './../src/app.module';

describe('Classes Module (e2e)', () => {
  let app: INestApplication;
  let superAdminToken: string;
  let adminToken: string;
  let coachToken: string;
  let memberToken: string;
  let createdClassId: string;
  let testGymId: string;
  let testInstructorId: string;
  let coachGymId: string;
  let coachInstructorId: string;
  let adminGymId: string;
  let adminInstructorId: string;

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

    // Get gym IDs from the seed data
    const gymsResponse = await request(app.getHttpServer())
      .get('/gyms')
      .set('Authorization', `Bearer ${superAdminToken}`);
    testGymId = gymsResponse.body.data[0].id;

    // Get user-gyms to find instructors
    const userGymsResponse = await request(app.getHttpServer())
      .get('/user-gyms')
      .set('Authorization', `Bearer ${superAdminToken}`);

    // Find an active userGym for the first gym (we'll use it as instructor)
    const firstGymUserGym = userGymsResponse.body.data.find(
      (ug: any) => ug.gymId === testGymId && ug.isActive,
    );

    if (firstGymUserGym) {
      testInstructorId = firstGymUserGym.id;
    } else {
      throw new Error('No active userGym found for testGymId in seed data');
    }

    // Get coach's user ID by searching by email
    const coachUserSearchResponse = await request(app.getHttpServer())
      .get('/users?email=coach1@crossfit.com')
      .set('Authorization', `Bearer ${superAdminToken}`);
    
    if (!coachUserSearchResponse.body.data || coachUserSearchResponse.body.data.length === 0) {
      throw new Error('Coach user not found in seed data');
    }
    
    const coachUserId = coachUserSearchResponse.body.data[0].id;

    // Find coach's userGym from seed data
    const coachUserGym = userGymsResponse.body.data.find(
      (ug: any) => ug.userId === coachUserId && ug.isActive,
    );

    if (coachUserGym) {
      coachGymId = coachUserGym.gymId;
      coachInstructorId = coachUserGym.id;
    } else {
      throw new Error('No active userGym found for coach in seed data');
    }

    // Get admin.gym2's user ID and create a class for their gym
    const adminUserSearchResponse = await request(app.getHttpServer())
      .get('/users?email=admin.gym2@crossfit.com')
      .set('Authorization', `Bearer ${superAdminToken}`);
    
    const adminUserId = adminUserSearchResponse.body.data[0].id;
    const adminUserGym = userGymsResponse.body.data.find(
      (ug: any) => ug.userId === adminUserId && ug.isActive,
    );

    if (adminUserGym) {
      adminGymId = adminUserGym.gymId;
      adminInstructorId = adminUserGym.id;

      // Create a class for admin's gym so they have data to query
      await request(app.getHttpServer())
        .post('/classes')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Admin Gym Test Class',
          gymId: adminGymId,
          instructorId: adminInstructorId,
          capacity: 15,
          duration: 60,
          difficulty: 'intermediate',
          date: new Date(Date.now() + 86400000 * 5).toISOString(), // 5 days from now
          startTime: '14:00',
          endTime: '15:00',
        })
        .expect(201);
    } else {
      throw new Error('No active userGym found for admin in seed data');
    }
  }, 30000); // 30 second timeout for setup

  afterAll(async () => {
    await app.close();
  });

  describe('POST /classes', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .post('/classes')
          .send({
            name: 'Test Class',
            gymId: testGymId,
            instructorId: testInstructorId,
            capacity: 20,
            duration: 60,
            difficulty: 'beginner',
            date: new Date().toISOString(),
            startTime: '09:00',
            endTime: '10:00',
          })
          .expect(401);
      });

      it('should fail with MEMBER role', async () => {
        await request(app.getHttpServer())
          .post('/classes')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({
            name: 'Test Class',
            gymId: testGymId,
            instructorId: testInstructorId,
            capacity: 20,
            duration: 60,
            difficulty: 'beginner',
            date: new Date().toISOString(),
            startTime: '09:00',
            endTime: '10:00',
          })
          .expect(403);
      });
    });

    describe('SUPER_ADMIN / ADMIN / COACH', () => {
      it('SUPER_ADMIN should create a class successfully', async () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        const response = await request(app.getHttpServer())
          .post('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            name: 'WOD Morning',
            description: 'High intensity workout',
            gymId: testGymId,
            instructorId: testInstructorId,
            capacity: 20,
            duration: 60,
            difficulty: 'intermediate',
            date: tomorrow.toISOString(),
            startTime: '09:00',
            endTime: '10:00',
            status: 'SCHEDULED',
          })
          .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.name).toBe('WOD Morning');
        expect(response.body.gymId).toBe(testGymId);
        expect(response.body.instructorId).toBe(testInstructorId);
        expect(response.body.capacity).toBe(20);
        expect(response.body.duration).toBe(60);
        expect(response.body.difficulty).toBe('intermediate');
        expect(response.body.startTime).toBe('09:00');
        expect(response.body.endTime).toBe('10:00');
        expect(response.body.status).toBe('SCHEDULED');
        expect(response.body.isActive).toBe(true);
        expect(response.body.isDeleted).toBe(false);

        createdClassId = response.body.id;
      });

      it('COACH should create a class in their gym', async () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        const response = await request(app.getHttpServer())
          .post('/classes')
          .set('Authorization', `Bearer ${coachToken}`)
          .send({
            name: 'Coach Class',
            gymId: coachGymId,
            instructorId: coachInstructorId,
            capacity: 15,
            duration: 45,
            difficulty: 'beginner',
            date: tomorrow.toISOString(),
            startTime: '10:00',
            endTime: '10:45',
          })
          .expect(201);

        expect(response.body.name).toBe('Coach Class');
        expect(response.body.gymId).toBe(coachGymId);
      });

      it('should fail with non-existent gym', async () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        await request(app.getHttpServer())
          .post('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            name: 'Test Class',
            gymId: '00000000-0000-0000-0000-000000000000',
            instructorId: testInstructorId,
            capacity: 20,
            duration: 60,
            difficulty: 'beginner',
            date: tomorrow.toISOString(),
            startTime: '09:00',
            endTime: '10:00',
          })
          .expect(400);
      });

      it('should fail with non-existent instructor', async () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        await request(app.getHttpServer())
          .post('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            name: 'Test Class',
            gymId: testGymId,
            instructorId: '00000000-0000-0000-0000-000000000000',
            capacity: 20,
            duration: 60,
            difficulty: 'beginner',
            date: tomorrow.toISOString(),
            startTime: '09:00',
            endTime: '10:00',
          })
          .expect(400);
      });

      it('should fail with invalid difficulty level', async () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        await request(app.getHttpServer())
          .post('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            name: 'Test Class',
            gymId: testGymId,
            instructorId: testInstructorId,
            capacity: 20,
            duration: 60,
            difficulty: 'invalid_difficulty',
            date: tomorrow.toISOString(),
            startTime: '09:00',
            endTime: '10:00',
          })
          .expect(400);
      });

      it('should fail with invalid time format', async () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        await request(app.getHttpServer())
          .post('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            name: 'Test Class',
            gymId: testGymId,
            instructorId: testInstructorId,
            capacity: 20,
            duration: 60,
            difficulty: 'beginner',
            date: tomorrow.toISOString(),
            startTime: '25:00', // Invalid hour
            endTime: '10:00',
          })
          .expect(400);
      });

      it('should fail with capacity less than 1', async () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        await request(app.getHttpServer())
          .post('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            name: 'Test Class',
            gymId: testGymId,
            instructorId: testInstructorId,
            capacity: 0,
            duration: 60,
            difficulty: 'beginner',
            date: tomorrow.toISOString(),
            startTime: '09:00',
            endTime: '10:00',
          })
          .expect(400);
      });

      it('should fail with invalid status', async () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        await request(app.getHttpServer())
          .post('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            name: 'Test Class',
            gymId: testGymId,
            instructorId: testInstructorId,
            capacity: 20,
            duration: 60,
            difficulty: 'beginner',
            date: tomorrow.toISOString(),
            startTime: '09:00',
            endTime: '10:00',
            status: 'INVALID_STATUS',
          })
          .expect(400);
      });
    });
  });

  describe('GET /classes', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer()).get('/classes').expect(401);
      });
    });

    describe('Pagination', () => {
      it('should get classes with default pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('meta');
        expect(response.body).toHaveProperty('data');
        expect(response.body.meta).toHaveProperty('total');
        expect(response.body.meta).toHaveProperty('page');
        expect(response.body.meta).toHaveProperty('lastPage');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should get classes with custom pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/classes?page=1&limit=5')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.meta.page).toBe(1);
        expect(response.body.data.length).toBeLessThanOrEqual(5);
      });
    });

    describe('Role-based access', () => {
      it('SUPER_ADMIN should see all classes', async () => {
        const response = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.data.length).toBeGreaterThan(0);
        
        // SUPER_ADMIN should see classes from multiple gyms
        const gymIds = response.body.data.map((c: any) => c.gymId);
        const uniqueGymIds = [...new Set(gymIds)];
        
        // Should see classes from more than one gym
        expect(uniqueGymIds.length).toBeGreaterThan(1);
      });

      it('ADMIN should see only classes from their gym', async () => {
        const response = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.data.length).toBeGreaterThan(0);
        
        // Get admin's gym ID first
        const adminUserGymsResponse = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`);
        
        const adminUserSearchResponse = await request(app.getHttpServer())
          .get('/users?email=admin.gym2@crossfit.com')
          .set('Authorization', `Bearer ${superAdminToken}`);
        
        const adminUserId = adminUserSearchResponse.body.data[0].id;
        const adminUserGym = adminUserGymsResponse.body.data.find(
          (ug: any) => ug.userId === adminUserId && ug.isActive,
        );
        
        const adminGymIdFromUserGym = adminUserGym.gymId;
        
        // All classes should belong to admin's gym ONLY
        response.body.data.forEach((classItem: any) => {
          expect(classItem.gymId).toBe(adminGymIdFromUserGym);
        });
        
        const gymIds = response.body.data.map((c: any) => c.gymId);
        const uniqueGymIds = [...new Set(gymIds)];
        
        // Should have only one unique gymId (admin's gym)
        expect(uniqueGymIds.length).toBe(1);
        expect(uniqueGymIds[0]).toBe(adminGymIdFromUserGym);
      });

      it('COACH should see only classes from their gym', async () => {
        const response = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${coachToken}`)
          .expect(200);

        expect(response.body.data.length).toBeGreaterThan(0);
        
        // Verify all classes are from coach's gym
        response.body.data.forEach((classItem: any) => {
          expect(classItem.gymId).toBe(coachGymId);
        });
        
        const gymIds = response.body.data.map((c: any) => c.gymId);
        const uniqueGymIds = [...new Set(gymIds)];
        
        // Should have only one unique gymId (coach's gym)
        expect(uniqueGymIds.length).toBe(1);
        expect(uniqueGymIds[0]).toBe(coachGymId);
      });

      it('MEMBER should see classes from their gym only', async () => {
        const response = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('data');
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBeGreaterThan(0);
        
        // Get member's gym ID
        const memberUserSearchResponse = await request(app.getHttpServer())
          .get('/users?email=member1@crossfit.com')
          .set('Authorization', `Bearer ${superAdminToken}`);
        
        const memberUserId = memberUserSearchResponse.body.data[0].id;
        
        const memberUserGymsResponse = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`);
        
        const memberUserGym = memberUserGymsResponse.body.data.find(
          (ug: any) => ug.userId === memberUserId && ug.isActive,
        );
        
        const memberGymId = memberUserGym.gymId;
        
        // All classes should belong to member's gym
        response.body.data.forEach((classItem: any) => {
          expect(classItem.gymId).toBe(memberGymId);
        });
        
        const gymIds = response.body.data.map((c: any) => c.gymId);
        const uniqueGymIds = [...new Set(gymIds)];
        
        // Should have only one unique gymId (member's gym)
        expect(uniqueGymIds.length).toBe(1);
        expect(uniqueGymIds[0]).toBe(memberGymId);
      });
    });
  });

  describe('GET /classes/:id', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .get(`/classes/${createdClassId}`)
          .expect(401);
      });
    });

    describe('Success cases', () => {
      it('SUPER_ADMIN should get any class by id', async () => {
        const response = await request(app.getHttpServer())
          .get(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.id).toBe(createdClassId);
        expect(response.body).toHaveProperty('name');
        expect(response.body).toHaveProperty('gymId');
        expect(response.body).toHaveProperty('instructorId');
        expect(response.body).toHaveProperty('capacity');
        expect(response.body).toHaveProperty('duration');
        expect(response.body).toHaveProperty('difficulty');
        expect(response.body).toHaveProperty('date');
        expect(response.body).toHaveProperty('startTime');
        expect(response.body).toHaveProperty('endTime');
        expect(response.body).toHaveProperty('status');
      });

      it('ADMIN should access classes from their gym', async () => {
        // Get a class from admin's gym
        const classes = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${adminToken}`);

        if (classes.body.data.length > 0) {
          const classId = classes.body.data[0].id;
          await request(app.getHttpServer())
            .get(`/classes/${classId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(200);
        }
      });

      it('COACH should access classes from their gym', async () => {
        // Get a class from coach's gym
        const classes = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${coachToken}`);

        if (classes.body.data.length > 0) {
          const classId = classes.body.data[0].id;
          const response = await request(app.getHttpServer())
            .get(`/classes/${classId}`)
            .set('Authorization', `Bearer ${coachToken}`)
            .expect(200);

          expect(response.body.gymId).toBe(coachGymId);
        }
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid UUID format', async () => {
        await request(app.getHttpServer())
          .get('/classes/invalid-uuid')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(400);
      });

      it('should fail with non-existent class', async () => {
        await request(app.getHttpServer())
          .get('/classes/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(404);
      });

      it('ADMIN should NOT access classes from other gyms', async () => {
        // Get all classes as SUPER_ADMIN to find a class from a different gym
        const allClasses = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`);

        // Get admin's gym ID
        const adminUserSearchResponse = await request(app.getHttpServer())
          .get('/users?email=admin.gym2@crossfit.com')
          .set('Authorization', `Bearer ${superAdminToken}`);
        
        const adminUserId = adminUserSearchResponse.body.data[0].id;
        
        const adminUserGymsResponse = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`);
        
        const adminUserGym = adminUserGymsResponse.body.data.find(
          (ug: any) => ug.userId === adminUserId && ug.isActive,
        );
        
        const adminGymIdFromUserGym = adminUserGym.gymId;

        // Find a class that is NOT from admin's gym
        const classFromOtherGym = allClasses.body.data.find(
          (c: any) => c.gymId !== adminGymIdFromUserGym,
        );

        if (classFromOtherGym) {
          // Admin should get 404 Not Found when trying to access a class from another gym
          // This is correct security practice - don't reveal existence of resources in other gyms
          await request(app.getHttpServer())
            .get(`/classes/${classFromOtherGym.id}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .expect(404);
        }
      });

      it('COACH should NOT access classes from other gyms', async () => {
        // Get all classes as SUPER_ADMIN
        const allClasses = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`);

        // Find a class that is NOT from coach's gym
        const classFromOtherGym = allClasses.body.data.find(
          (c: any) => c.gymId !== coachGymId,
        );

        if (classFromOtherGym) {
          // Coach should get 404 Not Found when trying to access a class from another gym
          // This is correct security practice - don't reveal existence of resources in other gyms
          await request(app.getHttpServer())
            .get(`/classes/${classFromOtherGym.id}`)
            .set('Authorization', `Bearer ${coachToken}`)
            .expect(404);
        }
      });

      it('MEMBER should NOT access classes from other gyms', async () => {
        // Get member's gym ID
        const memberUserSearchResponse = await request(app.getHttpServer())
          .get('/users?email=member1@crossfit.com')
          .set('Authorization', `Bearer ${superAdminToken}`);
        
        const memberUserId = memberUserSearchResponse.body.data[0].id;
        
        const memberUserGymsResponse = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`);
        
        const memberUserGym = memberUserGymsResponse.body.data.find(
          (ug: any) => ug.userId === memberUserId && ug.isActive,
        );
        
        const memberGymId = memberUserGym.gymId;

        // Get all classes as SUPER_ADMIN
        const allClasses = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`);

        // Find a class that is NOT from member's gym
        const classFromOtherGym = allClasses.body.data.find(
          (c: any) => c.gymId !== memberGymId,
        );

        if (classFromOtherGym) {
          // Member should get 404 Not Found when trying to access a class from another gym
          // This is correct security practice - don't reveal existence of resources in other gyms
          await request(app.getHttpServer())
            .get(`/classes/${classFromOtherGym.id}`)
            .set('Authorization', `Bearer ${memberToken}`)
            .expect(404);
        }
      });
    });
  });

  describe('PATCH /classes/:id', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .patch(`/classes/${createdClassId}`)
          .send({ name: 'Updated Class' })
          .expect(401);
      });

      it('should fail with MEMBER role', async () => {
        await request(app.getHttpServer())
          .patch(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .send({ name: 'Updated Class' })
          .expect(403);
      });
    });

    describe('Success cases', () => {
      it('SUPER_ADMIN should update any class', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            name: 'WOD Morning Updated',
            capacity: 25,
          })
          .expect(200);

        expect(response.body.name).toBe('WOD Morning Updated');
        expect(response.body.capacity).toBe(25);
      });

      it('should update class status to ONGOING', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            status: 'ONGOING',
          })
          .expect(200);

        expect(response.body.status).toBe('ONGOING');
      });

      it('should update class status to COMPLETED', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            status: 'COMPLETED',
          })
          .expect(200);

        expect(response.body.status).toBe('COMPLETED');
      });

      it('should update class status to CANCELLED', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            status: 'CANCELLED',
          })
          .expect(200);

        expect(response.body.status).toBe('CANCELLED');
      });

      it('should update class difficulty', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            difficulty: 'advanced',
          })
          .expect(200);

        expect(response.body.difficulty).toBe('advanced');
      });

      it('COACH should update classes in their gym', async () => {
        // Get a class from coach's gym
        const classes = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${coachToken}`);

        if (classes.body.data.length > 0) {
          const classId = classes.body.data[0].id;
          const response = await request(app.getHttpServer())
            .patch(`/classes/${classId}`)
            .set('Authorization', `Bearer ${coachToken}`)
            .send({
              name: 'Coach Updated Class',
            })
            .expect(200);

          expect(response.body.name).toBe('Coach Updated Class');
        }
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid status', async () => {
        await request(app.getHttpServer())
          .patch(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            status: 'INVALID_STATUS',
          })
          .expect(400);
      });

      it('should fail with invalid difficulty', async () => {
        await request(app.getHttpServer())
          .patch(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            difficulty: 'expert',
          })
          .expect(400);
      });

      it('should fail with non-existent class', async () => {
        await request(app.getHttpServer())
          .patch('/classes/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({ name: 'Updated' })
          .expect(404);
      });

      it('should fail with invalid capacity', async () => {
        await request(app.getHttpServer())
          .patch(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            capacity: 0,
          })
          .expect(400);
      });
    });
  });

  describe('DELETE /classes/:id', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .delete(`/classes/${createdClassId}`)
          .expect(401);
      });

      it('should fail with MEMBER role', async () => {
        await request(app.getHttpServer())
          .delete(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(403);
      });
    });

    describe('Success cases', () => {
      it('SUPER_ADMIN should delete (soft delete) a class', async () => {
        const response = await request(app.getHttpServer())
          .delete(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        expect(response.body.isActive).toBe(false);
        expect(response.body.isDeleted).toBe(true);
      });

      it('deleted class should not appear in listings', async () => {
        const response = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(200);

        const deletedClass = response.body.data.find(
          (c: any) => c.id === createdClassId,
        );
        expect(deletedClass).toBeUndefined();
      });

      it('should fail to get deleted class by id', async () => {
        await request(app.getHttpServer())
          .get(`/classes/${createdClassId}`)
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(404);
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid UUID', async () => {
        await request(app.getHttpServer())
          .delete('/classes/invalid-uuid')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(400);
      });

      it('should fail with non-existent class', async () => {
        await request(app.getHttpServer())
          .delete('/classes/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .expect(404);
      });
    });
  });

  describe('Complete Class Lifecycle', () => {
    it('should complete full CRUD cycle', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 2);

      // 1. Create
      const createResponse = await request(app.getHttpServer())
        .post('/classes')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Lifecycle Test Class',
          description: 'Testing full lifecycle',
          gymId: testGymId,
          instructorId: testInstructorId,
          capacity: 15,
          duration: 45,
          difficulty: 'beginner',
          date: tomorrow.toISOString(),
          startTime: '14:00',
          endTime: '14:45',
          status: 'SCHEDULED',
        })
        .expect(201);

      const classId = createResponse.body.id;
      expect(createResponse.body.status).toBe('SCHEDULED');

      // 2. Read
      const getResponse = await request(app.getHttpServer())
        .get(`/classes/${classId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);

      expect(getResponse.body.name).toBe('Lifecycle Test Class');
      expect(getResponse.body.status).toBe('SCHEDULED');

      // 3. Update (start class)
      await request(app.getHttpServer())
        .patch(`/classes/${classId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          status: 'ONGOING',
        })
        .expect(200);

      // 4. Update (complete class)
      await request(app.getHttpServer())
        .patch(`/classes/${classId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          status: 'COMPLETED',
          capacity: 20,
        })
        .expect(200);

      // 5. Verify update in list
      const listResponse = await request(app.getHttpServer())
        .get('/classes')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);

      const updatedClass = listResponse.body.data.find(
        (c: any) => c.id === classId,
      );
      expect(updatedClass.status).toBe('COMPLETED');
      expect(updatedClass.capacity).toBe(20);

      // 6. Delete
      await request(app.getHttpServer())
        .delete(`/classes/${classId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200);

      // 7. Verify deletion
      await request(app.getHttpServer())
        .get(`/classes/${classId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(404);
    });
  });

  describe('Class Schedule Validations', () => {
    it('should create multiple classes on the same day', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 3);

      // First class
      const class1 = await request(app.getHttpServer())
        .post('/classes')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Morning Class',
          gymId: testGymId,
          instructorId: testInstructorId,
          capacity: 10,
          duration: 60,
          difficulty: 'beginner',
          date: tomorrow.toISOString(),
          startTime: '08:00',
          endTime: '09:00',
        })
        .expect(201);

      // Second class (different time)
      const class2 = await request(app.getHttpServer())
        .post('/classes')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Afternoon Class',
          gymId: testGymId,
          instructorId: testInstructorId,
          capacity: 10,
          duration: 60,
          difficulty: 'intermediate',
          date: tomorrow.toISOString(),
          startTime: '15:00',
          endTime: '16:00',
        })
        .expect(201);

      expect(class1.body.id).not.toBe(class2.body.id);
      expect(class1.body.startTime).toBe('08:00');
      expect(class2.body.startTime).toBe('15:00');
    });

    it('should update class times', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 4);

      const createResponse = await request(app.getHttpServer())
        .post('/classes')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Time Update Test',
          gymId: testGymId,
          instructorId: testInstructorId,
          capacity: 10,
          duration: 60,
          difficulty: 'beginner',
          date: tomorrow.toISOString(),
          startTime: '10:00',
          endTime: '11:00',
        })
        .expect(201);

      const updateResponse = await request(app.getHttpServer())
        .patch(`/classes/${createResponse.body.id}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          startTime: '11:00',
          endTime: '12:00',
        })
        .expect(200);

      expect(updateResponse.body.startTime).toBe('11:00');
      expect(updateResponse.body.endTime).toBe('12:00');
    });
  });
});
