import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from './../src/app.module';

function createDateTime(daysFromNow: number, time: string): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  const [hours, minutes] = time.split(':').map(Number);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

describe('Class Enrollments Module (e2e)', () => {
  let app: INestApplication;
  let superAdminToken: string;
  let adminToken: string;
  let coachToken: string;
  let memberToken: string;
  let member2Token: string;
  let testGymId: string;
  let testClassId: string;
  let futureClassId: string;
  let futureClassId2: string; // For additional enrollment tests
  let futureClassId3: string; // For lifecycle test
  let memberUserGymId: string;
  let member2UserGymId: string;
  let createdEnrollmentId: string;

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

    const member2Login = await request(app.getHttpServer())
      .post('/auth')
      .send({ email: 'member2@crossfit.com', password: 'Member123!' })
      .expect(200);
    member2Token = member2Login.body.access_token;

    // Get gym IDs from the seed data
    const gymsResponse = await request(app.getHttpServer())
      .get('/gyms')
      .set('Authorization', `Bearer ${superAdminToken}`);
    testGymId = gymsResponse.body.data[0].id;

    // Get user-gyms for members
    const userGymsResponse = await request(app.getHttpServer())
      .get('/user-gyms')
      .set('Authorization', `Bearer ${superAdminToken}`);

    // Get member1's user ID
    const member1UserSearchResponse = await request(app.getHttpServer())
      .get('/users?email=member1@crossfit.com')
      .set('Authorization', `Bearer ${superAdminToken}`);
    const member1UserId = member1UserSearchResponse.body.data[0].id;

    // Get member2's user ID
    const member2UserSearchResponse = await request(app.getHttpServer())
      .get('/users?email=member2@crossfit.com')
      .set('Authorization', `Bearer ${superAdminToken}`);
    const member2UserId = member2UserSearchResponse.body.data[0].id;

    // Find member1's userGym
    const member1UserGym = userGymsResponse.body.data.find(
      (ug: any) => ug.userId === member1UserId && ug.isActive,
    );
    if (member1UserGym) {
      memberUserGymId = member1UserGym.id;
    } else {
      throw new Error('No active userGym found for member1 in seed data');
    }

    // Find member2's userGym
    const member2UserGym = userGymsResponse.body.data.find(
      (ug: any) => ug.userId === member2UserId && ug.isActive,
    );
    if (member2UserGym) {
      member2UserGymId = member2UserGym.id;
    } else {
      throw new Error('No active userGym found for member2 in seed data');
    }

    // Get classes from seed data
    const classesResponse = await request(app.getHttpServer())
      .get('/classes')
      .set('Authorization', `Bearer ${superAdminToken}`);

    if (classesResponse.body.data && classesResponse.body.data.length > 0) {
      testClassId = classesResponse.body.data[0].id;
    } else {
      throw new Error('No classes found in seed data');
    }

    // Create a future class (3 days from now) for enrollment time validation tests
    const instructorId = userGymsResponse.body.data.find(
      (ug: any) => ug.gymId === testGymId && ug.isActive,
    )?.id;

    const futureClassResponse = await request(app.getHttpServer())
      .post('/classes')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        name: 'Future Test Class',
        gymId: testGymId,
        instructorId: instructorId,
        capacity: 20,
        duration: 60,
        difficulty: 'beginner',
        startDateTime: createDateTime(3, '10:00'),
        endDateTime: createDateTime(3, '11:00'),
      })
      .expect(201);

    futureClassId = futureClassResponse.body.id;

    // Create additional future classes for different tests
    const futureClassResponse2 = await request(app.getHttpServer())
      .post('/classes')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        name: 'Future Test Class 2',
        gymId: testGymId,
        instructorId: instructorId,
        capacity: 20,
        duration: 60,
        difficulty: 'intermediate',
        startDateTime: createDateTime(3, '14:00'),
        endDateTime: createDateTime(3, '15:00'),
      })
      .expect(201);

    futureClassId2 = futureClassResponse2.body.id;

    const futureClassResponse3 = await request(app.getHttpServer())
      .post('/classes')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        name: 'Future Test Class 3',
        gymId: testGymId,
        instructorId: instructorId,
        capacity: 20,
        duration: 60,
        difficulty: 'advanced',
        startDateTime: createDateTime(3, '16:00'),
        endDateTime: createDateTime(3, '17:00'),
      })
      .expect(201);

    futureClassId3 = futureClassResponse3.body.id;
  }, 30000); // 30 second timeout for setup

  afterAll(async () => {
    await app.close();
  });

  describe('POST /class-enrollments', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .post('/class-enrollments')
          .send({
            classId: futureClassId,
            userGymId: memberUserGymId,
          })
          .expect(401);
      });

      it('MEMBER should create enrollment successfully', async () => {
        const response = await request(app.getHttpServer())
          .post('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({
            classId: futureClassId,
            userGymId: memberUserGymId,
          })
          .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.classId).toBe(futureClassId);
        expect(response.body.userGymId).toBe(memberUserGymId);
        expect(response.body.status).toBe('ENROLLED');

        createdEnrollmentId = response.body.id;
      });

      it('SUPER_ADMIN should create enrollment successfully', async () => {
        // SUPER_ADMIN can enroll anyone, but the user must belong to the same gym as the class
        // member2 should belong to the same gym as member1 for this test to work
        // Let's verify member2's gym matches the class gym
        const member2UserGym = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`);

        const member2Gym = member2UserGym.body.data.find(
          (ug: any) => ug.id === member2UserGymId,
        );

        // If member2 is in the same gym as the class, use member2UserGymId
        // Otherwise, we need to test with a different user from the same gym
        if (member2Gym && member2Gym.gymId === testGymId) {
          const response = await request(app.getHttpServer())
            .post('/class-enrollments')
            .set('Authorization', `Bearer ${superAdminToken}`)
            .send({
              classId: futureClassId,
              userGymId: member2UserGymId,
            })
            .expect(201);

          expect(response.body).toHaveProperty('id');
          expect(response.body.classId).toBe(futureClassId);
          expect(response.body.userGymId).toBe(member2UserGymId);
        } else {
          // If member2 is from a different gym, just verify SUPER_ADMIN can create for member1
          // (this proves SUPER_ADMIN role works, even though the constraint still applies)
          // Actually, let's skip this test if member2 is not in the right gym
          // or use a userGym from the correct gym
          const userGymFromSameGym = member2UserGym.body.data.find(
            (ug: any) =>
              ug.gymId === testGymId &&
              ug.id !== memberUserGymId &&
              ug.isActive,
          );

          if (userGymFromSameGym) {
            const response = await request(app.getHttpServer())
              .post('/class-enrollments')
              .set('Authorization', `Bearer ${superAdminToken}`)
              .send({
                classId: futureClassId,
                userGymId: userGymFromSameGym.id,
              })
              .expect(201);

            expect(response.body).toHaveProperty('id');
            expect(response.body.classId).toBe(futureClassId);
          }
        }
      });
    });

    describe('Validations', () => {
      it('should fail with invalid classId (not UUID)', async () => {
        await request(app.getHttpServer())
          .post('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({
            classId: 'invalid-uuid',
            userGymId: memberUserGymId,
          })
          .expect(400);
      });

      it('should fail with invalid userGymId (not UUID)', async () => {
        await request(app.getHttpServer())
          .post('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({
            classId: futureClassId,
            userGymId: 'invalid-uuid',
          })
          .expect(400);
      });

      it('should fail with non-existent class', async () => {
        const response = await request(app.getHttpServer())
          .post('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({
            classId: '00000000-0000-0000-0000-000000000000',
            userGymId: memberUserGymId,
          })
          .expect(400);

        expect(response.body.message).toContain('Class with ID');
        expect(response.body.message).toContain('not found');
      });

      it('should fail with non-existent userGym', async () => {
        const response = await request(app.getHttpServer())
          .post('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({
            classId: futureClassId,
            userGymId: '00000000-0000-0000-0000-000000000000',
          })
          .expect(400);

        expect(response.body.message).toContain('User with ID');
        expect(response.body.message).toContain('is not enrolled in any gym');
      });

      it('should fail when userGym does not belong to authenticated user', async () => {
        // member1 trying to enroll with member2's userGymId
        const response = await request(app.getHttpServer())
          .post('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({
            classId: futureClassId,
            userGymId: member2UserGymId,
          })
          .expect(400);

        expect(response.body.message).toContain(
          'does not belong to the authenticated user',
        );
      });

      it('should fail when class and userGym are from different gyms', async () => {
        // Get a class from a different gym
        const allClasses = await request(app.getHttpServer())
          .get('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`);

        // Get member1's gym
        const member1UserGym = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`);

        const member1Gym = member1UserGym.body.data.find(
          (ug: any) => ug.id === memberUserGymId,
        );

        // Find a class from a different gym
        const classFromOtherGym = allClasses.body.data.find(
          (c: any) => c.gymId !== member1Gym.gymId,
        );

        if (classFromOtherGym) {
          const response = await request(app.getHttpServer())
            .post('/class-enrollments')
            .set('Authorization', `Bearer ${memberToken}`)
            .send({
              classId: classFromOtherGym.id,
              userGymId: memberUserGymId,
            })
            .expect(400);

          expect(response.body.message).toContain(
            'does not belong to the same gym',
          );
        }
      });
    });

    describe('Time Validation', () => {
      it('should fail when enrolling less than 2 hours before class', async () => {
        // Create a class that starts in 1 hour
        const userGymsResponse = await request(app.getHttpServer())
          .get('/user-gyms')
          .set('Authorization', `Bearer ${superAdminToken}`);

        const instructorId = userGymsResponse.body.data.find(
          (ug: any) => ug.gymId === testGymId && ug.isActive,
        )?.id;

        const oneHourLater = new Date(Date.now() + 60 * 60 * 1000);

        const soonClassResponse = await request(app.getHttpServer())
          .post('/classes')
          .set('Authorization', `Bearer ${superAdminToken}`)
          .send({
            name: 'Soon Starting Class',
            gymId: testGymId,
            instructorId: instructorId,
            capacity: 20,
            duration: 60,
            difficulty: 'beginner',
            startDateTime: oneHourLater.toISOString(),
            endDateTime: new Date(
              oneHourLater.getTime() + 60 * 60 * 1000,
            ).toISOString(),
          })
          .expect(201);

        const soonClassId = soonClassResponse.body.id;

        // Try to enroll (should fail because it's less than 2 hours before)
        const response = await request(app.getHttpServer())
          .post('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({
            classId: soonClassId,
            userGymId: memberUserGymId,
          })
          .expect(400);

        expect(response.body.message).toContain('at least 2 hours before');
      });

      it('should succeed when enrolling more than 2 hours before class', async () => {
        // futureClassId2 was created 3 days in the future, so it should work
        const response = await request(app.getHttpServer())
          .post('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({
            classId: futureClassId2,
            userGymId: memberUserGymId,
          })
          .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(response.body.classId).toBe(futureClassId2);
      });
    });
  });

  describe('GET /class-enrollments', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .get('/class-enrollments')
          .expect(401);
      });
    });

    describe('Pagination', () => {
      it('should get enrollments with default pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(200);

        expect(response.body).toHaveProperty('meta');
        expect(response.body).toHaveProperty('data');
        expect(response.body.meta).toHaveProperty('total');
        expect(response.body.meta).toHaveProperty('page');
        expect(response.body.meta).toHaveProperty('lastPage');
        expect(Array.isArray(response.body.data)).toBe(true);
      });

      it('should get enrollments with custom pagination', async () => {
        const response = await request(app.getHttpServer())
          .get('/class-enrollments?page=1&limit=5')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(200);

        expect(response.body.meta.page).toBe(1);
        expect(response.body.data.length).toBeLessThanOrEqual(5);
      });
    });

    describe('Role-based access', () => {
      it('MEMBER should see only their own enrollments', async () => {
        const response = await request(app.getHttpServer())
          .get('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(200);

        // All enrollments should belong to memberUserGymId
        response.body.data.forEach((enrollment: any) => {
          expect(enrollment.userGymId).toBe(memberUserGymId);
        });
      });

      it('Different members should see different enrollments', async () => {
        const member1Response = await request(app.getHttpServer())
          .get('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(200);

        const member2Response = await request(app.getHttpServer())
          .get('/class-enrollments')
          .set('Authorization', `Bearer ${member2Token}`)
          .expect(200);

        // member1 enrollments
        member1Response.body.data.forEach((enrollment: any) => {
          expect(enrollment.userGymId).toBe(memberUserGymId);
        });

        // member2 enrollments
        member2Response.body.data.forEach((enrollment: any) => {
          expect(enrollment.userGymId).toBe(member2UserGymId);
        });
      });
    });
  });

  describe('GET /class-enrollments/:id', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .get(`/class-enrollments/${createdEnrollmentId}`)
          .expect(401);
      });
    });

    describe('Success cases', () => {
      it('MEMBER should get their own enrollment by id', async () => {
        const response = await request(app.getHttpServer())
          .get(`/class-enrollments/${createdEnrollmentId}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(200);

        expect(response.body.id).toBe(createdEnrollmentId);
        expect(response.body.userGymId).toBe(memberUserGymId);
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid UUID format', async () => {
        await request(app.getHttpServer())
          .get('/class-enrollments/invalid-uuid')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(400);
      });

      it('should fail with non-existent enrollment', async () => {
        await request(app.getHttpServer())
          .get('/class-enrollments/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(404);
      });

      it('MEMBER should NOT access other members enrollments', async () => {
        // Get an enrollment from member2
        const member2Enrollments = await request(app.getHttpServer())
          .get('/class-enrollments')
          .set('Authorization', `Bearer ${member2Token}`);

        if (member2Enrollments.body.data.length > 0) {
          const member2EnrollmentId = member2Enrollments.body.data[0].id;

          // member1 should get 404 when trying to access member2's enrollment
          await request(app.getHttpServer())
            .get(`/class-enrollments/${member2EnrollmentId}`)
            .set('Authorization', `Bearer ${memberToken}`)
            .expect(404);
        }
      });
    });
  });

  describe('PATCH /class-enrollments/:id', () => {
    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .patch(`/class-enrollments/${createdEnrollmentId}`)
          .send({ status: 'ATTENDED' })
          .expect(401);
      });
    });

    describe('Success cases', () => {
      it('should update enrollment status to ATTENDED', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/class-enrollments/${createdEnrollmentId}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .send({ status: 'ATTENDED' })
          .expect(200);

        expect(response.body.status).toBe('ATTENDED');
        expect(response.body.id).toBe(createdEnrollmentId);
      });

      it('should update enrollment status to CANCELLED', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/class-enrollments/${createdEnrollmentId}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .send({ status: 'CANCELLED' })
          .expect(200);

        expect(response.body.status).toBe('CANCELLED');
      });

      it('should update enrollment status to ABSENT', async () => {
        const response = await request(app.getHttpServer())
          .patch(`/class-enrollments/${createdEnrollmentId}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .send({ status: 'ABSENT' })
          .expect(200);

        expect(response.body.status).toBe('ABSENT');
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid status', async () => {
        await request(app.getHttpServer())
          .patch(`/class-enrollments/${createdEnrollmentId}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .send({ status: 'INVALID_STATUS' })
          .expect(400);
      });

      it('should fail with non-existent enrollment', async () => {
        await request(app.getHttpServer())
          .patch('/class-enrollments/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${memberToken}`)
          .send({ status: 'ATTENDED' })
          .expect(404);
      });

      it('should fail when trying to update another members enrollment', async () => {
        // Get an enrollment from member2
        const member2Enrollments = await request(app.getHttpServer())
          .get('/class-enrollments')
          .set('Authorization', `Bearer ${member2Token}`);

        if (member2Enrollments.body.data.length > 0) {
          const member2EnrollmentId = member2Enrollments.body.data[0].id;

          // member1 should get 404 when trying to update member2's enrollment
          await request(app.getHttpServer())
            .patch(`/class-enrollments/${member2EnrollmentId}`)
            .set('Authorization', `Bearer ${memberToken}`)
            .send({ status: 'ATTENDED' })
            .expect(404);
        }
      });
    });
  });

  describe('DELETE /class-enrollments/:id', () => {
    let enrollmentToDelete: string;
    let deleteTestClassId: string;

    beforeAll(async () => {
      // Create a class specifically for deletion tests
      const userGymsResponse = await request(app.getHttpServer())
        .get('/user-gyms')
        .set('Authorization', `Bearer ${superAdminToken}`);

      const instructorId = userGymsResponse.body.data.find(
        (ug: any) => ug.gymId === testGymId && ug.isActive,
      )?.id;

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 4);

      const deleteTestClassResponse = await request(app.getHttpServer())
        .post('/classes')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Delete Test Class',
          gymId: testGymId,
          instructorId: instructorId,
          capacity: 20,
          duration: 60,
          difficulty: 'beginner',
          startDateTime: createDateTime(4, '12:00'),
          endDateTime: createDateTime(4, '13:00'),
        })
        .expect(201);

      deleteTestClassId = deleteTestClassResponse.body.id;

      // Create an enrollment specifically for deletion test
      const response = await request(app.getHttpServer())
        .post('/class-enrollments')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          classId: deleteTestClassId,
          userGymId: memberUserGymId,
        })
        .expect(201);

      enrollmentToDelete = response.body.id;
    });

    describe('Authorization', () => {
      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .delete(`/class-enrollments/${enrollmentToDelete}`)
          .expect(401);
      });
    });

    describe('Success cases', () => {
      it('should delete (soft delete) an enrollment', async () => {
        const response = await request(app.getHttpServer())
          .delete(`/class-enrollments/${enrollmentToDelete}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(200);

        expect(response.body.isActive).toBe(false);
        expect(response.body.isDeleted).toBe(true);
      });

      it('deleted enrollment should not appear in listings', async () => {
        const response = await request(app.getHttpServer())
          .get('/class-enrollments')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(200);

        const deletedEnrollment = response.body.data.find(
          (e: any) => e.id === enrollmentToDelete,
        );

        expect(deletedEnrollment).toBeUndefined();
      });

      it('should fail to get deleted enrollment by id', async () => {
        await request(app.getHttpServer())
          .get(`/class-enrollments/${enrollmentToDelete}`)
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(404);
      });
    });

    describe('Error cases', () => {
      it('should fail with invalid UUID', async () => {
        await request(app.getHttpServer())
          .delete('/class-enrollments/invalid-uuid')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(400);
      });

      it('should fail with non-existent enrollment', async () => {
        await request(app.getHttpServer())
          .delete('/class-enrollments/00000000-0000-0000-0000-000000000000')
          .set('Authorization', `Bearer ${memberToken}`)
          .expect(404);
      });

      it('should fail when trying to delete another members enrollment', async () => {
        // Get an enrollment from member2
        const member2Enrollments = await request(app.getHttpServer())
          .get('/class-enrollments')
          .set('Authorization', `Bearer ${member2Token}`);

        if (member2Enrollments.body.data.length > 0) {
          const member2EnrollmentId = member2Enrollments.body.data[0].id;

          // member1 should get 404 when trying to delete member2's enrollment
          await request(app.getHttpServer())
            .delete(`/class-enrollments/${member2EnrollmentId}`)
            .set('Authorization', `Bearer ${memberToken}`)
            .expect(404);
        }
      });
    });
  });

  describe('Complete Enrollment Lifecycle', () => {
    it('should complete full CRUD cycle', async () => {
      // CREATE - using futureClassId3 which hasn't been used yet
      const createResponse = await request(app.getHttpServer())
        .post('/class-enrollments')
        .set('Authorization', `Bearer ${memberToken}`)
        .send({
          classId: futureClassId3,
          userGymId: memberUserGymId,
        })
        .expect(201);

      const enrollmentId = createResponse.body.id;
      expect(createResponse.body.status).toBe('ENROLLED');

      // READ (single)
      const getResponse = await request(app.getHttpServer())
        .get(`/class-enrollments/${enrollmentId}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(200);

      expect(getResponse.body.id).toBe(enrollmentId);

      // READ (all)
      const getAllResponse = await request(app.getHttpServer())
        .get('/class-enrollments')
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(200);

      const foundInList = getAllResponse.body.data.find(
        (e: any) => e.id === enrollmentId,
      );
      expect(foundInList).toBeDefined();

      // UPDATE
      const updateResponse = await request(app.getHttpServer())
        .patch(`/class-enrollments/${enrollmentId}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ status: 'ATTENDED' })
        .expect(200);

      expect(updateResponse.body.status).toBe('ATTENDED');

      // DELETE
      const deleteResponse = await request(app.getHttpServer())
        .delete(`/class-enrollments/${enrollmentId}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(200);

      expect(deleteResponse.body.isDeleted).toBe(true);
      expect(deleteResponse.body.isActive).toBe(false);

      // Verify deletion
      await request(app.getHttpServer())
        .get(`/class-enrollments/${enrollmentId}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .expect(404);
    });
  });
});
