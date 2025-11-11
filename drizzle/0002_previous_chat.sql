DROP INDEX "Class_date_idx";--> statement-breakpoint

-- Agregar nuevas columnas temporalmente como nullable
ALTER TABLE "Class" ADD COLUMN "startDateTime" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "Class" ADD COLUMN "endDateTime" timestamp with time zone;--> statement-breakpoint

-- Migrar datos existentes: combinar date + startTime/endTime
-- Asumiendo zona horaria UTC por defecto (ajustar según necesidad)
UPDATE "Class" 
SET "startDateTime" = ("date"::date + "startTime"::time) AT TIME ZONE 'UTC'
WHERE "date" IS NOT NULL AND "startTime" IS NOT NULL;--> statement-breakpoint

UPDATE "Class" 
SET "endDateTime" = ("date"::date + "endTime"::time) AT TIME ZONE 'UTC'
WHERE "date" IS NOT NULL AND "endTime" IS NOT NULL;--> statement-breakpoint

-- Hacer las columnas NOT NULL ahora que tienen datos
ALTER TABLE "Class" ALTER COLUMN "startDateTime" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "Class" ALTER COLUMN "endDateTime" SET NOT NULL;--> statement-breakpoint

-- Crear índice en la nueva columna
CREATE INDEX "Class_startDateTime_idx" ON "Class" USING btree ("startDateTime");--> statement-breakpoint

-- Eliminar columnas antiguas
ALTER TABLE "Class" DROP COLUMN "date";--> statement-breakpoint
ALTER TABLE "Class" DROP COLUMN "startTime";--> statement-breakpoint
ALTER TABLE "Class" DROP COLUMN "endTime";