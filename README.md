# CrossFit Administration App — Backend

Repositorio de la API backend para la aplicación de administración de centros deportivos.

Este proyecto usa NestJS + Prisma (PostgreSQL) y contiene la lógica para usuarios, gimnasios, clases y matrículas.

## Contenido rápido

- Lenguaje: TypeScript
- Framework: NestJS
- ORM: Prisma (cliente generado en `generated/prisma`)
- Gestor de paquetes: pnpm (usa `pnpm dlx` en lugar de `npx`)

## Requisitos

- Node.js 18+ recomendado
- pnpm instalado
- PostgreSQL (o una URL compatible en `DATABASE_URL`)

## Instalación

1. Instala dependencias desde la raíz del proyecto `backend-app`:

```powershell
pnpm install
```

2. Crea un archivo `.env` en la carpeta `backend-app` con la variable:

```text
DATABASE_URL="postgresql://usuario:contraseña@host:5432/dbname?schema=public"
```

Nota: asegúrate de ejecutar los comandos desde la carpeta `backend-app` para que Prisma encuentre `prisma/schema.prisma` y el `.env` local.

## comandos útiles de Prisma (usar pnpm dlx)

- Generar cliente (después de editar `schema.prisma`):

```powershell
pnpm dlx prisma generate --schema=prisma/schema.prisma
```

- Ejecutar migraciones y crear la base de datos localmente (ejecutar desde `backend-app`):

```powershell
pnpm dlx prisma migrate dev --schema=prisma/schema.prisma --name init
```

- Abrir Prisma Studio (explorar datos):

```powershell
pnpm dlx prisma studio --schema=prisma/schema.prisma
```

- Traer esquema desde DB existente:

```powershell
pnpm dlx prisma db pull --schema=prisma/schema.prisma
```

Si recibes error "Missing required environment variable: DATABASE_URL":

- Verifica que el `.env` esté en `backend-app/` y tenga `DATABASE_URL` definido.
- Ejecuta los comandos desde la carpeta `backend-app` (ej. `cd C:\ruta\a\backend-app`).
- Alternativamente, exporta la variable en PowerShell antes de correr el comando:

```powershell
$env:DATABASE_URL = "postgresql://user:pass@host:5432/dbname"
pnpm dlx prisma migrate dev --schema=prisma/schema.prisma --name init
```

## Estructura de datos / Entidades (resumen)

Las entidades principales están modeladas en `prisma/schema.prisma`. Resumen:

- User: representa usuarios del sistema (admins, coaches, members). Campos clave: `id`, `email`, `password`, `firstName`, `lastName`, `role`, `isActive`.
- Gym: datos del centro deportivo (nombre, dirección, contacto, estado `isActive`).
- UserGym: relación N-N entre usuarios y gimnasios con información de membresía (`membershipType`, `membershipStatus`, `startDate`, `endDate`).
- Class: clases programadas en un `Gym` con `instructorId`, `capacity`, `date`, `startTime`, `endTime`, `status`.
- ClassEnrollment: matrícula de un `User` en una `Class`, con `status` (ENROLLED, ATTENDED, etc.) y una restricción única por `classId + userId`.

Enums importantes definidos en Prisma:

- RoleType: SUPER_ADMIN, ADMIN, COACH, MEMBER
- MembershipStatus: ACTIVE, PENDING, PAUSED, CANCELLED, EXPIRED
- ClassStatus: SCHEDULED, ONGOING, COMPLETED, CANCELLED
- EnrollmentStatus: ENROLLED, ATTENDED, ABSENT, CANCELLED

### Consideraciones de seguridad

- Nunca expongas `password` en respuestas API. Usa DTOs o mapea los objetos devueltos por Prisma para omitir campos sensibles.
- Valida roles y permisos (ej. solo COACH o ADMIN puede crear clases para un gym).

## Ejecutar la app

- Modo desarrollo (desde `backend-app`):

```powershell
pnpm run start:dev
```

## Notas finales

- Mantén el `.env` fuera del control de versiones.
- Ejecuta siempre comandos de Prisma desde la carpeta que contiene `prisma/schema.prisma` (aquí `backend-app`).
- Si tienes problemas adicionales con Prisma, comparte el error completo y el contenido de `.env` (sin credenciales reales) para diagnosticar.

---

Si quieres, puedo:

- Añadir ejemplos de DTOs/transformers para omitir `password` automáticamente.
- Agregar scripts npm/pnpm útiles al `package.json` para estandarizar comandos (por ejemplo: `pnpm run prisma:migrate`).

Di qué prefieres y lo hago.
