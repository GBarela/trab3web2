import { Router } from 'express';
import { UserController } from './users-controller.js';
import { UserService } from './users-services.js';
import { UsersRepository } from './users-repository.js';
import { db } from '../db/db-connection.js';
import { AuthController } from './auth-controller.js';
import { authMiddleware } from '../middleware/auth-middleware.js';

const router = Router();

// Inicialização das dependências
const repository = new UsersRepository(db);
const service = new UserService(repository);
const userController = new UserController(service);
const authController = new AuthController(service);

// Rotas de autenticação (públicas)
router.post('/register', (req, res) => authController.register(req, res));
router.post('/login', (req, res) => authController.login(req, res));

// Rotas protegidas
router.get('/profile', authMiddleware, (req, res) => userController.getProfile(req, res));

export default router;