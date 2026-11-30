import { Test, TestingModule } from '@nestjs/testing';
import { JamendoController } from './jamendo.controller';

describe('JamendoController', () => {
  let controller: JamendoController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [JamendoController],
    }).compile();

    controller = module.get<JamendoController>(JamendoController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
