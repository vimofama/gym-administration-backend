import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

// Enums
export const roleTypeEnum = pgEnum('role_type', [
  'SUPER_ADMIN',
  'ADMIN',
  'COACH',
  'MEMBER',
]);
export const membershipStatusEnum = pgEnum('membership_status', [
  'ACTIVE',
  'PENDING',
  'PAUSED',
  'CANCELLED',
  'EXPIRED',
]);
export const classStatusEnum = pgEnum('class_status', [
  'SCHEDULED',
  'ONGOING',
  'COMPLETED',
  'CANCELLED',
]);
export const enrollmentStatusEnum = pgEnum('enrollment_status', [
  'ENROLLED',
  'ATTENDED',
  'ABSENT',
  'CANCELLED',
]);

// Tables
export const users = pgTable(
  'User',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    password: varchar('password', { length: 255 }).notNull(),
    firstName: varchar('firstName', { length: 255 }).notNull(),
    lastName: varchar('lastName', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 50 }),
    dateOfBirth: timestamp('dateOfBirth'),
    role: roleTypeEnum('role').default('MEMBER').notNull(),
    isActive: boolean('isActive').default(true).notNull(),
    isDeleted: boolean('isDeleted').default(false).notNull(),
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull(),
  },
  (table) => ({
    emailIdx: index('User_email_idx').on(table.email),
    roleIdx: index('User_role_idx').on(table.role),
    isDeletedIdx: index('User_isDeleted_idx').on(table.isDeleted),
  }),
);

export const gyms = pgTable(
  'Gym',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    address: varchar('address', { length: 500 }).notNull(),
    city: varchar('city', { length: 255 }).notNull(),
    state: varchar('state', { length: 255 }),
    country: varchar('country', { length: 255 }).notNull(),
    zipCode: varchar('zipCode', { length: 20 }),
    phone: varchar('phone', { length: 50 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    isActive: boolean('isActive').default(true).notNull(),
    isDeleted: boolean('isDeleted').default(false).notNull(),
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull(),
  },
  (table) => ({
    nameIdx: index('Gym_name_idx').on(table.name),
    isDeletedIdx: index('Gym_isDeleted_idx').on(table.isDeleted),
  }),
);

export const userGyms = pgTable(
  'UserGym',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('userId')
      .notNull()
      .references(() => users.id),
    gymId: uuid('gymId')
      .notNull()
      .references(() => gyms.id),
    membershipType: varchar('membershipType', { length: 255 }),
    membershipStatus: membershipStatusEnum('membershipStatus')
      .default('ACTIVE')
      .notNull(),
    startDate: timestamp('startDate').defaultNow().notNull(),
    endDate: timestamp('endDate'),
    isActive: boolean('isActive').default(true).notNull(),
    isDeleted: boolean('isDeleted').default(false).notNull(),
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull(),
  },
  (table) => ({
    userGymUnique: uniqueIndex('UserGym_userId_gymId_key').on(
      table.userId,
      table.gymId,
    ),
    userIdIdx: index('UserGym_userId_idx').on(table.userId),
    gymIdIdx: index('UserGym_gymId_idx').on(table.gymId),
    membershipStatusIdx: index('UserGym_membershipStatus_idx').on(
      table.membershipStatus,
    ),
    isDeletedIdx: index('UserGym_isDeleted_idx').on(table.isDeleted),
  }),
);

export const classes = pgTable(
  'Class',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    gymId: uuid('gymId')
      .notNull()
      .references(() => gyms.id),
    instructorId: uuid('instructorId')
      .notNull()
      .references(() => userGyms.id),
    capacity: integer('capacity').notNull(),
    duration: integer('duration').notNull(),
    difficulty: varchar('difficulty', { length: 50 }).notNull(),
    startDateTime: timestamp('startDateTime', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
    endDateTime: timestamp('endDateTime', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
    status: classStatusEnum('status').default('SCHEDULED').notNull(),
    isActive: boolean('isActive').default(true).notNull(),
    isDeleted: boolean('isDeleted').default(false).notNull(),
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull(),
  },
  (table) => ({
    gymIdIdx: index('Class_gymId_idx').on(table.gymId),
    instructorIdIdx: index('Class_instructorId_idx').on(table.instructorId),
    startDateTimeIdx: index('Class_startDateTime_idx').on(table.startDateTime),
    statusIdx: index('Class_status_idx').on(table.status),
    isDeletedIdx: index('Class_isDeleted_idx').on(table.isDeleted),
  }),
);

export const classEnrollments = pgTable(
  'ClassEnrollment',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    classId: uuid('classId')
      .notNull()
      .references(() => classes.id),
    userGymId: uuid('userGymId')
      .notNull()
      .references(() => userGyms.id),
    status: enrollmentStatusEnum('status').default('ENROLLED').notNull(),
    enrollmentDate: timestamp('enrollmentDate').defaultNow().notNull(),
    isActive: boolean('isActive').default(true).notNull(),
    isDeleted: boolean('isDeleted').default(false).notNull(),
    createdAt: timestamp('createdAt').defaultNow().notNull(),
    updatedAt: timestamp('updatedAt').defaultNow().notNull(),
  },
  (table) => ({
    classUserUnique: uniqueIndex('ClassEnrollment_classId_userGymId_key').on(
      table.classId,
      table.userGymId,
    ),
    classIdIdx: index('ClassEnrollment_classId_idx').on(table.classId),
    userGymIdIdx: index('ClassEnrollment_userGymId_idx').on(table.userGymId),
    statusIdx: index('ClassEnrollment_status_idx').on(table.status),
    isDeletedIdx: index('ClassEnrollment_isDeleted_idx').on(table.isDeleted),
  }),
);

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  userGyms: many(userGyms),
}));

export const gymsRelations = relations(gyms, ({ many }) => ({
  userGyms: many(userGyms),
  classes: many(classes),
}));

export const userGymsRelations = relations(userGyms, ({ one, many }) => ({
  user: one(users, {
    fields: [userGyms.userId],
    references: [users.id],
  }),
  gym: one(gyms, {
    fields: [userGyms.gymId],
    references: [gyms.id],
  }),
  instructorClasses: many(classes),
  classEnrollments: many(classEnrollments),
}));

export const classesRelations = relations(classes, ({ one, many }) => ({
  gym: one(gyms, {
    fields: [classes.gymId],
    references: [gyms.id],
  }),
  instructor: one(userGyms, {
    fields: [classes.instructorId],
    references: [userGyms.id],
  }),
  classEnrollments: many(classEnrollments),
}));

export const classEnrollmentsRelations = relations(
  classEnrollments,
  ({ one }) => ({
    class: one(classes, {
      fields: [classEnrollments.classId],
      references: [classes.id],
    }),
    userGym: one(userGyms, {
      fields: [classEnrollments.userGymId],
      references: [userGyms.id],
    }),
  }),
);
