import { and, eq } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import * as schema from '@/drizzle/schema';

/**
 * Verifica si un usuario pertenece a un gimnasio específico
 *
 * @param db - Instancia de la base de datos Drizzle
 * @param userId - UUID del usuario
 * @param gymId - UUID del gimnasio
 * @returns true si el usuario pertenece al gimnasio, false en caso contrario
 *
 * @example
 * const belongs = await checkUserBelongsToGym(db, userId, gymId);
 * if (!belongs) {
 *   throw new ForbiddenException('User does not belong to this gym');
 * }
 */
export async function checkUserBelongsToGym(
  db: NodePgDatabase<typeof schema>,
  userId: string,
  gymId: string,
): Promise<boolean> {
  const userGym = await db.query.userGyms.findFirst({
    where: and(
      eq(schema.userGyms.userId, userId),
      eq(schema.userGyms.gymId, gymId),
    ),
    columns: {
      id: true,
    },
  });

  return !!userGym;
}

/**
 * Verifica si una clase pertenece a un gimnasio específico
 *
 * @param db - Instancia de la base de datos Drizzle
 * @param classId - UUID de la clase
 * @param gymId - UUID del gimnasio
 * @returns true si la clase pertenece al gimnasio, false en caso contrario
 *
 * @example
 * const belongs = await checkClassBelongsToGym(db, classId, gymId);
 * if (!belongs) {
 *   throw new ForbiddenException('Class does not belong to this gym');
 * }
 */
export async function checkClassBelongsToGym(
  db: NodePgDatabase<typeof schema>,
  classId: string,
  gymId: string,
): Promise<boolean> {
  const classEntity = await db.query.classes.findFirst({
    where: eq(schema.classes.id, classId),
    columns: {
      gymId: true,
    },
  });

  return classEntity?.gymId === gymId;
}

/**
 * Obtiene la relación userGym activa de un usuario
 *
 * @param db - Instancia de la base de datos Drizzle
 * @param userId - UUID del usuario
 * @returns UserGym completo o null si el usuario no tiene gimnasio activo
 *
 * @example
 * const userGym = await getUserGym(db, userId);
 * if (!userGym) {
 *   throw new ForbiddenException('User does not have an active gym membership');
 * }
 * // Puedes acceder a: userGym.id, userGym.gymId, userGym.userId, userGym.role
 */
export async function getUserGym(
  db: NodePgDatabase<typeof schema>,
  userId: string,
) {
  const userGym = await db.query.userGyms.findFirst({
    where: and(
      eq(schema.userGyms.userId, userId),
      eq(schema.userGyms.isActive, true),
      eq(schema.userGyms.isDeleted, false),
    ),
  });

  return userGym ?? null;
}
