import { Module } from '@nestjs/common';
import { FavoriteService } from '../favorite/favorite.service.js';
import { FavoriteController } from '../favorite.controller.js';

@Module({
  providers: [FavoriteService],
  controllers: [FavoriteController]
})
export class FavoriteModule {}
