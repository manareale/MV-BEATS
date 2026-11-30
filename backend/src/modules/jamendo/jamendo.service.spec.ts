import { Test, TestingModule } from '@nestjs/testing';
import { JamendoService } from './jamendo.service';

describe('JamendoService', () => {
  let service: JamendoService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [JamendoService],
    }).compile();

    service = module.get<JamendoService>(JamendoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
