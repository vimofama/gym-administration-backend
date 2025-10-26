```prisma
// This is your Prisma schema file,
// learn more about it in the docs: https://pris.ly/d/prisma-schema

// Looking for ways to speed up your queries, or scale easily with your serverless or edge functions?
// Try Prisma Accelerate: https://pris.ly/cli/accelerate-init

generator client {
  provider = "prisma-client"
  output   = "../generated/prisma"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Enums

enum RoleType {
  SUPER_ADMIN
  ADMIN
  COACH
  MEMBER
}

enum MembershipStatus {
  ACTIVE
  PENDING
  PAUSED
  CANCELLED
  EXPIRED
}

enum ClassStatus {
  SCHEDULED
  ONGOING
  COMPLETED
  CANCELLED
}

enum EnrollmentStatus {
  ENROLLED
  ATTENDED
  ABSENT
  CANCELLED
}

// Models

model User {
  id          String    @id @default(uuid())
  email       String    @unique
  password    String
  firstName   String
  lastName    String
  phone       String?
  dateOfBirth DateTime?
  role        RoleType  @default(MEMBER)
  isActive    Boolean   @default(true)
  isDeleted   Boolean   @default(false)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  // Relaciones
  userGyms          UserGym[]
  classEnrollments  ClassEnrollment[]
  instructorClasses Class[]           @relation("ClassInstructor")

  @@index([email])
  @@index([role])
  @@index([isDeleted])
}

model Gym {
  id          String   @id @default(uuid())
  name        String
  description String?
  address     String
  city        String
  state       String?
  country     String
  zipCode     String?
  phone       String
  email       String
  isActive    Boolean  @default(true)
  isDeleted   Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  // Relaciones
  userGyms UserGym[]
  classes  Class[]

  @@index([name])
  @@index([isDeleted])
}

model UserGym {
  id               String           @id @default(uuid())
  userId           String
  gymId            String
  membershipType   String?
  membershipStatus MembershipStatus @default(ACTIVE)
  startDate        DateTime         @default(now())
  endDate          DateTime?
  isActive         Boolean          @default(true)
  isDeleted        Boolean          @default(false)
  createdAt        DateTime         @default(now())
  updatedAt        DateTime         @updatedAt

  // Relaciones
  user User @relation(fields: [userId], references: [id])
  gym  Gym  @relation(fields: [gymId], references: [id])

  @@unique([userId, gymId])
  @@index([userId])
  @@index([gymId])
  @@index([membershipStatus])
  @@index([isDeleted])
}

model Class {
  id           String      @id @default(uuid())
  name         String
  description  String?
  gymId        String
  instructorId String
  capacity     Int
  duration     Int // duración en minutos
  difficulty   String // beginner, intermediate, advanced
  date         DateTime
  startTime    String // formato HH:mm
  endTime      String // formato HH:mm
  status       ClassStatus @default(SCHEDULED)
  isActive     Boolean     @default(true)
  isDeleted    Boolean     @default(false)
  createdAt    DateTime    @default(now())
  updatedAt    DateTime    @updatedAt

  // Relaciones
  gym              Gym               @relation(fields: [gymId], references: [id])
  instructor       User              @relation("ClassInstructor", fields: [instructorId], references: [id])
  classEnrollments ClassEnrollment[]

  @@index([gymId])
  @@index([instructorId])
  @@index([date])
  @@index([status])
  @@index([isDeleted])
}

model ClassEnrollment {
  id             String           @id @default(uuid())
  classId        String
  userId         String
  status         EnrollmentStatus @default(ENROLLED)
  enrollmentDate DateTime         @default(now())
  isActive       Boolean          @default(true)
  isDeleted      Boolean          @default(false)
  createdAt      DateTime         @default(now())
  updatedAt      DateTime         @updatedAt

  // Relaciones
  class Class @relation(fields: [classId], references: [id])
  user  User  @relation(fields: [userId], references: [id])

  @@unique([classId, userId])
  @@index([classId])
  @@index([userId])
  @@index([status])
  @@index([isDeleted])
}
```