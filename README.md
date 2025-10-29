# CrossFit Administration App — Backend

Repositorio de la API backend para la aplicación de administración de centros deportivos.

Este proyecto usa NestJS + Drizzle ORM (PostgreSQL) y contiene la lógica para usuarios, gimnasios, clases y matrículas.

## Contenido rápido

- **Lenguaje:** TypeScript
- **Framework:** NestJS
- **ORM:** Drizzle ORM (esquema en `src/drizzle/schema.ts`)
- **Base de datos:** PostgreSQL
- **Autenticación:** bcryptjs para hash de contraseñas
- **Validación:** class-validator y class-transformer
- **Testing:** Jest con cobertura completa de unit tests
- **Gestor de paquetes:** pnpm

## Requisitos

- Node.js 18+ recomendado
- pnpm instalado globalmente (`npm install -g pnpm`)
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

3. Genera el esquema de base de datos:

```powershell
pnpm run drizzle:generate
```

4. Ejecuta las migraciones:

```powershell
pnpm run drizzle:migrate
```

**Nota:** Asegúrate de ejecutar los comandos desde la carpeta `backend-app` para que Drizzle encuentre `src/drizzle/schema.ts` y el `.env` local.

## Comandos útiles de Drizzle ORM

- **Generar migraciones** (después de editar `src/drizzle/schema.ts`):

```powershell
pnpm run drizzle:generate
```

- **Ejecutar migraciones** (aplicar cambios a la base de datos):

```powershell
pnpm run drizzle:migrate
```

- **Abrir Drizzle Studio** (explorar y editar datos visualmente):

```powershell
pnpm run drizzle:studio
```

Drizzle Studio se abrirá en `https://local.drizzle.studio` y te permitirá ver y editar datos de tu base de datos en tiempo real.

## Estructura de datos / Entidades (resumen)

Las entidades principales están modeladas en `src/drizzle/schema.ts` usando Drizzle ORM. Resumen:

### Tablas principales

- **User:** Representa usuarios del sistema (admins, coaches, members). 
  - Campos clave: `id` (UUID), `email` (único), `password` (hash bcrypt), `firstName`, `lastName`, `phone`, `dateOfBirth`, `role`, `isActive`, `isDeleted`
  - Índices en: `email`, `role`, `isDeleted`

- **Gym:** Datos del centro deportivo.
  - Campos: `id`, `name`, `description`, `address`, `city`, `state`, `country`, `zipCode`, `phone`, `email`, `isActive`, `isDeleted`
  - Índices en: `name`, `isDeleted`

- **UserGym:** Relación N-N entre usuarios y gimnasios con información de membresía.
  - Campos: `id`, `userId` (FK → User), `gymId` (FK → Gym), `membershipType`, `membershipStatus`, `startDate`, `endDate`, `isActive`, `isDeleted`
  - Índice único en: `userId + gymId`
  - Índices en: `userId`, `gymId`, `membershipStatus`, `isDeleted`

- **Class:** Clases programadas en un gimnasio.
  - Campos: `id`, `name`, `description`, `gymId` (FK → Gym), `instructorId` (FK → UserGym), `capacity`, `duration`, `difficulty`, `date`, `startTime`, `endTime`, `status`, `isActive`, `isDeleted`
  - Índices en: `gymId`, `instructorId`, `date`, `status`, `isDeleted`

- **ClassEnrollment:** Matrícula de un usuario en una clase.
  - Campos: `id`, `classId` (FK → Class), `userGymId` (FK → UserGym), `status`, `enrollmentDate`, `isActive`, `isDeleted`
  - Índice único en: `classId + userGymId`
  - Índices en: `classId`, `userGymId`, `status`, `isDeleted`

### Enums definidos (PostgreSQL)

- **RoleType:** `SUPER_ADMIN`, `ADMIN`, `COACH`, `MEMBER`
- **MembershipStatus:** `ACTIVE`, `PENDING`, `PAUSED`, `CANCELLED`, `EXPIRED`
- **ClassStatus:** `SCHEDULED`, `ONGOING`, `COMPLETED`, `CANCELLED`
- **EnrollmentStatus:** `ENROLLED`, `ATTENDED`, `ABSENT`, `CANCELLED`

### Relaciones

Drizzle ORM maneja las relaciones mediante el sistema de `relations()`:

- `users` → muchos `userGyms`
- `gyms` → muchos `userGyms` y `classes`
- `userGyms` → uno `user`, uno `gym`, muchos `classes` (como instructor), muchos `classEnrollments`
- `classes` → uno `gym`, uno `userGym` (instructor), muchos `classEnrollments`
- `classEnrollments` → uno `class`, uno `userGym`

### Soft Delete Pattern

Todas las entidades usan soft delete con los campos:
- `isActive`: boolean (indica si el registro está activo)
- `isDeleted`: boolean (indica si el registro fue "eliminado")

Los servicios implementan soft delete al actualizar estos campos en lugar de eliminar registros físicamente.

### Consideraciones de seguridad

- ✅ **Nunca expongas `password` en respuestas API.** Todos los servicios ya implementan este patrón
- ✅ **Hash de contraseñas:** Se usa bcryptjs con 10 rounds de salt
- ✅ **Validación de email único:** Al crear y actualizar usuarios
- ✅ **Validación de DTOs:** Usa class-validator en todos los endpoints
- ⚠️ **Pendiente:** Implementar validación de roles y permisos (ej. solo COACH o ADMIN puede crear clases)

## Ejecutar la app

- **Modo desarrollo** (con hot-reload):

```powershell
pnpm run start:dev
```

- **Modo producción:**

```powershell
pnpm run build
pnpm run start:prod
```

- **Modo debug:**

```powershell
pnpm run start:debug
```

## Testing

El proyecto tiene cobertura completa de tests unitarios para todos los módulos:

- **Ejecutar todos los tests:**

```powershell
pnpm test
```

- **Ejecutar tests específicos:**

```powershell
pnpm test users.service.spec.ts
pnpm test users.controller.spec.ts
```

- **Ejecutar tests en modo watch:**

```powershell
pnpm run test:watch
```

- **Generar reporte de cobertura:**

```powershell
pnpm run test:cov
```

### Cobertura de tests actual

✅ **UsersService** (24 tests): create, findAll, findOne, findByEmail, update, remove
✅ **UsersController** (18 tests): Todos los endpoints con casos de éxito y error
✅ **GymsService** (19 tests): CRUD completo con paginación
✅ **GymsController** (18 tests): Todos los endpoints validados
✅ **ClassesService** (19 tests): CRUD con validaciones de gimnasio e instructor
✅ **ClassesController** (18 tests): Endpoints completos
✅ **UserGymsService** (20 tests): Validación de usuario y gimnasio existentes
✅ **UserGymsController** (18 tests): Relaciones user-gym completas

**Total: ~154 tests unitarios** con mocks de base de datos usando Jest.

## Arquitectura del proyecto

```
src/
├── auth/              # Módulo de autenticación (pendiente implementar)
├── classes/           # Gestión de clases
│   ├── dto/          # DTOs de validación
│   ├── entities/     # Entidades TypeScript
│   ├── classes.controller.ts
│   ├── classes.service.ts
│   └── *.spec.ts     # Tests unitarios
├── common/           # Utilidades compartidas (PaginationDto)
├── drizzle/          # Configuración de Drizzle ORM
│   ├── schema.ts     # Definición del esquema completo
│   ├── drizzle.module.ts
│   └── drizzle.provider.ts
├── gyms/             # Gestión de gimnasios
├── users/            # Gestión de usuarios (con bcrypt)
├── user-gyms/        # Relaciones usuario-gimnasio (membresías)
└── main.ts           # Punto de entrada de la aplicación

drizzle/              # Migraciones generadas por Drizzle Kit
├── 0000_*.sql
├── 0001_*.sql
└── meta/
```

## Scripts disponibles (package.json)

| Comando | Descripción |
|---------|-------------|
| `pnpm run start:dev` | Inicia servidor en modo desarrollo con hot-reload |
| `pnpm run build` | Compila el proyecto TypeScript |
| `pnpm run start:prod` | Inicia servidor en modo producción |
| `pnpm test` | Ejecuta todos los tests unitarios |
| `pnpm run test:cov` | Genera reporte de cobertura de tests |
| `pnpm run drizzle:generate` | Genera migraciones desde schema.ts |
| `pnpm run drizzle:migrate` | Aplica migraciones a la base de datos |
| `pnpm run drizzle:studio` | Abre Drizzle Studio (UI para BD) |
| `pnpm run lint` | Ejecuta ESLint y corrige errores |
| `pnpm run format` | Formatea código con Prettier |

## Configuración de Drizzle ORM

El archivo `drizzle.config.ts` en la raíz del proyecto configura:

- **Dialecto:** PostgreSQL
- **Schema:** `./src/drizzle/schema.ts`
- **Migraciones:** `./drizzle`
- **Conexión:** Variable de entorno `DATABASE_URL`

## Variables de entorno requeridas

Crea un archivo `.env` en la raíz del proyecto:

```env
# Base de datos PostgreSQL
DATABASE_URL="postgresql://usuario:contraseña@localhost:5432/crossfit_db?schema=public"

# Puerto del servidor (opcional, default: 3000)
PORT=3000
```

## Notas finales y mejores prácticas

### Migración de Prisma a Drizzle ORM

Este proyecto fue migrado de Prisma a Drizzle ORM para:
- ✅ Mayor flexibilidad y control sobre las queries SQL
- ✅ Mejor rendimiento en consultas complejas
- ✅ Type-safety completo con TypeScript
- ✅ Migraciones más predecibles y transparentes
- ✅ Drizzle Studio para gestión visual de datos

### Seguridad

- ✅ Las contraseñas se hashean con bcryptjs (10 rounds) antes de guardarse
- ✅ Validación de email único en creación y actualización de usuarios
- ✅ Soft delete implementado en todas las entidades
- ✅ DTOs con class-validator para validación de entrada
- ⚠️ **Pendiente:** Implementar JWT para autenticación
- ⚠️ **Pendiente:** Implementar guards para autorización por roles

### Testing

- Todos los servicios usan **mocks de Drizzle ORM**, no conexión real a BD
- Los tests son **rápidos y aislados** (unit tests)
- Para tests de integración, considera usar una BD de prueba o contenedores Docker

### Desarrollo

1. **Nunca modifiques archivos en `drizzle/`** - son generados automáticamente
2. **Siempre edita `src/drizzle/schema.ts`** para cambios de esquema
3. **Ejecuta `pnpm run drizzle:generate`** después de cambios en schema
4. **Revisa las migraciones** generadas antes de aplicarlas
5. **Mantén el `.env` fuera del control de versiones** (ya está en `.gitignore`)

### Troubleshooting

**Error: "Cannot find module '@/drizzle/schema'"**
- Verifica que `tsconfig.json` tenga el path alias configurado: `"@/*": ["src/*"]`
- Ejecuta `pnpm run build` para asegurar que TypeScript compile correctamente

**Error: "Missing required environment variable: DATABASE_URL"**
- Verifica que el `.env` esté en `backend-app/` y tenga `DATABASE_URL` definido
- Reinicia el servidor después de agregar variables de entorno

**Tests fallando con "Cannot find module"**
- Verifica que `jest.config` en `package.json` tenga `moduleNameMapper` configurado
- Ejecuta `pnpm install` para asegurar todas las dependencias

## Próximos pasos sugeridos

1. 🔐 **Implementar módulo de autenticación completo:**
   - JWT tokens
   - Login/logout endpoints
   - Guards para proteger rutas
   - Decoradores personalizados para roles

2. 📝 **Documentación API con Swagger:**
   - Ya está instalado `@nestjs/swagger`
   - Agregar decoradores `@Api*()` en controllers
   - Configurar Swagger en `main.ts`

3. 🔍 **Implementar filtros y búsqueda:**
   - Búsqueda de clases por fecha, gimnasio, instructor
   - Filtros avanzados en paginación
   - Ordenamiento personalizado

4. 📧 **Notificaciones:**
   - Email al registrarse un usuario
   - Recordatorios de clases
   - Notificaciones de cambios en membresía

5. 🏋️ **Lógica de negocio adicional:**
   - Validar que usuario tenga membresía activa antes de inscribirse a clase
   - Verificar capacidad de clase antes de inscripción
   - Control de asistencia y estadísticas

---

## Recursos útiles

- [NestJS Documentation](https://docs.nestjs.com/)
- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [Drizzle Kit Documentation](https://orm.drizzle.team/kit-docs/overview)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

¿Preguntas o necesitas ayuda? Revisa los tests unitarios en `*.spec.ts` para ver ejemplos de uso de cada servicio.
