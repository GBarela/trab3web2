import { z } from "zod";
import { PollService } from "./polls-service.js";

// Schemas de validação
const createPollSchema = z.object({
    title: z.string().min(3, 'Título deve ter pelo menos 3 caracteres'),
    description: z.string().optional(),
    visibility: z.enum(['PUBLIC', 'PRIVATE']).default('PUBLIC'),
    startAt: z.string().datetime().optional(),
    endAt: z.string().datetime().optional(),
    expectedVotes: z.number().positive().optional(),
    categories: z.array(z.string()).optional().default([]),
    options: z.array(z.object({
        text: z.string().min(1, 'Texto da opção é obrigatório')
    })).min(2, 'A enquete deve ter no mínimo 2 opções')
}).refine(data => data.endAt || data.expectedVotes, {
    message: 'É necessário definir data de término ou quantidade esperada de votos'
});

const extendPollSchema = z.object({
    endAt: z.string().datetime().optional(),
    expectedVotes: z.number().positive().optional()
}).refine(data => data.endAt || data.expectedVotes, {
    message: 'É necessário informar nova data de término ou quantidade esperada de votos'
});

const voteSchema = z.object({
    optionId: z.string().uuid('ID da opção inválido')
});

const paginationSchema = z.object({
    page: z.coerce.number().positive().default(1),
    limit: z.coerce.number().positive().max(100).default(10)
});

const listFiltersSchema = z.object({
    page: z.coerce.number().positive().default(1),
    limit: z.coerce.number().positive().max(100).default(10),
    category: z.string().optional(),
    status: z.enum(['OPEN', 'CLOSED']).optional(),
    minVotes: z.coerce.number().optional(),
    maxVotes: z.coerce.number().optional(),
    createdFrom: z.string().optional(),
    createdTo: z.string().optional()
});

/**
 * Controller de Enquetes
 */
export class PollController {

    /**
     * @param {PollService} service 
     */
    constructor(service) {
        this.service = service;
    }

    // POST /polls - Criar enquete
    async create(req, res) {
        try {
            const validatedData = createPollSchema.parse(req.body);
            const userId = req.user.id;

            const poll = await this.service.criarEnquete(validatedData, userId);
            
            return res.status(201).json(poll);
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({
                    message: 'Dados inválidos',
                    errors: error.errors
                });
            }
            return res.status(400).json({ message: error.message });
        }
    }

    // GET /polls - Listar enquetes
    async list(req, res) {
        try {
            const filters = listFiltersSchema.parse(req.query);
            const result = await this.service.listarEnquetes(filters);
            
            return res.json({
                data: result.data.map(p => p.toJSON()),
                ...result.pagination
            });
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({
                    message: 'Parâmetros inválidos',
                    errors: error.errors
                });
            }
            return res.status(500).json({ message: error.message });
        }
    }

    // GET /polls/:pollId - Buscar enquete por ID
    async getById(req, res) {
        try {
            const { pollId } = req.params;
            const userId = req.user?.id;

            const poll = await this.service.buscarEnquete(pollId, userId);
            
            return res.json(poll);
        } catch (error) {
            if (error.message === 'Enquete não encontrada') {
                return res.status(404).json({ message: error.message });
            }
            return res.status(500).json({ message: error.message });
        }
    }

    // POST /polls/:pollId/close - Encerrar enquete
    async close(req, res) {
        try {
            const { pollId } = req.params;
            const userId = req.user.id;

            const poll = await this.service.encerrarEnquete(pollId, userId);
            
            return res.json({
                message: 'Enquete encerrada com sucesso',
                poll
            });
        } catch (error) {
            if (error.message === 'Enquete não encontrada') {
                return res.status(404).json({ message: error.message });
            }
            if (error.message.includes('Apenas o criador') || error.message.includes('já está encerrada')) {
                return res.status(403).json({ message: error.message });
            }
            return res.status(400).json({ message: error.message });
        }
    }

    // PATCH /polls/:pollId/extend - Estender enquete
    async extend(req, res) {
        try {
            const { pollId } = req.params;
            const userId = req.user.id;
            const validatedData = extendPollSchema.parse(req.body);

            const poll = await this.service.estenderEnquete(pollId, userId, validatedData);
            
            return res.json({
                message: 'Enquete estendida com sucesso',
                poll
            });
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({
                    message: 'Dados inválidos',
                    errors: error.errors
                });
            }
            if (error.message === 'Enquete não encontrada') {
                return res.status(404).json({ message: error.message });
            }
            if (error.message.includes('Apenas o criador') || error.message.includes('não é possível')) {
                return res.status(403).json({ message: error.message });
            }
            return res.status(400).json({ message: error.message });
        }
    }

    // POST /polls/:pollId/votes - Votar
    async vote(req, res) {
        try {
            const { pollId } = req.params;
            const userId = req.user.id;
            const { optionId } = voteSchema.parse(req.body);

            const vote = await this.service.votar(pollId, optionId, userId);
            
            return res.status(201).json({
                message: 'Voto registrado com sucesso',
                vote
            });
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({
                    message: 'Dados inválidos',
                    errors: error.errors
                });
            }
            if (error.message === 'Enquete não encontrada') {
                return res.status(404).json({ message: error.message });
            }
            if (error.message.includes('já votou') || error.message.includes('não está aberta') || 
                error.message.includes('ainda não começou') || error.message.includes('já terminou') ||
                error.message.includes('limite de votos')) {
                return res.status(400).json({ message: error.message });
            }
            return res.status(400).json({ message: error.message });
        }
    }

    // GET /polls/:pollId/results - Resultado parcial
    async getResults(req, res) {
        try {
            const { pollId } = req.params;
            const userId = req.user.id;

            const results = await this.service.obterResultados(pollId, userId);
            
            return res.json(results);
        } catch (error) {
            if (error.message === 'Enquete não encontrada') {
                return res.status(404).json({ message: error.message });
            }
            if (error.message.includes('não tem permissão')) {
                return res.status(403).json({ message: error.message });
            }
            return res.status(500).json({ message: error.message });
        }
    }

    // GET /me/polls/created - Enquetes criadas pelo usuário
    async getCreatedPolls(req, res) {
        try {
            const userId = req.user.id;
            const pagination = paginationSchema.parse(req.query);

            const result = await this.service.listarEnquetesCriadas(userId, pagination);
            
            return res.json({
                data: result.data.map(p => p.toJSON()),
                ...result.pagination
            });
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({
                    message: 'Parâmetros inválidos',
                    errors: error.errors
                });
            }
            return res.status(500).json({ message: error.message });
        }
    }

    // GET /me/polls/voted - Enquetes em que o usuário votou
    async getVotedPolls(req, res) {
        try {
            const userId = req.user.id;
            const pagination = paginationSchema.parse(req.query);

            const result = await this.service.listarEnquetesVotadas(userId, pagination);
            
            return res.json(result);
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({
                    message: 'Parâmetros inválidos',
                    errors: error.errors
                });
            }
            return res.status(500).json({ message: error.message });
        }
    }
}
