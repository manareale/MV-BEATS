import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users.entity.js';
import { CreateUserDto } from '../dto/create-user.dto.js';

@Injectable()
export class UsersService {
    constructor(
        @InjectRepository(User) private readonly userRepo: Repository<User>,
    ) {}

    async findById(id: number) {
        if(!id) throw new NotFoundException('Utilisateur introuvable');

        return await this.userRepo.find({where: {id}});
    }

    async findByEmail(email: string): Promise<User | null> {
        const cleanEmail = email.trim().toLowerCase();
        return this.userRepo.findOne({ where: { email: cleanEmail } });
    }

    async findAllUsers() {
        return await this.userRepo.find();
    }

    async create(body: CreateUserDto) {
        const user = this.userRepo.create(body);
        return this.userRepo.save(user);
    }

    async update(id: number, attrs:Partial<CreateUserDto>) {
        const user = await this.findById(id);
        Object.assign(user, attrs);
        return this.userRepo.save(user);
    }

    async remove(id: number) {
        const user = await this.findById(id);

        return this.userRepo.remove(user);
    }

    async removeAllUsers() {
        const users = await this.findAllUsers();
        if (users.length === 0) throw new NotFoundException('Aucun utilisateur trouvé');
        return this.userRepo.remove(users);
    }
}

