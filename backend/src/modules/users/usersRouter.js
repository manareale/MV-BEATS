import { Router } from 'express';
import { validateTaskBody } from '../../all/middleware/validateBody';
import { createUser, getAllUsers, getUserById, updateUser } from './services/usersService';
export const usersRouter = Router();

usersRouter.get('/', async (req) => {
    const users = await getAllUsers();
    res.json(users);
});

usersRouter.get('/:id', async (req, res) => {
    const user = await getUserById(req.params.id);
    res.json(user);
});

usersRouter.post('/', validateTaskBody, async (req, res) => {
    const created = await createUser(req.body);
    res.status(201).json(created);
});

// usersRouter.patch('/:id', Partial<validateTaskBody>, async (req, res) => {
//     const update = await updateUser(req.params.id, req.body);
//     res.status(201).json(update);
// });

// update(id: number, body: Partial<UsersDto>) {
//     return this.usersService.updateUser(id, body);
// }

// removeAllUsers() {
//     return this.usersService.deleteAllUsers();
// }

// removeUserById(id) {
//     return this.usersService.deleteUser(id);
// } 