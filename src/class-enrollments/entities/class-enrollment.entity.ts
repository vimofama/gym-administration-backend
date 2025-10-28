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
