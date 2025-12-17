import { Poll, PollOption, PollStatus } from "./poll.js";

export class PollsRepository {
    constructor(dbCon) {
        this.dbCon = dbCon;
    }

    async criar(poll) {
        const created = await this.dbCon.poll.create({
            data: {
                id: poll.id,
                title: poll.title,
                description: poll.description,
                visibility: poll.visibility,
                status: poll.status,
                startAt: poll.startAt,
                endAt: poll.endAt,
                expectedVotes: poll.expectedVotes,
                creatorId: poll.creatorId,
                options: {
                    create: poll.options.map(opt => ({
                        id: opt.id,
                        text: opt.text
                    }))
                },
                categories: {
                    create: poll.categories.map(catName => ({
                        category: {
                            connectOrCreate: {
                                where: { name: catName },
                                create: { name: catName }
                            }
                        }
                    }))
                }
            },
            include: {
                options: true,
                categories: {
                    include: {
                        category: true
                    }
                },
                creator: true
            }
        });

        return this.mapToPoll(created);
    }

    async buscarPorId(id) {
        const data = await this.dbCon.poll.findUnique({
            where: { id },
            include: {
                options: true,
                categories: {
                    include: {
                        category: true
                    }
                },
                creator: true,
                votes: true
            }
        });

        if (!data) return null;

        return this.mapToPoll(data);
    }

    async atualizar(poll) {
        await this.dbCon.poll.update({
            where: { id: poll.id },
            data: {
                title: poll.title,
                description: poll.description,
                visibility: poll.visibility,
                status: poll.status,
                startAt: poll.startAt,
                endAt: poll.endAt,
                expectedVotes: poll.expectedVotes,
                updatedAt: new Date()
            }
        });
    }

    async listar({ page = 1, limit = 10, category, status, minVotes, maxVotes, createdFrom, createdTo }) {
        const where = {};
        
        // Filtro por status
        if (status) {
            where.status = status;
        }

        // Filtro por categoria
        if (category) {
            where.categories = {
                some: {
                    category: {
                        name: category
                    }
                }
            };
        }

        // Filtro por data de criação
        if (createdFrom || createdTo) {
            where.createdAt = {};
            if (createdFrom) {
                where.createdAt.gte = new Date(createdFrom);
            }
            if (createdTo) {
                where.createdAt.lte = new Date(createdTo);
            }
        }

        const skip = (page - 1) * limit;

        // Buscar polls com contagem de votos
        let polls = await this.dbCon.poll.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                options: true,
                categories: {
                    include: {
                        category: true
                    }
                },
                creator: true,
                _count: {
                    select: { votes: true }
                }
            }
        });

        // Filtrar por minVotes e maxVotes (pós-query pois SQLite não suporta HAVING facilmente)
        if (minVotes !== undefined || maxVotes !== undefined) {
            polls = polls.filter(poll => {
                const voteCount = poll._count.votes;
                if (minVotes !== undefined && voteCount < minVotes) return false;
                if (maxVotes !== undefined && voteCount > maxVotes) return false;
                return true;
            });
        }

        const total = await this.dbCon.poll.count({ where });

        return {
            data: polls.map(p => this.mapToPoll(p)),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    async listarPorCriador(creatorId, { page = 1, limit = 10 }) {
        const where = { creatorId };
        const skip = (page - 1) * limit;

        const polls = await this.dbCon.poll.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                options: true,
                categories: {
                    include: {
                        category: true
                    }
                },
                creator: true,
                _count: {
                    select: { votes: true }
                }
            }
        });

        const total = await this.dbCon.poll.count({ where });

        return {
            data: polls.map(p => this.mapToPoll(p)),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    async contarVotos(pollId) {
        return await this.dbCon.vote.count({
            where: { pollId }
        });
    }

    async obterResultados(pollId) {
        const poll = await this.dbCon.poll.findUnique({
            where: { id: pollId },
            include: {
                options: {
                    include: {
                        _count: {
                            select: { votes: true }
                        }
                    }
                }
            }
        });

        if (!poll) return null;

        const totalVotes = poll.options.reduce((sum, opt) => sum + opt._count.votes, 0);

        return {
            pollId: poll.id,
            title: poll.title,
            totalVotes,
            options: poll.options.map(opt => ({
                id: opt.id,
                text: opt.text,
                votes: opt._count.votes,
                percentage: totalVotes > 0 
                    ? Math.round((opt._count.votes / totalVotes) * 10000) / 100 
                    : 0
            })),
            status: poll.status
        };
    }

    async buscarEnquetesAbertasExpiradas() {
        const now = new Date();
        
        return await this.dbCon.poll.findMany({
            where: {
                status: PollStatus.OPEN,
                endAt: {
                    lte: now
                }
            },
            include: {
                options: true,
                creator: true,
                categories: {
                    include: {
                        category: true
                    }
                }
            }
        });
    }

    async buscarEnquetesQueAtingiramLimite() {
        // Buscar enquetes que têm expectedVotes definido
        const pollsWithLimit = await this.dbCon.poll.findMany({
            where: {
                status: PollStatus.OPEN,
                expectedVotes: {
                    not: null
                }
            },
            include: {
                options: true,
                creator: true,
                categories: {
                    include: {
                        category: true
                    }
                },
                _count: {
                    select: { votes: true }
                }
            }
        });

        // Filtrar as que atingiram o limite
        return pollsWithLimit.filter(poll => 
            poll._count.votes >= poll.expectedVotes
        );
    }

    mapToPoll(data) {
        return new Poll({
            id: data.id,
            title: data.title,
            description: data.description,
            visibility: data.visibility,
            status: data.status,
            startAt: data.startAt,
            endAt: data.endAt,
            expectedVotes: data.expectedVotes,
            options: data.options.map(opt => new PollOption(opt.id, opt.text)),
            categories: data.categories?.map(pc => pc.category.name) || [],
            creatorId: data.creatorId,
            creator: data.creator ? {
                id: data.creator.id,
                name: data.creator.name,
                email: data.creator.email
            } : null,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt
        });
    }
}
