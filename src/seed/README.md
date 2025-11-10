# 🌱 Database Seed

Este módulo proporciona funcionalidad para poblar la base de datos con datos iniciales de prueba.

## 📁 Estructura

```
src/seed/
├── data/                    # Archivos JSON con datos de seed
│   ├── users.data.json             # Usuarios (admin, coaches, members)
│   ├── gyms.data.json              # Gimnasios
│   ├── user-gyms.data.json         # Relaciones usuario-gimnasio
│   ├── classes.data.json           # Clases programadas
│   └── class-enrollments.data.json # Inscripciones a clases
├── seed.controller.ts       # Endpoint para ejecutar seed
├── seed.service.ts          # Lógica de seed
└── seed.module.ts           # Módulo NestJS
```

## 🚀 Uso

### Opción 1: API Endpoint (Recomendado para desarrollo)

```bash
# Ejecutar seed
curl http://localhost:3000/seed

# O desde el navegador
http://localhost:3000/seed
```

### Opción 2: Swagger UI

1. Abre `http://localhost:3000/api`
2. Busca el endpoint `GET /seed`
3. Click en "Try it out"
4. Click en "Execute"

## 📊 Datos Creados

### Usuarios (7)
- **SUPER_ADMIN**: admin@crossfit.com (contraseña: Admin123!)
- **COACHES** (2): 
  - coach1@crossfit.com (CrossFit Downtown)
  - coach2@crossfit.com (CrossFit West Side)
- **MEMBERS** (3):
  - member1@crossfit.com (CrossFit Downtown)
  - member2@crossfit.com (CrossFit Downtown)
  - member3@crossfit.com (CrossFit West Side)
- **ADMIN**: admin.gym2@crossfit.com (CrossFit Elite)

### Gimnasios (3)
- CrossFit Downtown (New York, NY)
- CrossFit West Side (Los Angeles, CA)
- CrossFit Elite (Chicago, IL)

### Clases (5)
- WOD - Morning Fundamentals (Beginner)
- HIIT - High Intensity (Advanced)
- Olympic Lifting (Intermediate)
- CrossFit Basics (Beginner)
- Saturday Chipper (Intermediate)

### Inscripciones (7)
- Varios miembros inscritos en diferentes clases

## ⚙️ Personalización

Para modificar los datos de seed, edita los archivos JSON en `src/seed/data/`:

### Agregar un nuevo usuario
```json
{
  "email": "nuevo@crossfit.com",
  "password": "Password123!",
  "firstName": "Nombre",
  "lastName": "Apellido",
  "phone": "+1-555-0XXX",
  "dateOfBirth": "1990-01-01",
  "role": "MEMBER"
}
```

### Agregar un nuevo gimnasio
```json
{
  "name": "Mi Gimnasio",
  "description": "Descripción del gimnasio",
  "address": "123 Calle Principal",
  "city": "Ciudad",
  "state": "Estado",
  "country": "País",
  "zipCode": "12345",
  "phone": "+1-555-0XXX",
  "email": "info@migimnasio.com"
}
```

## ⚠️ Advertencias

- **Solo usar en desarrollo**: No ejecutar en producción
- **Datos duplicados**: El seed usa `onConflictDoNothing()` para evitar duplicados
- **Contraseñas**: Las contraseñas se hashean automáticamente con bcrypt
- **Orden de ejecución**: Los datos se insertan en el orden correcto (usuarios → gyms → user-gyms → clases → inscripciones)

## 🔄 Proceso de Seed

1. **Usuarios**: Se crean con contraseñas hasheadas
2. **Gimnasios**: Se crean los establecimientos
3. **User-Gyms**: Se vinculan usuarios a gimnasios (membresías)
4. **Clases**: Se crean clases con fechas relativas (días desde hoy)
5. **Inscripciones**: Se inscriben usuarios en clases

## 📝 Logs

El servicio de seed genera logs detallados durante la ejecución:

```
🌱 Starting database seed...
👤 Seeding users...
  - Created user: admin@crossfit.com (SUPER_ADMIN)
  - Created user: coach1@crossfit.com (COACH)
  ...
✅ Created 7 users
🏢 Seeding gyms...
  - Created gym: CrossFit Downtown
  ...
✅ Created 3 gyms
```

## 🎯 Respuesta del API

```json
{
  "success": true,
  "message": "Database seeded successfully",
  "data": {
    "users": 7,
    "gyms": 3,
    "userGyms": 6,
    "classes": 5,
    "enrollments": 7
  }
}
```
