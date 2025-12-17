import { Poll, PollStatus } from "./poll.js";
import { Vote } from "./vote.js";

export class PollService {
    constructor(pollsRepository, votesRepository, emailService) {
        this.pollsRepository = pollsRepository;
        this.votesRepository = votesRepository;
        this.emailService = emailService;
    }

    // CRIAR ENQUETE 
    async criarEnquete(dados, userId) {
        const poll = new Poll({
            ...dados,
            creatorId: userId
        });

        const created = await this.pollsRepository.criar(poll);
        return created.toJSON();
    }

    // BUSCAR ENQUETE POR ID
    async buscarEnquete(pollId, userId) {
        const poll = await this.pollsRepository.buscarPorId(pollId);
        
        if (!poll) {
            throw new Error('Enquete não encontrada');
        }

        // Verificar se o usuário já votou
        let hasVoted = false;
        let userVote = null;
        
        if (userId) {
            const voteInfo = await this.votesRepository.buscarVotoDoUsuario(userId, pollId);
            if (voteInfo) {
                hasVoted = true;
                userVote = voteInfo.option;
            }
        }

        return {
            ...poll.toJSON(),
            hasVoted,
            userVote
        };
    }

    // LISTAR ENQUETES 
    async listarEnquetes(filtros) {
        return await this.pollsRepository.listar(filtros);
    }

    // ENCERRAR ENQUETE 
    async encerrarEnquete(pollId, userId) {
        const poll = await this.pollsRepository.buscarPorId(pollId);

        if (!poll) {
            throw new Error('Enquete não encontrada');
        }

        if (!poll.isCreator(userId)) {
            throw new Error('Apenas o criador pode encerrar a enquete');
        }

        if (poll.status === PollStatus.CLOSED) {
            throw new Error('Enquete já está encerrada');
        }

        poll.close();
        await this.pollsRepository.atualizar(poll);

        // Enviar email de notificação
        await this.enviarEmailEncerramento(poll);

        return poll.toJSON();
    }

    // ESTENDER ENQUETE 
    async estenderEnquete(pollId, userId, { endAt, expectedVotes }) {
        const poll = await this.pollsRepository.buscarPorId(pollId);

        if (!poll) {
            throw new Error('Enquete não encontrada');
        }

        if (!poll.isCreator(userId)) {
            throw new Error('Apenas o criador pode estender a enquete');
        }

        if (poll.status === PollStatus.CLOSED) {
            throw new Error('Não é possível estender uma enquete encerrada');
        }

        poll.extend({ endAt, expectedVotes });
        await this.pollsRepository.atualizar(poll);

        return poll.toJSON();
    }

    // VOTAR 
    async votar(pollId, optionId, userId) {
        const poll = await this.pollsRepository.buscarPorId(pollId);

        if (!poll) {
            throw new Error('Enquete não encontrada');
        }

        // Verifica se a enquete está aberta
        if (!poll.isOpen()) {
            throw new Error('A enquete não está aberta para votação');
        }

        // Verifica se está antes do início
        const now = new Date();
        if (now < poll.startAt) {
            throw new Error('A enquete ainda não começou');
        }

        // Verifica se está após o término
        if (poll.endAt && now > poll.endAt) {
            throw new Error('A enquete já terminou');
        }

        // Verifica se atingiu o limite de votos
        if (poll.expectedVotes) {
            const totalVotes = await this.votesRepository.contarVotosPorEnquete(pollId);
            if (totalVotes >= poll.expectedVotes) {
                throw new Error('A enquete já atingiu o limite de votos');
            }
        }

        // Verifica se o usuário já votou
        const jaVotou = await this.votesRepository.usuarioJaVotou(userId, pollId);
        if (jaVotou) {
            throw new Error('Você já votou nesta enquete');
        }

        // Verifica se a opção pertence à enquete
        const optionExists = poll.options.some(opt => opt.id === optionId);
        if (!optionExists) {
            throw new Error('Opção inválida');
        }

        // Criar o voto
        const vote = new Vote({
            userId,
            pollId,
            optionId
        });

        await this.votesRepository.criar(vote);

        // Verificar se atingiu o limite após votar
        if (poll.expectedVotes) {
            const totalVotes = await this.votesRepository.contarVotosPorEnquete(pollId);
            if (totalVotes >= poll.expectedVotes) {
                poll.close();
                await this.pollsRepository.atualizar(poll);
                await this.enviarEmailEncerramento(poll);
            }
        }

        return vote.toJSON();
    }

    // RESULTADO PARCIAL 
    async obterResultados(pollId, userId) {
        const poll = await this.pollsRepository.buscarPorId(pollId);

        if (!poll) {
            throw new Error('Enquete não encontrada');
        }

        // Verificar permissão de visualização
        if (!poll.canViewResults(userId)) {
            throw new Error('Você não tem permissão para ver os resultados desta enquete');
        }

        return await this.pollsRepository.obterResultados(pollId);
    }

    // HISTÓRICO DO USUÁRIO
    async listarEnquetesCriadas(userId, paginacao) {
        return await this.pollsRepository.listarPorCriador(userId, paginacao);
    }

    async listarEnquetesVotadas(userId, paginacao) {
        return await this.votesRepository.listarVotosDoUsuario(userId, paginacao);
    }

    // VERIFICAÇÃO AUTOMÁTICA DE ENCERRAMENTO 
    async verificarEnquetesExpiradas() {
        // Buscar enquetes que expiraram por data
        const expiradas = await this.pollsRepository.buscarEnquetesAbertasExpiradas();
            
        for (const pollData of expiradas) {
            const poll = this.pollsRepository.mapToPoll(pollData);
            poll.close();
            await this.pollsRepository.atualizar(poll);
            await this.enviarEmailEncerramento(poll);
        }

        // Buscar enquetes que atingiram limite de votos
        const limitadas = await this.pollsRepository.buscarEnquetesQueAtingiramLimite();
        
        for (const pollData of limitadas) {
            const poll = this.pollsRepository.mapToPoll(pollData);
            poll.close();
            await this.pollsRepository.atualizar(poll);
            await this.enviarEmailEncerramento(poll);
        }

        return {
            expiradas: expiradas.length,
            limitadas: limitadas.length
        };
    }

    // EMAIL DE ENCERRAMENTO 
    async enviarEmailEncerramento(poll) {
        if (!this.emailService) {
            console.log(' Serviço de email não configurado');
            return;
        }

        console.log(' Preparando email de encerramento para enquete:', poll.title);

        try {
            const resultados = await this.pollsRepository.obterResultados(poll.id);
            
            // Encontrar a opção vencedora
            const opcaoVencedora = resultados.options.reduce((prev, current) => 
                (prev.votes > current.votes) ? prev : current
            );

            // Buscar email do criador
            const creatorEmail = poll.creator?.email || 'creator@example.com';
            console.log(' Enviando para:', creatorEmail);

            await this.emailService.enviarEmailEncerramento({
                to: creatorEmail,
                pollTitle: poll.title,
                closedAt: new Date().toISOString(),
                winnerOption: opcaoVencedora.text,
                winnerVotes: opcaoVencedora.votes,
                totalVotes: resultados.totalVotes
            });

            console.log(' Email de encerramento processado');
        } catch (error) {
            console.error(' Erro ao enviar email de encerramento:', error);
        }
    }
}
