import { Test, TestingModule } from '@nestjs/testing';
import { UserGymsController } from './user-gyms.controller';
import { UserGymsService } from './user-gyms.service';

describe('UserGymsController', () => {
  let controller: UserGymsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserGymsController],
      providers: [UserGymsService],
    }).compile();

    controller = module.get<UserGymsController>(UserGymsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
