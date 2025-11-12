# CrossFit Administration App — Backend

Repositorio de la API backend para la aplicación de administración de centros deportivos.

Este proyecto usa NestJS + Drizzle ORM (PostgreSQL) y contiene la lógica para usuarios, gimnasios, clases y matrículas.

## 🎉 Novedades recientes

- ✅ **Health Check con Terminus** - Endpoint `/health` para monitoreo de disponibilidad del backend y base de datos
- ✅ **Refactorización de programación de clases** - Migrado a `startDateTime`/`endDateTime` con timestamptz nativo de PostgreSQL
- ✅ **Manejo automático de zonas horarias** - Sin ambigüedad, conversiones automáticas por PostgreSQL
- ✅ **Documentación OpenAPI/Swagger mejorada** con decorador `@ApiBearerAuth()` en endpoints protegidos
- ✅ **Tests 100% pasando** - 312 tests totales (228 unitarios + 84 e2e)
- ✅ **Tests e2e completos** para todos los módulos con ejecución secuencial confiable
- ✅ **Validaciones de inscripción a clases** con límite de 2 horas antes del inicio
- ✅ **Validaciones de propiedad de gimnasio (Gym Ownership)** en todos los módulos
- ✅ **Modelo multi-tenant** con control de acceso por gimnasio
- ✅ **Módulo de autenticación completo** con JWT y bcrypt
- ✅ **Módulo de inscripciones a clases** (ClassEnrollments) con validaciones de negocio
- ✅ **Guards y decoradores** para protección de rutas
- ✅ **Migración completa de Prisma a Drizzle ORM**
- 📚 **Guías de implementación** disponibles:
  - `GYM-OWNERSHIP-STRATEGY.md` - Estrategia de control de acceso por gimnasio
  - `REFRESH-TOKEN-IMPLEMENTATION.md` - Guía completa de refresh tokens con rotación

## 🌍 Manejo de Zonas Horarias

La aplicación utiliza **timestamp with time zone** nativo de PostgreSQL para la programación de clases:

- **Backend:** PostgreSQL almacena todas las fechas en UTC internamente
- **API:** Acepta y retorna fechas en formato ISO 8601 con zona horaria (ej: `2025-11-15T10:00:00-05:00`)
- **Validación:** Las fechas se validan automáticamente antes de insertarlas en la base de datos
- **Beneficios:**
  - ✅ Sin ambigüedad de zona horaria
  - ✅ Conversiones automáticas por PostgreSQL
  - ✅ Manejo correcto de horario de verano (DST)
  - ✅ Queries SQL simplificados con operadores nativos de fecha

**Ejemplo de uso en el frontend:**
```typescript
// Crear una clase en Colombia (UTC-5)
const classData = {
  name: "Morning WOD",
  startDateTime: "2025-11-15T09:00:00-05:00", // 9 AM Colombia
  endDateTime: "2025-11-15T10:00:00-05:00",   // 10 AM Colombia
  // ... otros campos
};

// El navegador convierte automáticamente a la zona local
const classDateTime = new Date(response.startDateTime);
console.log(classDateTime.toLocaleString()); // "11/15/2025, 9:00:00 AM"
```

## Contenido rápido

- **Lenguaje:** TypeScript
- **Framework:** NestJS v11.0.1
- **ORM:** Drizzle ORM (esquema en `src/drizzle/schema.ts`)
- **Base de datos:** PostgreSQL con enums nativos
- **Autenticación:** JWT + bcryptjs (10 rounds)
- **Health Checks:** @nestjs/terminus para monitoreo de disponibilidad
- **Validación:** class-validator y class-transformer
- **Testing:** Jest con 312 tests (228 unitarios + 84 e2e, 100% pasando)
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

## Funcionalidades principales

### 🏥 Health Check (Health)
- Endpoint `/health` para monitoreo de disponibilidad del servidor
- **Verificación de base de datos** con Drizzle ORM
- **Verificación de memoria heap** (límite: 150MB)
- **Integración con @nestjs/terminus** para health checks estandarizados
- **Respuestas estructuradas:** Estado de cada componente (database, memory)
- **Documentación OpenAPI completa** con ejemplos de respuestas exitosas (200) y de error (503)
- **Uso recomendado:** Validación de disponibilidad antes de permitir operaciones en el frontend

**Respuesta exitosa (200):**
```json
{
  "status": "ok",
  "info": {
    "drizzle_database": { "status": "up", "message": "Database is healthy" },
    "memory_heap": { "status": "up" }
  },
  "error": {},
  "details": { ... }
}
```

**Respuesta de error (503):**
```json
{
  "status": "error",
  "info": {
    "memory_heap": { "status": "up" }
  },
  "error": {
    "drizzle_database": { "status": "down", "message": "Database check failed" }
  },
  "details": { ... }
}
```

### 🔐 Autenticación (Auth)
- Login con email y password
- Validación de credenciales con bcrypt
- Generación de tokens JWT
- Refresh de tokens para usuarios autenticados
- Guards para proteger rutas por autenticación y roles

### 👥 Gestión de Usuarios (Users)
- CRUD completo con validación de DTOs
- **Validaciones de propiedad de gimnasio (Gym Ownership)**
  - SUPER_ADMIN: Acceso total sin restricciones
  - ADMIN/COACH: Solo pueden gestionar usuarios de su gimnasio
  - Validación de membresía activa en todas las operaciones
- Hash automático de contraseñas con bcrypt (10 rounds)
- Validación de email único
- Restricciones de roles (solo SUPER_ADMIN puede crear otros ADMIN o SUPER_ADMIN)
- Búsqueda por email
- Paginación en listados
- Soft delete (isActive, isDeleted)
- 49 tests unitarios (34 service + 15 controller)

### 🏢 Gestión de Gimnasios (Gyms)
- CRUD completo para centros deportivos
- Información de contacto y ubicación
- Paginación y filtrado
- Soft delete
- 37 tests unitarios

### 🤝 Membresías Usuario-Gimnasio (UserGyms)
- Relación N-N entre usuarios y gimnasios
- Estados de membresía (ACTIVE, PENDING, PAUSED, CANCELLED, EXPIRED)
- Tipos de membresía configurables
- Fechas de inicio y fin
- Validación de existencia de usuario y gimnasio
- 38 tests unitarios

### 📅 Gestión de Clases (Classes)
- CRUD de clases programadas
- **Programación con zona horaria:** Usa `startDateTime` y `endDateTime` con timestamp with time zone de PostgreSQL
- Asignación de instructor (userGym)
- Control de capacidad y duración
- Estados de clase (SCHEDULED, ONGOING, COMPLETED, CANCELLED)
- Dificultad y descripción
- 26 tests unitarios + 48 tests e2e

### 📝 Inscripciones a Clases (ClassEnrollments)
- Matrícula de usuarios en clases
- **Validación de inscripción temprana:** Los usuarios solo pueden inscribirse hasta 2 horas antes del inicio de la clase
- **Validación de duplicados:** No se permiten inscripciones duplicadas en la misma clase
- **Bypass SUPER_ADMIN:** El rol SUPER_ADMIN puede inscribir a cualquier usuario sin restricciones
- Estados de inscripción (ENROLLED, ATTENDED, ABSENT, CANCELLED)
- Validación de clase y userGym existentes
- Control de pertenencia al mismo gimnasio
- Fecha de inscripción automática
- 21 tests unitarios + 36 tests e2e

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
  - Campos: `id`, `name`, `description`, `gymId` (FK → Gym), `instructorId` (FK → UserGym), `capacity`, `duration`, `difficulty`, `startDateTime`, `endDateTime`, `status`, `isActive`, `isDeleted`
  - Índices en: `gymId`, `instructorId`, `startDateTime`, `status`, `isDeleted`
  - Nota: `startDateTime` y `endDateTime` usan timestamp with time zone para manejo automático de zonas horarias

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

## Autenticación y Autorización

El proyecto implementa autenticación con JWT usando @nestjs/jwt y @nestjs/passport:

### Endpoints disponibles

- **POST /auth** - Login con email y password
  - Valida credenciales con bcrypt.compare
  - Retorna usuario (sin password) y token JWT

- **GET /auth/profile** - Obtener perfil del usuario autenticado
  - Requiere token JWT válido
  - Usa el guard @Auth()

- **GET /auth/check-status** - Refrescar token
  - Requiere token JWT válido
  - Retorna nuevo token y datos actualizados del usuario

- **GET /auth/private** - Ruta de prueba protegida
  - Requiere token JWT válido y roles específicos

### Seguridad implementada

- ✅ **Hash de contraseñas:** bcryptjs con 10 rounds
- ✅ **Comparación segura:** bcrypt.compare para validar login
- ✅ **JWT tokens:** Generados con @nestjs/jwt
- ✅ **Nunca exponer password:** El campo password se excluye en todas las respuestas (sanitización automática)
- ✅ **Guards:** Protección de rutas con AuthGuard de Passport
- ✅ **Documentación OpenAPI:** Decorador `@ApiBearerAuth()` en todos los endpoints protegidos
- ✅ **Swagger UI con candados 🔒:** Indica visualmente endpoints que requieren autenticación
- ✅ **Tests completos:** 16 tests unitarios para auth (service + controller) + 8 tests e2e

### Cómo usar la autenticación

1. **Crear un usuario:**
```bash
POST http://localhost:3000/users
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "Password123!",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+34123456789",
  "dateOfBirth": "1990-01-15",
  "role": "MEMBER"
}
```

2. **Login:**
```bash
POST http://localhost:3000/auth
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "Password123!"
}

# Respuesta:
{
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "MEMBER",
    ...
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

3. **Acceder a rutas protegidas:**
```bash
GET http://localhost:3000/auth/profile
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Cómo usar el Health Check

El endpoint `/health` es ideal para implementar validación de disponibilidad en tu frontend:

```typescript
// Ejemplo en React/Next.js
const checkBackendHealth = async (): Promise<boolean> => {
  try {
    const response = await fetch('http://localhost:3000/health');
    const data = await response.json();
    
    // Verificar que el status sea 'ok'
    if (response.ok && data.status === 'ok') {
      console.log('✅ Backend disponible:', data);
      return true;
    }
    
    // Backend respondió pero tiene problemas (DB caída, etc.)
    console.warn('⚠️ Backend con problemas:', data.error);
    return false;
  } catch (error) {
    // Backend no responde
    console.error('❌ Backend no disponible:', error);
    return false;
  }
};

// Usar en tu aplicación
const App = () => {
  const [backendAvailable, setBackendAvailable] = useState(false);
  
  useEffect(() => {
    // Verificar al montar el componente
    checkBackendHealth().then(setBackendAvailable);
    
    // Verificar periódicamente cada 30 segundos
    const interval = setInterval(async () => {
      const isAvailable = await checkBackendHealth();
      setBackendAvailable(isAvailable);
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);
  
  if (!backendAvailable) {
    return (
      <div className="error-screen">
        <h1>🔌 Backend no disponible</h1>
        <p>El servidor no está respondiendo. Por favor, intenta más tarde.</p>
      </div>
    );
  }
  
  return <YourApp />;
};
```

**Recomendaciones:**
- ✅ Llama a `/health` al iniciar la aplicación para verificar disponibilidad
- ✅ Implementa verificación periódica (cada 30-60 segundos) en segundo plano
- ✅ Bloquea la UI o muestra un mensaje cuando `status !== 'ok'`
- ✅ No requiere autenticación (endpoint público)
- ⚠️ No hagas polling demasiado frecuente (respeta el servidor)

### Consideraciones de seguridad

- ✅ **Nunca expongas `password` en respuestas API.** Todos los servicios ya implementan este patrón
- ✅ **Hash de contraseñas:** Se usa bcryptjs con 10 rounds de salt
- ✅ **Validación de email único:** Al crear y actualizar usuarios
- ✅ **Validación de DTOs:** Usa class-validator en todos los endpoints
- ✅ **Autenticación JWT:** Implementada con @nestjs/jwt en el módulo Auth
- ✅ **Login seguro:** Comparación de contraseñas con bcrypt.compare (no doble hash)
- ⚠️ **Pendiente:** Implementar validación de roles y permisos (ej. solo COACH o ADMIN puede crear clases)
- ⚠️ **Pendiente:** Agregar rate limiting para endpoints de autenticación
- ⚠️ **Pendiente:** Implementar refresh tokens con rotación

## Ejecutar la app

### Desarrollo Local

- **Modo desarrollo** (con hot-reload):

```powershell
pnpm run start:dev
```

- **Modo debug:**

```powershell
pnpm run start:debug
```

La API estará disponible en `http://localhost:3000` (o el puerto configurado en `.env`)

### Producción

- **Compilar y ejecutar:**

```powershell
pnpm run build
pnpm run start:prod
```

### Docker

El proyecto incluye configuración Docker para desarrollo:

- **Iniciar base de datos PostgreSQL:**

```powershell
docker compose up -d
```

Esto iniciará:
- PostgreSQL 17 en puerto 5432
- Volumen persistente en `./postgres-data`

**Nota:** El servicio de la aplicación está comentado en `compose.yaml` para desarrollo local. Puedes habilitarlo si prefieres ejecutar la app en contenedor.

Para más detalles sobre Docker, consulta `README.Docker.md`.

## Testing

El proyecto tiene cobertura completa de tests unitarios y e2e para todos los módulos:

- **Ejecutar todos los tests:**

```powershell
pnpm test
```

- **Ejecutar tests específicos:**

```powershell
pnpm test users.service.spec.ts
pnpm test users.controller.spec.ts
pnpm test -- gyms.service.spec
```

- **Ejecutar tests e2e:**

```powershell
pnpm test:e2e
```

**Nota:** Los tests e2e se ejecutan secuencialmente (`--runInBand`) para evitar conflictos de paralelización en la base de datos compartida. Esto asegura que cada suite de tests tenga un estado de base de datos consistente.

- **Ejecutar tests e2e específicos:**

```powershell
pnpm test:e2e class-enrollments.e2e-spec.ts
pnpm test:e2e users.e2e-spec.ts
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

#### Tests Unitarios (84 tests)

✅ **UsersService** (34 tests): create, findAll, findOne, findByEmail, update, remove con validaciones de gym ownership y sanitización de passwords

✅ **UsersController** (15 tests): Todos los endpoints con casos de éxito y error

✅ **GymsService** (19 tests): CRUD completo con paginación, sin problemas de sanitización

✅ **GymsController** (18 tests): Todos los endpoints validados

✅ **ClassesService** (19 tests): CRUD con validaciones de gimnasio e instructor

✅ **ClassesController** (18 tests): Endpoints completos

✅ **UserGymsService** (30 tests): Validación de usuario y gimnasio existentes, mensajes de error actualizados

✅ **UserGymsController** (18 tests): Relaciones user-gym completas

✅ **ClassEnrollmentsService** (21 tests): Validación de clases, userGym, estados de matrícula, validación de 2 horas, duplicados

✅ **ClassEnrollmentsController** (22 tests): Gestión completa de inscripciones a clases

✅ **AuthService** (6 tests): Login, validación de credenciales, refresh token

✅ **AuthController** (10 tests): Endpoints de autenticación con guards JWT

#### Tests E2E (111 tests)

✅ **Auth & Gyms Flow** (8 tests):
  - Login exitoso con SUPER_ADMIN
  - Validación de credenciales inválidas
  - Obtención de listado de gimnasios con autenticación
  - Acceso denegado sin token
  - Acceso denegado con token inválido
  - Obtención de gimnasio específico por ID
  - Refresh de tokens
  - Flujo completo: Login → Get Gyms → Refresh Token

✅ **Users CRUD Flow** (40 tests): CRUD completo de usuarios con validaciones
✅ **UserGyms CRUD Flow** (27 tests): Gestión de membresías usuario-gimnasio
✅ **Classes CRUD Flow** (36 tests): Gestión completa de clases programadas con validaciones de gimnasio e instructor
✅ **ClassEnrollments CRUD Flow** (36 tests):
  - Autorización por roles (SUPER_ADMIN, ADMIN, COACH, MEMBER)
  - Validación de inscripción hasta 2 horas antes de la clase
  - Validación de duplicados (no se permite inscribir dos veces a la misma clase)
  - Validación de pertenencia al mismo gimnasio (class y userGym)
  - Estados de inscripción (ENROLLED, ATTENDED, ABSENT, CANCELLED)
  - Paginación y filtrado
  - Soft delete y ciclo de vida completo

**Total: 195 tests (84 unitarios + 111 e2e)** - 100% pasando ✅

### Patrón de Tests Implementado

- **Mocks de Drizzle ORM** en tests unitarios (sin conexión real a BD)
- **Base de datos real** en tests e2e con datos de seed
- **Ejecución secuencial** de tests e2e con flag `--runInBand` para evitar conflictos de paralelización
- **Sanitización de passwords** correctamente reflejada en tests
- **Mensajes de error estandarizados** en todos los módulos
- **Tests rápidos y aislados** para desarrollo ágil
- **Seed database** consistente para todos los tests e2e (`GET /seed`)

### Consideraciones sobre Tests E2E

Los tests end-to-end utilizan una base de datos real y comparten el mismo entorno. Para garantizar la confiabilidad:

- ✅ **Ejecución secuencial:** El comando `pnpm test:e2e` ejecuta los tests con el flag `--runInBand`, asegurando que se ejecuten uno tras otro en lugar de en paralelo.
- ✅ **Estado consistente:** Cada suite de tests llama al endpoint `/seed` en su `beforeAll()` para resetear la base de datos a un estado conocido.
- ✅ **Sin conflictos de IDs:** Al ejecutarse secuencialmente, no hay conflictos entre diferentes suites que crean/modifican los mismos datos.
- ✅ **Tests confiables:** 100% de tests pasando de forma consistente.

**¿Por qué `--runInBand`?**
Cuando los tests e2e se ejecutan en paralelo (comportamiento por defecto de Jest), múltiples suites pueden intentar hacer seed de la base de datos simultáneamente, causando condiciones de carrera y fallos intermitentes. La ejecución secuencial elimina estos problemas al costo de un tiempo de ejecución ligeramente mayor (~8-10 segundos total).

Si necesitas ejecutar un archivo de tests específico en paralelo (por ejemplo, durante desarrollo), puedes hacerlo directamente:
```powershell
pnpm test:e2e -- class-enrollments.e2e-spec.ts
```

## Arquitectura del proyecto

```
src/
├── auth/              # Módulo de autenticación con JWT y bcrypt
│   ├── dto/          # DTOs (LoginDto, etc.)
│   ├── entities/     # Entidades TypeScript
│   ├── auth.controller.ts  # Endpoints: login, profile, check-status
│   ├── auth.service.ts     # Lógica: login, validación, JWT tokens
│   └── *.spec.ts     # Tests unitarios (16 tests)
├── health/            # Health checks con Terminus
│   ├── health.controller.ts      # Endpoint /health con documentación OpenAPI
│   ├── health.module.ts          # Módulo con TerminusModule
│   └── drizzle-health.indicator.ts  # Health indicator personalizado para Drizzle
├── classes/           # Gestión de clases
│   ├── dto/          # DTOs de validación
│   ├── entities/     # Entidades TypeScript
│   ├── classes.controller.ts
│   ├── classes.service.ts
│   └── *.spec.ts     # Tests unitarios (37 tests)
├── class-enrollments/ # Gestión de inscripciones a clases
│   ├── dto/          # DTOs de validación
│   ├── entities/     # Entidades TypeScript
│   ├── class-enrollments.controller.ts
│   ├── class-enrollments.service.ts
│   └── *.spec.ts     # Tests unitarios (33 tests)
├── common/           # Utilidades compartidas (PaginationDto)
│   └── utils/        # Funciones de utilidad
│       └── check-gym-ownership.util.ts  # Validación de membresía activa
├── drizzle/          # Configuración de Drizzle ORM
│   ├── schema.ts     # Definición del esquema completo
│   ├── drizzle.module.ts
│   └── drizzle.provider.ts
├── gyms/             # Gestión de gimnasios (37 tests)
├── users/            # Gestión de usuarios con bcrypt y gym ownership (49 tests)
├── user-gyms/        # Relaciones usuario-gimnasio (38 tests)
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
| `pnpm run test:watch` | Ejecuta tests en modo watch |
| `pnpm run test:cov` | Genera reporte de cobertura de tests |
| `pnpm test:e2e` | Ejecuta tests e2e secuencialmente (--runInBand) |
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

## Generar un secret en powershell
```bash
[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
```

## Variables de entorno requeridas

Crea un archivo `.env` en la raíz del proyecto:

```env
# Base de datos PostgreSQL
DATABASE_URL="postgresql://usuario:contraseña@localhost:5432/crossfit_db?schema=public"

# JWT Secret (usa el comando de PowerShell indicado arriba para generar uno seguro)
JWT_SECRET="tu_secret_key_super_seguro_generado_con_comando_powershell"

# Puerto del servidor (opcional, default: 3000)
PORT=3000
```

**Importante:** El `JWT_SECRET` debe ser una cadena aleatoria y segura. Usa el comando de PowerShell mostrado anteriormente para generar uno:

```powershell
[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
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
- ✅ **Autenticación JWT implementada** en el módulo Auth
- ✅ **Login con validación de credenciales** (bcrypt.compare)
- ✅ **Tokens JWT** con expiresIn configurado
- ✅ **Validaciones de propiedad de gimnasio (Gym Ownership)** en todos los módulos
  - Utilidad `getUserGym()` para validar membresía activa
  - SUPER_ADMIN tiene acceso total sin restricciones
  - ADMIN/COACH restringidos a operaciones en su gimnasio
  - Validación automática en servicios (create, findAll, findOne, update, remove)
- ✅ **Control de roles jerárquico** (MEMBER:0, COACH:1, ADMIN:2, SUPER_ADMIN:3)
- ⚠️ **Pendiente:** Implementar guards completos para autorización por roles
- ⚠️ **Pendiente:** Implementar refresh tokens persistentes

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

1. 🏥 **Mejorar Health Checks:**
   - ✅ Health check básico implementado con Terminus
   - Agregar health checks adicionales (Redis, servicios externos, etc.)
   - Implementar métricas de rendimiento (response time, throughput)
   - Configurar alertas automáticas cuando health check falle
   - Integrar con herramientas de monitoreo (Prometheus, Grafana, DataDog)

2. 🔐 **Implementar guards de ownership en controllers:**
   - ✅ Revisar `GYM-OWNERSHIP-STRATEGY.md` para estrategia completa
   - Crear guards reutilizables para validación en controllers
   - Aplicar decoradores de ownership en endpoints
   - Reducir código duplicado en validaciones

3. 🔄 **Implementar refresh tokens:**
   - ✅ Revisar `REFRESH-TOKEN-IMPLEMENTATION.md` para guía completa
   - Agregar tabla de refresh tokens a la BD
   - Implementar rotación automática de tokens
   - Agregar endpoints de revocación (`/auth/refresh`, `/auth/revoke`, `/auth/sessions`)
   - Mejorar seguridad con tokens de larga duración

4. 🔍 **Implementar filtros y búsqueda:**
   - Búsqueda de clases por fecha, gimnasio, instructor
   - Filtros avanzados en paginación
   - Ordenamiento personalizado
   - Búsqueda full-text en nombres y descripciones

5. 📧 **Notificaciones:**
   - Email al registrarse un usuario
   - Recordatorios de clases
   - Notificaciones de cambios en membresía
   - Integración con servicios de email (SendGrid, AWS SES)

6. 🏋️ **Lógica de negocio adicional:**
   - Validar que usuario tenga membresía activa antes de inscribirse a clase
   - Verificar capacidad de clase antes de inscripción
   - Control de asistencia y estadísticas
   - Dashboard de métricas por gimnasio

7. 📊 **Mejoras en la documentación:**
   - ✅ Tests e2e documentados
   - ✅ Guías de implementación creadas
   - ✅ Health checks documentados
   - Agregar diagramas de flujo
   - Documentar patrones de diseño utilizados
   - ✅ Tests e2e documentados
   - ✅ Guías de implementación creadas
   - Agregar diagramas de flujo
   - Documentar patrones de diseño utilizados

---

### Troubleshooting

- **Error: "Nest can't resolve dependencies..."**
  - Asegúrate de que todos los módulos estén correctamente importados
  - Verifica que AuthModule esté importado en módulos que usen el decorador @Auth()
  
- **Error: "relation does not exist"**
  - Ejecuta las migraciones: `pnpm run drizzle:migrate`
  - Verifica que DATABASE_URL sea correcta
  
- **Tests fallan con "Cannot find module"**
  - Ejecuta `pnpm install` para instalar todas las dependencias
  - Verifica que los paths en tsconfig.json estén correctos
  
- **Tests e2e fallan intermitentemente cuando se ejecutan todos juntos**
  - Esto indica un problema de paralelización
  - Verifica que el script test:e2e en package.json tenga el flag `--runInBand`
  - Debería ser: `"test:e2e": "jest --config ./test/jest-e2e.json --runInBand"`
  - El flag `--runInBand` ejecuta los tests secuencialmente para evitar conflictos de base de datos
  
- **Tests e2e pasan individualmente pero fallan en conjunto**
  - Este es un síntoma clásico de tests ejecutándose en paralelo
  - Múltiples suites intentan hacer seed de la BD simultáneamente
  - Solución: Agregar `--runInBand` al comando test:e2e
  
- **Login siempre falla**
  - Verifica que la contraseña esté hasheada en la BD
  - Revisa que el JWT_SECRET esté configurado en .env
  - Comprueba que bcrypt.compare esté funcionando correctamente

- **Drizzle Studio no abre**
  - Verifica que DATABASE_URL sea accesible
  - Prueba con `pnpm run drizzle:studio` desde la carpeta backend-app
  - Revisa el firewall si usas una BD remota

## Recursos útiles

- [NestJS Documentation](https://docs.nestjs.com/)
- [Drizzle ORM Documentation](https://orm.drizzle.team/)
- [Drizzle Kit Documentation](https://orm.drizzle.team/kit-docs/overview)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [OpenAPI/Swagger Documentation](https://swagger.io/specification/)
- [JWT Best Practices](https://datatracker.ietf.org/doc/html/rfc8725)

### Guías de implementación incluidas

- 📘 **GYM-OWNERSHIP-STRATEGY.md** - Estrategia completa para control de acceso multi-tenant por gimnasio
  - Creación de guards reutilizables
  - Decoradores compuestos para ownership
  - Ejemplos de uso en controllers
  - Arquitectura de validación por niveles

- 📗 **REFRESH-TOKEN-IMPLEMENTATION.md** - Guía paso a paso para implementar refresh tokens
  - Creación de tabla de refresh tokens
  - Rotación automática de tokens
  - Revocación de sesiones
  - Auditoría de dispositivos activos
  - Consideraciones de seguridad

- 📙 **README.Docker.md** - Configuración y uso de Docker
  - Build y ejecución con Docker Compose
  - Despliegue en la nube
  - Referencias de mejores prácticas

- 📕 **MIGRACION-TYPEORM.md** - Documentación del proceso de migración desde TypeORM
- 📕 **PRISMA.md** - Notas sobre la migración desde Prisma

---

¿Preguntas o necesitas ayuda? Revisa los tests unitarios en `*.spec.ts` para ver ejemplos de uso de cada servicio.
