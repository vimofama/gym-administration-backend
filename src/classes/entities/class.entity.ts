export class ClassEntity {
  id: string;
  name: string;
  description?: string | null;
  gymId: string;
  instructorId: string;
  capacity: number;
  duration: number;
  difficulty: string;
  date: Date;
  startTime: string;
  endTime: string;
  status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
