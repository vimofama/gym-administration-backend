ALTER TABLE "ClassEnrollment" RENAME COLUMN "userId" TO "userGymId";--> statement-breakpoint
ALTER TABLE "ClassEnrollment" DROP CONSTRAINT "ClassEnrollment_userId_User_id_fk";
--> statement-breakpoint
ALTER TABLE "Class" DROP CONSTRAINT "Class_instructorId_User_id_fk";
--> statement-breakpoint
DROP INDEX "ClassEnrollment_classId_userId_key";--> statement-breakpoint
DROP INDEX "ClassEnrollment_userId_idx";--> statement-breakpoint
ALTER TABLE "ClassEnrollment" ADD CONSTRAINT "ClassEnrollment_userGymId_UserGym_id_fk" FOREIGN KEY ("userGymId") REFERENCES "public"."UserGym"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Class" ADD CONSTRAINT "Class_instructorId_UserGym_id_fk" FOREIGN KEY ("instructorId") REFERENCES "public"."UserGym"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ClassEnrollment_classId_userGymId_key" ON "ClassEnrollment" USING btree ("classId","userGymId");--> statement-breakpoint
CREATE INDEX "ClassEnrollment_userGymId_idx" ON "ClassEnrollment" USING btree ("userGymId");