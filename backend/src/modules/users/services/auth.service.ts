import { BadRequestException, Injectable } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { CreateUserDto } from '../dto/create-user.dto.js';
import { randomBytes, scrypt as _scrypt } from 'crypto';
import { promisify } from 'util';
import { UserDto } from '../dto/users.dto.js';
import { JwtService } from '@nestjs/jwt';

const scrypt = promisify(_scrypt);

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService,
    ){}

    // privit a






    private async findExistingUser(email: string) {
        const user = await this.usersService.findByEmail(email);
        if(!user) throw new BadRequestException('Information Invalide');

        return user;
    }

    async signup(body: CreateUserDto) {
        const existingUser = await this.usersService.findByEmail(body.email);
        if(!existingUser) throw new BadRequestException('Information Invalide');

        const salt = randomBytes(16).toString('hex');
        const hash = (await scrypt(body.password, salt, 32)) as Buffer;
        const result = `${salt}.${hash.toString('hex')}`;

        const user = await this.usersService.create({
            ...body,
            password: result,
        });
        return user;
    }

    async signin(body: UserDto) {
        const user = await this.findExistingUser(body.email);

        const [salt, storedHash] = user.password.split('.');
        const hash = (await scrypt(body.password, salt, 32)) as Buffer;

        if(storedHash !== hash.toString('hex')) throw new BadRequestException('Information Invalide');

        return user;
    }
}
