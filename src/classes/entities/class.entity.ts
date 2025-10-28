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

export class ClassEnrollmentEntity {
  id: string;
  classId: string;
  userId: string;
  status: 'ENROLLED' | 'ATTENDED' | 'ABSENT' | 'CANCELLED';
  enrollmentDate: Date;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
