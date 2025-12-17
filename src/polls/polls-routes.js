import { Router } from 'express';
import { PollController } from './polls-controller.js';
import { PollService } from './polls-service.js';
import { PollsRepository } from './polls-repository.js';
import { VotesRepository } from './votes-repository.js';
import { db } from '../db/db-connection.js';
import { authMiddleware } from '../middleware/auth-middleware.js';
import { EmailService } from '../services/email-service.js';

const router = Router();

// Inicialização das dependências
const pollsRepository = new PollsRepository(db);
const votesRepository = new VotesRepository(db);
const emailService = new EmailService();
const pollService = new PollService(pollsRepository, votesRepository, emailService);
const pollController = new PollController(pollService);

// Todas as rotas de polls requerem autenticação
router.use(authMiddleware);

// POST /polls - Criar enquete
router.post('/', (req, res) => pollController.create(req, res));

// GET /polls - Listar enquetes com filtros
router.get('/', (req, res) => pollController.list(req, res));

// GET /polls/:pollId - Buscar enquete por ID
router.get('/:pollId', (req, res) => pollController.getById(req, res));

// POST /polls/:pollId/close - Encerrar enquete
router.post('/:pollId/close', (req, res) => pollController.close(req, res));

// PATCH /polls/:pollId/extend - Estender enquete
router.patch('/:pollId/extend', (req, res) => pollController.extend(req, res));

// POST /polls/:pollId/votes - Votar
router.post('/:pollId/votes', (req, res) => pollController.vote(req, res));

// GET /polls/:pollId/results - Resultado parcial
router.get('/:pollId/results', (req, res) => pollController.getResults(req, res));

export default router;
