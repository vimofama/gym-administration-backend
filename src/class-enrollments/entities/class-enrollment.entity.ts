export class ClassEnrollmentEntity {
  id: string;
  classId: string;
  userGymId: string;
  status: 'ENROLLED' | 'ATTENDED' | 'ABSENT' | 'CANCELLED';
  enrollmentDate: Date;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}
