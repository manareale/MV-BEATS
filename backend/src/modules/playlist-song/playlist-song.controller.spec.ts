import { Test, TestingModule } from '@nestjs/testing';
import { PlaylistSongController } from './playlist-song.controller';

describe('PlaylistSongController', () => {
  let controller: PlaylistSongController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PlaylistSongController],
    }).compile();

    controller = module.get<PlaylistSongController>(PlaylistSongController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
