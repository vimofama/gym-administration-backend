export class ClassEntity {
  id: string;
  name: string;
  description?: string | null;
  gymId: string;
  instructorId: string;
  capacity: number;
  duration: number;
  difficulty: string;
  startDateTime: Date;
  endDateTime: Date;
  status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
