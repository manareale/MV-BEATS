import { Test, TestingModule } from '@nestjs/testing';
import { SyncOperationService } from './sync-operation.service';

describe('SyncOperationService', () => {
  let service: SyncOperationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SyncOperationService],
    }).compile();

    service = module.get<SyncOperationService>(SyncOperationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
