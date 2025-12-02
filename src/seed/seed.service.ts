import { Inject, Injectable, Logger } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import * as bcrypt from 'bcryptjs';

import { DrizzleProvider } from '@/drizzle/drizzle.provider';
import * as sc from '@/drizzle/schema';

// Import JSON data
import usersData from './data/users.data.json';
import gymsData from './data/gyms.data.json';
import userGymsData from './data/user-gyms.data.json';
import classesData from './data/classes.data.json';
import classEnrollmentsData from './data/class-enrollments.data.json';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @Inject(DrizzleProvider)
    private readonly drizzle: NodePgDatabase<typeof sc>,
  ) {}

  async runSeed() {
    try {
      await this.cleanDatabase();

      const createdUsers = await this.seedUsers();

      const createdGyms = await this.seedGyms();

      const createdUserGyms = await this.seedUserGyms(
        createdUsers,
        createdGyms,
      );

      const createdClasses = await this.seedClasses(
        createdGyms,
        createdUserGyms,
      );

      const createdEnrollments = await this.seedClassEnrollments(
        createdClasses,
        createdUserGyms,
      );

      return {
        success: true,
        message: 'Database seeded successfully',
        data: {
          users: createdUsers.length,
          gyms: createdGyms.length,
          userGyms: createdUserGyms.length,
          classes: createdClasses.length,
          enrollments: createdEnrollments.length,
        },
      };
    } catch (error) {
      this.logger.error('Error seeding database:', error);
      throw error;
    }
  }

  private async cleanDatabase() {
    await this.drizzle.delete(sc.classEnrollments);

    await this.drizzle.delete(sc.classes);

    await this.drizzle.delete(sc.userGyms);

    await this.drizzle.delete(sc.gyms);

    await this.drizzle.delete(sc.users);
  }

  private async seedUsers() {
    const users: (typeof sc.users.$inferSelect)[] = [];

    for (const userData of usersData) {
      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);

      const [user] = await this.drizzle
        .insert(sc.users)
        .values({
          email: userData.email,
          password: hashedPassword,
          firstName: userData.firstName,
          lastName: userData.lastName,
          phone: userData.phone,
          dateOfBirth: userData.dateOfBirth
            ? new Date(userData.dateOfBirth)
            : null,
          role: userData.role as any,
        })
        .onConflictDoNothing()
        .returning();

      if (user) {
        users.push(user);
      }
    }

    return users;
  }

  private async seedGyms() {
    const gyms: (typeof sc.gyms.$inferSelect)[] = [];

    for (const gymData of gymsData) {
      const [gym] = await this.drizzle
        .insert(sc.gyms)
        .values({
          name: gymData.name,
          description: gymData.description,
          address: gymData.address,
          city: gymData.city,
          state: gymData.state,
          country: gymData.country,
          zipCode: gymData.zipCode,
          phone: gymData.phone,
          email: gymData.email,
        })
        .onConflictDoNothing()
        .returning();

      if (gym) {
        gyms.push(gym);
      }
    }

    return gyms;
  }

  private async seedUserGyms(
    users: (typeof sc.users.$inferSelect)[],
    gyms: (typeof sc.gyms.$inferSelect)[],
  ) {
    const userGyms: (typeof sc.userGyms.$inferSelect)[] = [];

    for (const userGymData of userGymsData) {
      // Find user by email
      const user = users.find((u) => u.email === userGymData.userEmail);
      if (!user) {
        continue;
      }

      // Find gym by name
      const gym = gyms.find((g) => g.name === userGymData.gymName);
      if (!gym) {
        continue;
      }

      const [userGym] = await this.drizzle
        .insert(sc.userGyms)
        .values({
          userId: user.id,
          gymId: gym.id,
          membershipType: userGymData.membershipType,
          membershipStatus: userGymData.membershipStatus as any,
          startDate: new Date(),
          endDate: null,
        })
        .onConflictDoNothing()
        .returning();

      if (userGym) {
        userGyms.push(userGym);
      }
    }

    return userGyms;
  }

  private async seedClasses(
    gyms: (typeof sc.gyms.$inferSelect)[],
    userGyms: (typeof sc.userGyms.$inferSelect)[],
  ) {
    const classes: (typeof sc.classes.$inferSelect)[] = [];

    for (const classData of classesData) {
      // Find gym by name
      const gym = gyms.find((g) => g.name === classData.gymName);
      if (!gym) {
        continue;
      }

      // Find instructor
      const [instructor] = await this.drizzle
        .select()
        .from(sc.users)
        .where(eq(sc.users.email, classData.instructorEmail))
        .limit(1);

      if (!instructor) {
        continue;
      }

      const instructorGym = userGyms.find(
        (ug) => ug.userId === instructor.id && ug.gymId === gym.id,
      );

      if (!instructorGym) {
        continue;
      }

      // Calculate start and end date/time
      const classDate = new Date();
      classDate.setDate(classDate.getDate() + classData.daysFromNow);

      // Parse start time and create startDateTime
      const [startHours, startMinutes] = classData.startTime
        .split(':')
        .map(Number);
      const startDateTime = new Date(classDate);
      startDateTime.setHours(startHours, startMinutes, 0, 0);

      // Parse end time and create endDateTime
      const [endHours, endMinutes] = classData.endTime.split(':').map(Number);
      const endDateTime = new Date(classDate);
      endDateTime.setHours(endHours, endMinutes, 0, 0);

      const [classRecord] = await this.drizzle
        .insert(sc.classes)
        .values({
          name: classData.name,
          description: classData.description,
          gymId: gym.id,
          instructorId: instructorGym.id,
          capacity: classData.capacity,
          duration: classData.duration,
          difficulty: classData.difficulty,
          startDateTime,
          endDateTime,
          status: 'SCHEDULED',
        })
        .returning();

      if (classRecord) {
        classes.push(classRecord);
      }
    }

    return classes;
  }

  private async seedClassEnrollments(
    classes: (typeof sc.classes.$inferSelect)[],
    userGyms: (typeof sc.userGyms.$inferSelect)[],
  ) {
    const enrollments: (typeof sc.classEnrollments.$inferSelect)[] = [];

    for (const enrollmentData of classEnrollmentsData) {
      // Find class by name
      const classRecord = classes.find(
        (c) => c.name === enrollmentData.className,
      );
      if (!classRecord) {
        continue;
      }

      // Find user by email
      const [user] = await this.drizzle
        .select()
        .from(sc.users)
        .where(eq(sc.users.email, enrollmentData.userEmail))
        .limit(1);

      if (!user) {
        continue;
      }

      // Find userGym for the class's gym
      const userGym = userGyms.find(
        (ug) => ug.userId === user.id && ug.gymId === classRecord.gymId,
      );

      if (!userGym) {
        continue;
      }

      const [enrollment] = await this.drizzle
        .insert(sc.classEnrollments)
        .values({
          classId: classRecord.id,
          userGymId: userGym.id,
          status: enrollmentData.status as any,
        })
        .onConflictDoNothing()
        .returning();

      if (enrollment) {
        enrollments.push(enrollment);
      }
    }

    return enrollments;
  }
}
