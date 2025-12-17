import { Router } from 'express';
import { AuthController } from '../users/auth-controller.js';
import { UserService } from '../users/users-services.js';
import { UsersRepository } from '../users/users-repository.js';
import { db } from '../db/db-connection.js';

const router = Router();

// Inicialização das dependências
const repository = new UsersRepository(db);
const service = new UserService(repository);
const authController = new AuthController(service);

// POST /auth/register - Registro de usuário
router.post('/register', (req, res) => authController.register(req, res));

// POST /auth/login - Login
router.post('/login', (req, res) => authController.login(req, res));

export default router;
