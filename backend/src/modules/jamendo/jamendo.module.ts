import { Module } from '@nestjs/common';
import { JamendoService } from './jamendo.service.js';
import { JamendoController } from './jamendo.controller.js';

@Module({
    imports: [JamendoService],
    providers: [JamendoService],
    controllers: [JamendoController],
    exports: [JamendoService],
})
export class JamendoModule {}
