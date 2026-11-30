<<<<<<< HEAD
import { Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { UsersService } from './services/users.service.js';
import { AuthService } from './services/auth.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
=======
import { Controller } from '@nestjs/common';
>>>>>>> b3472d85129234455030ee191cbc47869211e85b

@Controller('users')
export class UsersController {

<<<<<<< HEAD
    constructor(
        private usersService: UsersService,
        private authService: AuthService,
    ) {}

    @Get('/:id')
    getUserById(@Param('id') id: number) {
        return this.usersService.findById(id);
    }

    @Get()
    getAllUsers() {
        return this.usersService.findAllUsers();
    }

    @Post()
    create(body: CreateUserDto) {
        return this.usersService.create(body);
    }

    @Patch()
    update(id: number, body: UpdateUserDto) {
        return this.usersService.update(id, body);
    }

    @Delete('/:id')
    remove(id: number) {
        return this.usersService.remove(id);
    }

    @Delete()
    removeAllUsers() {
        return this.usersService.removeAllUsers();
=======
    cosntructor() {
        
>>>>>>> b3472d85129234455030ee191cbc47869211e85b
    }
}
