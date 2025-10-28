import { Test, TestingModule } from '@nestjs/testing';
import { UserGymsService } from './user-gyms.service';

describe('UserGymsService', () => {
  let service: UserGymsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UserGymsService],
    }).compile();

    service = module.get<UserGymsService>(UserGymsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
