export class UserEntity {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  dateOfBirth?: Date | null;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'COACH' | 'MEMBER';
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class UserGymEntity {
  id: string;
  userId: string;
  gymId: string;
  membershipType?: string | null;
  membershipStatus: 'ACTIVE' | 'PENDING' | 'PAUSED' | 'CANCELLED' | 'EXPIRED';
  startDate: Date;
  endDate?: Date | null;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
