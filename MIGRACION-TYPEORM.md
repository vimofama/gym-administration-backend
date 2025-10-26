# Guía de migración: Prisma ORM → TypeORM

## 📋 Análisis del estado actual

**Entidades en Prisma:**
- User (con relaciones a UserGym, ClassEnrollment, Class como instructor)
- Gym (con relaciones a UserGym, Class)
- UserGym (tabla intermedia User-Gym con datos de membresía)
- Class (clases programadas)
- ClassEnrollment (inscripciones a clases)

**Enums:** RoleType, MembershipStatus, ClassStatus, EnrollmentStatus

## 🔄 Plan de migración completo

### Paso 1: Instalar TypeORM y dependencias

```powershell
# Remover Prisma
pnpm remove prisma @prisma/client

# Instalar TypeORM
pnpm add @nestjs/typeorm typeorm pg
pnpm add -D @types/node
```

### Paso 2: Crear estructura de carpetas para TypeORM

```
src/
├── config/
│   └── database.config.ts
├── common/
│   └── enums/
│       ├── role-type.enum.ts
│       ├── membership-status.enum.ts
│       ├── class-status.enum.ts
│       └── enrollment-status.enum.ts
├── users/
│   └── entities/
│       └── user.entity.ts
├── gyms/
│   └── entities/
│       └── gym.entity.ts
├── user-gyms/
│   └── entities/
│       └── user-gym.entity.ts
├── classes/
│   └── entities/
│       └── class.entity.ts
└── class-enrollments/
    └── entities/
        └── class-enrollment.entity.ts
```

### Paso 3: Crear los enums de TypeScript

**`src/common/enums/role-type.enum.ts`**
```typescript
export enum RoleType {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  COACH = 'COACH',
  MEMBER = 'MEMBER'
}
```

**`src/common/enums/membership-status.enum.ts`**
```typescript
export enum MembershipStatus {
  ACTIVE = 'ACTIVE',
  PENDING = 'PENDING',
  PAUSED = 'PAUSED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED'
}
```

**`src/common/enums/class-status.enum.ts`**
```typescript
export enum ClassStatus {
  SCHEDULED = 'SCHEDULED',
  ONGOING = 'ONGOING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}
```

**`src/common/enums/enrollment-status.enum.ts`**
```typescript
export enum EnrollmentStatus {
  ENROLLED = 'ENROLLED',
  ATTENDED = 'ATTENDED',
  ABSENT = 'ABSENT',
  CANCELLED = 'CANCELLED'
}
```

### Paso 4: Convertir entidades Prisma → TypeORM

#### 4.1 User Entity

**`src/users/entities/user.entity.ts`**
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, Index } from 'typeorm';
import { RoleType } from '../../common/enums/role-type.enum';
import { UserGym } from '../../user-gyms/entities/user-gym.entity';
import { ClassEnrollment } from '../../class-enrollments/entities/class-enrollment.entity';
import { Class } from '../../classes/entities/class.entity';

@Entity('users')
@Index(['email'])
@Index(['role'])
@Index(['isDeleted'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

  @Column({ name: 'first_name' })
  firstName: string;

  @Column({ name: 'last_name' })
  lastName: string;

  @Column({ nullable: true })
  phone?: string;

  @Column({ type: 'timestamp', nullable: true, name: 'date_of_birth' })
  dateOfBirth?: Date;

  @Column({
    type: 'enum',
    enum: RoleType,
    default: RoleType.MEMBER
  })
  role: RoleType;

  @Column({ default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ default: false, name: 'is_deleted' })
  isDeleted: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relaciones
  @OneToMany(() => UserGym, userGym => userGym.user)
  userGyms: UserGym[];

  @OneToMany(() => ClassEnrollment, enrollment => enrollment.user)
  classEnrollments: ClassEnrollment[];

  @OneToMany(() => Class, classEntity => classEntity.instructor)
  instructorClasses: Class[];
}
```

#### 4.2 Gym Entity

**`src/gyms/entities/gym.entity.ts`**
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, Index } from 'typeorm';
import { UserGym } from '../../user-gyms/entities/user-gym.entity';
import { Class } from '../../classes/entities/class.entity';

@Entity('gyms')
@Index(['name'])
@Index(['isDeleted'])
export class Gym {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column()
  address: string;

  @Column()
  city: string;

  @Column({ nullable: true })
  state?: string;

  @Column()
  country: string;

  @Column({ name: 'zip_code', nullable: true })
  zipCode?: string;

  @Column()
  phone: string;

  @Column()
  email: string;

  @Column({ default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ default: false, name: 'is_deleted' })
  isDeleted: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relaciones
  @OneToMany(() => UserGym, userGym => userGym.gym)
  userGyms: UserGym[];

  @OneToMany(() => Class, classEntity => classEntity.gym)
  classes: Class[];
}
```

#### 4.3 UserGym Entity

**`src/user-gyms/entities/user-gym.entity.ts`**
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Index, Unique } from 'typeorm';
import { MembershipStatus } from '../../common/enums/membership-status.enum';
import { User } from '../../users/entities/user.entity';
import { Gym } from '../../gyms/entities/gym.entity';

@Entity('user_gyms')
@Unique(['userId', 'gymId'])
@Index(['userId'])
@Index(['gymId'])
@Index(['membershipStatus'])
@Index(['isDeleted'])
export class UserGym {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'gym_id' })
  gymId: string;

  @Column({ name: 'membership_type', nullable: true })
  membershipType?: string;

  @Column({
    type: 'enum',
    enum: MembershipStatus,
    default: MembershipStatus.ACTIVE,
    name: 'membership_status'
  })
  membershipStatus: MembershipStatus;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', name: 'start_date' })
  startDate: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'end_date' })
  endDate?: Date;

  @Column({ default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ default: false, name: 'is_deleted' })
  isDeleted: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relaciones
  @ManyToOne(() => User, user => user.userGyms)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => Gym, gym => gym.userGyms)
  @JoinColumn({ name: 'gym_id' })
  gym: Gym;
}
```

#### 4.4 Class Entity

**`src/classes/entities/class.entity.ts`**
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn, Index } from 'typeorm';
import { ClassStatus } from '../../common/enums/class-status.enum';
import { Gym } from '../../gyms/entities/gym.entity';
import { User } from '../../users/entities/user.entity';
import { ClassEnrollment } from '../../class-enrollments/entities/class-enrollment.entity';

@Entity('classes')
@Index(['gymId'])
@Index(['instructorId'])
@Index(['date'])
@Index(['status'])
@Index(['isDeleted'])
export class Class {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ name: 'gym_id' })
  gymId: string;

  @Column({ name: 'instructor_id' })
  instructorId: string;

  @Column({ type: 'int' })
  capacity: number;

  @Column({ type: 'int' })
  duration: number;

  @Column()
  difficulty: string;

  @Column({ type: 'timestamp' })
  date: Date;

  @Column({ name: 'start_time' })
  startTime: string;

  @Column({ name: 'end_time' })
  endTime: string;

  @Column({
    type: 'enum',
    enum: ClassStatus,
    default: ClassStatus.SCHEDULED
  })
  status: ClassStatus;

  @Column({ default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ default: false, name: 'is_deleted' })
  isDeleted: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relaciones
  @ManyToOne(() => Gym, gym => gym.classes)
  @JoinColumn({ name: 'gym_id' })
  gym: Gym;

  @ManyToOne(() => User, user => user.instructorClasses)
  @JoinColumn({ name: 'instructor_id' })
  instructor: User;

  @OneToMany(() => ClassEnrollment, enrollment => enrollment.class)
  classEnrollments: ClassEnrollment[];
}
```

#### 4.5 ClassEnrollment Entity

**`src/class-enrollments/entities/class-enrollment.entity.ts`**
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Index, Unique } from 'typeorm';
import { EnrollmentStatus } from '../../common/enums/enrollment-status.enum';
import { Class } from '../../classes/entities/class.entity';
import { User } from '../../users/entities/user.entity';

@Entity('class_enrollments')
@Unique(['classId', 'userId'])
@Index(['classId'])
@Index(['userId'])
@Index(['status'])
@Index(['isDeleted'])
export class ClassEnrollment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'class_id' })
  classId: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({
    type: 'enum',
    enum: EnrollmentStatus,
    default: EnrollmentStatus.ENROLLED
  })
  status: EnrollmentStatus;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP', name: 'enrollment_date' })
  enrollmentDate: Date;

  @Column({ default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ default: false, name: 'is_deleted' })
  isDeleted: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relaciones
  @ManyToOne(() => Class, classEntity => classEntity.classEnrollments)
  @JoinColumn({ name: 'class_id' })
  class: Class;

  @ManyToOne(() => User, user => user.classEnrollments)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
```

### Paso 5: Configurar TypeORM en el módulo principal

**`src/app.module.ts`**
```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { User } from './users/entities/user.entity';
import { Gym } from './gyms/entities/gym.entity';
import { UserGym } from './user-gyms/entities/user-gym.entity';
import { Class } from './classes/entities/class.entity';
import { ClassEnrollment } from './class-enrollments/entities/class-enrollment.entity';
import { UsersModule } from './users/users.module';
import { GymsModule } from './gyms/gyms.module';
import { ClassesModule } from './classes/classes.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 5432,
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      entities: [User, Gym, UserGym, Class, ClassEnrollment],
      synchronize: process.env.NODE_ENV === 'development', // ⚠️ solo en desarrollo
      logging: process.env.NODE_ENV === 'development',
    }),
    UsersModule,
    GymsModule,
    ClassesModule,
    AuthModule,
  ],
})
export class AppModule {}
```

**Alternativa: usar archivo de configuración separado**

**`src/config/database.config.ts`**
```typescript
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Gym } from '../gyms/entities/gym.entity';
import { UserGym } from '../user-gyms/entities/user-gym.entity';
import { Class } from '../classes/entities/class.entity';
import { ClassEnrollment } from '../class-enrollments/entities/class-enrollment.entity';

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [User, Gym, UserGym, Class, ClassEnrollment],
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development',
  migrations: ['dist/migrations/*.js'],
  migrationsTableName: 'typeorm_migrations',
};
```

Y luego en `app.module.ts`:
```typescript
import { databaseConfig } from './config/database.config';

@Module({
  imports: [
    TypeOrmModule.forRoot(databaseConfig),
    // ...
  ],
})
```

### Paso 6: Actualizar variables de entorno

**`.env`**
```env
# Antes (Prisma):
# DATABASE_URL="postgresql://usuario:contraseña@localhost:5432/dbname?schema=public"

# Después (TypeORM):
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=tu_usuario
DB_PASSWORD=tu_contraseña
DB_NAME=crossfit_db
NODE_ENV=development
```

### Paso 7: Usar TypeORM en servicios

#### Ejemplo: UsersService

**`src/users/users.service.ts`**
```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findAll(): Promise<User[]> {
    return this.userRepository.find({
      where: { isDeleted: false },
      relations: ['userGyms', 'classEnrollments'],
    });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id, isDeleted: false },
      relations: ['userGyms', 'instructorClasses'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email, isDeleted: false },
    });
  }

  async create(createUserDto: CreateUserDto): Promise<User> {
    const user = this.userRepository.create(createUserDto);
    return this.userRepository.save(user);
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    await this.userRepository.update(id, updateUserDto);
    return this.findOne(id);
  }

  async softDelete(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.userRepository.update(id, { 
      isDeleted: true, 
      isActive: false 
    });
  }

  async hardDelete(id: string): Promise<void> {
    await this.userRepository.delete(id);
  }

  // Queries más complejas
  async findUsersByRole(role: string): Promise<User[]> {
    return this.userRepository
      .createQueryBuilder('user')
      .where('user.role = :role', { role })
      .andWhere('user.isDeleted = :isDeleted', { isDeleted: false })
      .leftJoinAndSelect('user.userGyms', 'userGyms')
      .getMany();
  }

  async countActiveUsers(): Promise<number> {
    return this.userRepository.count({
      where: { isActive: true, isDeleted: false },
    });
  }
}
```

#### Ejemplo: GymsService

**`src/gyms/gyms.service.ts`**
```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Gym } from './entities/gym.entity';
import { CreateGymDto } from './dto/create-gym.dto';
import { UpdateGymDto } from './dto/update-gym.dto';

@Injectable()
export class GymsService {
  constructor(
    @InjectRepository(Gym)
    private readonly gymRepository: Repository<Gym>,
  ) {}

  async findAll(): Promise<Gym[]> {
    return this.gymRepository.find({
      where: { isDeleted: false },
      relations: ['classes', 'userGyms'],
    });
  }

  async findOne(id: string): Promise<Gym> {
    const gym = await this.gymRepository.findOne({
      where: { id, isDeleted: false },
      relations: ['classes', 'userGyms'],
    });

    if (!gym) {
      throw new NotFoundException(`Gym with ID ${id} not found`);
    }

    return gym;
  }

  async create(createGymDto: CreateGymDto): Promise<Gym> {
    const gym = this.gymRepository.create(createGymDto);
    return this.gymRepository.save(gym);
  }

  async update(id: string, updateGymDto: UpdateGymDto): Promise<Gym> {
    await this.gymRepository.update(id, updateGymDto);
    return this.findOne(id);
  }

  async softDelete(id: string): Promise<void> {
    await this.gymRepository.update(id, { 
      isDeleted: true, 
      isActive: false 
    });
  }
}
```

### Paso 8: Registrar entidades en módulos

**`src/users/users.module.ts`**
```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService, TypeOrmModule], // Exporta si otros módulos lo necesitan
})
export class UsersModule {}
```

**`src/gyms/gyms.module.ts`**
```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Gym } from './entities/gym.entity';
import { GymsService } from './gyms.service';
import { GymsController } from './gyms.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Gym])],
  providers: [GymsService],
  controllers: [GymsController],
  exports: [GymsService, TypeOrmModule],
})
export class GymsModule {}
```

**`src/classes/classes.module.ts`**
```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Class } from './entities/class.entity';
import { ClassEnrollment } from '../class-enrollments/entities/class-enrollment.entity';
import { ClassesService } from './classes.service';
import { ClassesController } from './classes.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Class, ClassEnrollment])],
  providers: [ClassesService],
  controllers: [ClassesController],
  exports: [ClassesService, TypeOrmModule],
})
export class ClassesModule {}
```

### Paso 9: Eliminar archivos de Prisma

```powershell
# Eliminar carpeta de Prisma
Remove-Item -Recurse -Force prisma/

# Eliminar cliente generado
Remove-Item -Recurse -Force generated/

# Eliminar service de Prisma
Remove-Item src/prisma/prisma.service.ts

# Limpiar carpeta dist
Remove-Item -Recurse -Force dist/

# Actualizar imports en todos los archivos
# (buscar y reemplazar referencias a PrismaService)
```

### Paso 10: Configurar migraciones de TypeORM

#### Opción A: Usar CLI de TypeORM

**Instalar CLI:**
```powershell
pnpm add -D typeorm-extension ts-node
```

**Crear DataSource para migraciones (`src/data-source.ts`):**
```typescript
import { DataSource } from 'typeorm';
import { config } from 'dotenv';

config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
});
```

**Agregar scripts a `package.json`:**
```json
{
  "scripts": {
    "typeorm": "typeorm-ts-node-commonjs",
    "migration:generate": "pnpm typeorm migration:generate -d src/data-source.ts",
    "migration:create": "pnpm typeorm migration:create",
    "migration:run": "pnpm typeorm migration:run -d src/data-source.ts",
    "migration:revert": "pnpm typeorm migration:revert -d src/data-source.ts",
    "migration:show": "pnpm typeorm migration:show -d src/data-source.ts",
    "schema:drop": "pnpm typeorm schema:drop -d src/data-source.ts",
    "schema:sync": "pnpm typeorm schema:sync -d src/data-source.ts"
  }
}
```

**Generar migración inicial:**
```powershell
pnpm run migration:generate src/migrations/InitialSchema
```

**Ejecutar migraciones:**
```powershell
pnpm run migration:run
```

#### Opción B: Usar synchronize (solo desarrollo)

Si usas `synchronize: true` en la configuración de TypeORM, las tablas se crearán automáticamente. **⚠️ NO usar en producción.**

### Paso 11: Actualizar package.json (opcional)

Agregar scripts útiles:

```json
{
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:prod": "node dist/main",
    "typeorm": "typeorm-ts-node-commonjs",
    "migration:generate": "pnpm typeorm migration:generate -d src/data-source.ts",
    "migration:run": "pnpm typeorm migration:run -d src/data-source.ts",
    "migration:revert": "pnpm typeorm migration:revert -d src/data-source.ts"
  }
}
```

## ⚖️ Comparativa detallada: Prisma vs TypeORM

| Aspecto | Prisma | TypeORM |
|---------|--------|---------|
| **Sintaxis queries** | Más simple y legible | Más verbosa, estilo Active Record/Data Mapper |
| **Migraciones** | Automáticas desde schema | Generadas manualmente o con CLI |
| **Type safety** | Excelente (generado automáticamente) | Bueno (decoradores TypeScript) |
| **Relaciones** | Automáticas y simples | Requieren decoradores explícitos |
| **Curva de aprendizaje** | Más fácil para principiantes | Más compleja, requiere conocimiento de patrones |
| **Performance** | Muy buena (queries optimizadas) | Buena (configurable y optimizable) |
| **Integración NestJS** | Buena (módulo oficial) | Nativa y completa (primera clase) |
| **Query Builder** | Limitado | Muy potente y flexible |
| **Raw SQL** | Soportado con `$queryRaw` | Soporte completo |
| **Transacciones** | Soporte completo | Soporte completo |
| **Soft deletes** | Manual | Decorador `@DeleteDateColumn()` |
| **Validación** | Externa (class-validator) | Externa (class-validator) |
| **Testing** | Requiere mock complejo | Más fácil de mockear |
| **Comunidad** | Creciendo rápidamente | Muy grande y establecida |
| **Documentación** | Excelente | Buena pero a veces desactualizada |

## 🎯 Recomendación final

### Mantén Prisma si:
- ✅ El error actual es solo de configuración ESM/CommonJS (solucionable)
- ✅ Valoras la simplicidad y productividad
- ✅ El equipo es pequeño o nuevo en ORMs
- ✅ Prefieres un schema declarativo centralizado
- ✅ Quieres migraciones automáticas

### Cambia a TypeORM si:
- ✅ Necesitas control fino sobre queries SQL complejas
- ✅ Quieres integración más profunda con NestJS
- ✅ Tu equipo ya conoce TypeORM o Active Record
- ✅ Necesitas usar características avanzadas como herencia de tablas
- ✅ Prefieres decoradores sobre un schema centralizado

## 🔧 Solución recomendada para el error actual

**Antes de migrar completamente**, intenta estas soluciones más rápidas:

### Solución 1: Verificar y ajustar package.json

```powershell
# Ver si tiene "type": "module"
Get-Content package.json | Select-String '"type"'
```

Si encuentra `"type": "module"`, cámbialo a:
```json
{
  "type": "commonjs"
}
```

O simplemente elimina la línea `"type"` completamente.

### Solución 2: Limpiar y regenerar

```powershell
# Limpiar dist
Remove-Item -Recurse -Force dist/

# Regenerar cliente Prisma
pnpm dlx prisma generate --schema=prisma/schema.prisma

# Rebuild
pnpm run build

# Iniciar
pnpm run start:dev
```

### Solución 3: Verificar tsconfig.json

Asegúrate de que `tsconfig.json` tenga:
```json
{
  "compilerOptions": {
    "module": "commonjs",
    "moduleResolution": "node"
  }
}
```

## 📝 Checklist de migración (si decides continuar)

- [ ] Backup de la base de datos
- [ ] Documentar esquema actual
- [ ] Instalar TypeORM y dependencias
- [ ] Crear estructura de carpetas
- [ ] Crear enums TypeScript
- [ ] Convertir entidad User
- [ ] Convertir entidad Gym
- [ ] Convertir entidad UserGym
- [ ] Convertir entidad Class
- [ ] Convertir entidad ClassEnrollment
- [ ] Configurar TypeORM en app.module
- [ ] Actualizar variables de entorno
- [ ] Actualizar UsersService
- [ ] Actualizar GymsService
- [ ] Actualizar ClassesService
- [ ] Actualizar módulos (imports)
- [ ] Configurar migraciones
- [ ] Eliminar archivos de Prisma
- [ ] Testing completo
- [ ] Actualizar documentación

## 🚨 Notas importantes

1. **Backup**: Siempre haz backup de tu base de datos antes de migrar.
2. **Testing**: Prueba exhaustivamente después de la migración.
3. **Naming conventions**: TypeORM usa snake_case por defecto en columnas, asegúrate de configurar correctamente los nombres.
4. **Synchronize**: NUNCA uses `synchronize: true` en producción.
5. **Migraciones**: En producción, siempre usa migraciones explícitas.
6. **Performance**: Revisa y optimiza queries después de migrar.

## 📚 Referencias útiles

- [Documentación oficial de TypeORM](https://typeorm.io/)
- [NestJS TypeORM Integration](https://docs.nestjs.com/techniques/database)
- [TypeORM Migrations Guide](https://typeorm.io/migrations)
- [Prisma to TypeORM Migration Guide](https://typeorm.io/example-with-express)

---

**Fecha de creación:** 26 de octubre de 2025  
**Estado:** Borrador - Pendiente de decisión
