import { Router } from 'express';
import { PollController } from '../polls/polls-controller.js';
import { PollService } from '../polls/polls-service.js';
import { PollsRepository } from '../polls/polls-repository.js';
import { VotesRepository } from '../polls/votes-repository.js';
import { db } from '../db/db-connection.js';
import { authMiddleware } from '../middleware/auth-middleware.js';
import { EmailService } from '../services/email-service.js';
import { UserController } from '../users/users-controller.js';
import { UserService } from '../users/users-services.js';
import { UsersRepository } from '../users/users-repository.js';

const router = Router();

// Inicialização das dependências
const pollsRepository = new PollsRepository(db);
const votesRepository = new VotesRepository(db);
const emailService = new EmailService();
const pollService = new PollService(pollsRepository, votesRepository, emailService);
const pollController = new PollController(pollService);

const usersRepository = new UsersRepository(db);
const userService = new UserService(usersRepository);
const userController = new UserController(userService);

// Todas as rotas /me requerem autenticação
router.use(authMiddleware);

// GET /me/profile - Perfil do usuário
router.get('/profile', (req, res) => userController.getProfile(req, res));

// GET /me/polls/created - Enquetes criadas pelo usuário
router.get('/polls/created', (req, res) => pollController.getCreatedPolls(req, res));

// GET /me/polls/voted - Enquetes em que o usuário votou
router.get('/polls/voted', (req, res) => pollController.getVotedPolls(req, res));

export default router;
