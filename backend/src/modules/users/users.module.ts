import { Module } from '@nestjs/common';
<<<<<<< HEAD
<<<<<<< HEAD
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './users.controller.js';
import { UsersService } from './services/users.service.js';
import { AuthService } from './services/auth.service.js';
import { User } from './users.entity.js';

@Module({
    imports: [TypeOrmModule.forFeature([User])],
    providers: [UsersService, AuthService],
    controllers: [UsersController],
    exports: [UsersService],
})
=======

@Module({})
>>>>>>> b3472d85129234455030ee191cbc47869211e85b
=======

@Module({})
>>>>>>> b3472d85129234455030ee191cbc47869211e85b
export class UsersModule {}
