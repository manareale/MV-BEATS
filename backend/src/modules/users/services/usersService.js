import { HttpError } from "../../../all/errors/HttpError";

const users = new Map();
let nextId = 1;

export async function getAllUsers() {
    return Array.from(UsersDto)
}


export async function getUserById(id) {
    const user = users.get(Number(id));
    if(!user) throw new HttpError(404, `Utilisateur ${id} introuvable.`);
    return user;
}

export async function createUser({body}) {
    const user = {id: nextId++, body, done: false};
    users.set(user.id, body);
    return user;
}

export async function updateUser({id, body}) {
    const existing = await db.users.findUnique({ where: { id: Number(id) } });

    if(!existing) throw new HttpError(404, 'Utilisateur introuvable.');

    const alloweData = {};
    if (body.name !== undefined) alloweData.name = body.name;
    if (body.email !== undefined) alloweData.email = body.email;

    const updated = await db.users.update({
        where: { id: Number(id) },
        data: alloweData,
    });
    return updated;
}

export async function deleteUser(id) {
    const user = await this.getUserId(id);

    if(!user) throw new NotFoundException('Utilisateur introuvable.');

    return this.userRepo.delete(user);
}

export async function deleteAllUsers() {
    return await this.userRepo.deleteAll();
}