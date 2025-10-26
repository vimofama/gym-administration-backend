CREATE TYPE "public"."class_status" AS ENUM('SCHEDULED', 'ONGOING', 'COMPLETED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."enrollment_status" AS ENUM('ENROLLED', 'ATTENDED', 'ABSENT', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."membership_status" AS ENUM('ACTIVE', 'PENDING', 'PAUSED', 'CANCELLED', 'EXPIRED');--> statement-breakpoint
CREATE TYPE "public"."role_type" AS ENUM('SUPER_ADMIN', 'ADMIN', 'COACH', 'MEMBER');--> statement-breakpoint
CREATE TABLE "ClassEnrollment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"classId" uuid NOT NULL,
	"userId" uuid NOT NULL,
	"status" "enrollment_status" DEFAULT 'ENROLLED' NOT NULL,
	"enrollmentDate" timestamp DEFAULT now() NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"isDeleted" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Class" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"gymId" uuid NOT NULL,
	"instructorId" uuid NOT NULL,
	"capacity" integer NOT NULL,
	"duration" integer NOT NULL,
	"difficulty" varchar(50) NOT NULL,
	"date" timestamp NOT NULL,
	"startTime" varchar(10) NOT NULL,
	"endTime" varchar(10) NOT NULL,
	"status" "class_status" DEFAULT 'SCHEDULED' NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"isDeleted" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "Gym" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"address" varchar(500) NOT NULL,
	"city" varchar(255) NOT NULL,
	"state" varchar(255),
	"country" varchar(255) NOT NULL,
	"zipCode" varchar(20),
	"phone" varchar(50) NOT NULL,
	"email" varchar(255) NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"isDeleted" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "UserGym" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"userId" uuid NOT NULL,
	"gymId" uuid NOT NULL,
	"membershipType" varchar(255),
	"membershipStatus" "membership_status" DEFAULT 'ACTIVE' NOT NULL,
	"startDate" timestamp DEFAULT now() NOT NULL,
	"endDate" timestamp,
	"isActive" boolean DEFAULT true NOT NULL,
	"isDeleted" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "User" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(255) NOT NULL,
	"password" varchar(255) NOT NULL,
	"firstName" varchar(255) NOT NULL,
	"lastName" varchar(255) NOT NULL,
	"phone" varchar(50),
	"dateOfBirth" timestamp,
	"role" "role_type" DEFAULT 'MEMBER' NOT NULL,
	"isActive" boolean DEFAULT true NOT NULL,
	"isDeleted" boolean DEFAULT false NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "User_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "ClassEnrollment" ADD CONSTRAINT "ClassEnrollment_classId_Class_id_fk" FOREIGN KEY ("classId") REFERENCES "public"."Class"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ClassEnrollment" ADD CONSTRAINT "ClassEnrollment_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Class" ADD CONSTRAINT "Class_gymId_Gym_id_fk" FOREIGN KEY ("gymId") REFERENCES "public"."Gym"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Class" ADD CONSTRAINT "Class_instructorId_User_id_fk" FOREIGN KEY ("instructorId") REFERENCES "public"."User"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "UserGym" ADD CONSTRAINT "UserGym_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "UserGym" ADD CONSTRAINT "UserGym_gymId_Gym_id_fk" FOREIGN KEY ("gymId") REFERENCES "public"."Gym"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ClassEnrollment_classId_userId_key" ON "ClassEnrollment" USING btree ("classId","userId");--> statement-breakpoint
CREATE INDEX "ClassEnrollment_classId_idx" ON "ClassEnrollment" USING btree ("classId");--> statement-breakpoint
CREATE INDEX "ClassEnrollment_userId_idx" ON "ClassEnrollment" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "ClassEnrollment_status_idx" ON "ClassEnrollment" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ClassEnrollment_isDeleted_idx" ON "ClassEnrollment" USING btree ("isDeleted");--> statement-breakpoint
CREATE INDEX "Class_gymId_idx" ON "Class" USING btree ("gymId");--> statement-breakpoint
CREATE INDEX "Class_instructorId_idx" ON "Class" USING btree ("instructorId");--> statement-breakpoint
CREATE INDEX "Class_date_idx" ON "Class" USING btree ("date");--> statement-breakpoint
CREATE INDEX "Class_status_idx" ON "Class" USING btree ("status");--> statement-breakpoint
CREATE INDEX "Class_isDeleted_idx" ON "Class" USING btree ("isDeleted");--> statement-breakpoint
CREATE INDEX "Gym_name_idx" ON "Gym" USING btree ("name");--> statement-breakpoint
CREATE INDEX "Gym_isDeleted_idx" ON "Gym" USING btree ("isDeleted");--> statement-breakpoint
CREATE UNIQUE INDEX "UserGym_userId_gymId_key" ON "UserGym" USING btree ("userId","gymId");--> statement-breakpoint
CREATE INDEX "UserGym_userId_idx" ON "UserGym" USING btree ("userId");--> statement-breakpoint
CREATE INDEX "UserGym_gymId_idx" ON "UserGym" USING btree ("gymId");--> statement-breakpoint
CREATE INDEX "UserGym_membershipStatus_idx" ON "UserGym" USING btree ("membershipStatus");--> statement-breakpoint
CREATE INDEX "UserGym_isDeleted_idx" ON "UserGym" USING btree ("isDeleted");--> statement-breakpoint
CREATE INDEX "User_email_idx" ON "User" USING btree ("email");--> statement-breakpoint
CREATE INDEX "User_role_idx" ON "User" USING btree ("role");--> statement-breakpoint
CREATE INDEX "User_isDeleted_idx" ON "User" USING btree ("isDeleted");