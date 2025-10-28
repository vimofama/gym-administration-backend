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
