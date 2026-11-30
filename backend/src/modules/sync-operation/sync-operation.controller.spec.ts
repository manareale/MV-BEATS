import { Test, TestingModule } from '@nestjs/testing';
import { SyncOperationController } from './sync-operation.controller';

describe('SyncOperationController', () => {
  let controller: SyncOperationController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SyncOperationController],
    }).compile();

    controller = module.get<SyncOperationController>(SyncOperationController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
