import { Vote } from "./vote.js";

export class VotesRepository {
    constructor(dbCon) {
        this.dbCon = dbCon;
    }

    async criar(vote) {
        await this.dbCon.vote.create({
            data: {
                id: vote.id,
                userId: vote.userId,
                pollId: vote.pollId,
                optionId: vote.optionId
            }
        });

        return vote;
    }

    async usuarioJaVotou(userId, pollId) {
        const count = await this.dbCon.vote.count({
            where: {
                userId,
                pollId
            }
        });
        return count > 0;
    }

    async buscarVotoDoUsuario(userId, pollId) {
        const data = await this.dbCon.vote.findFirst({
            where: {
                userId,
                pollId
            },
            include: {
                option: true
            }
        });

        if (!data) return null;

        return {
            vote: new Vote({
                id: data.id,
                userId: data.userId,
                pollId: data.pollId,
                optionId: data.optionId,
                createdAt: data.createdAt
            }),
            option: {
                id: data.option.id,
                text: data.option.text
            }
        };
    }

    async listarVotosDoUsuario(userId, { page = 1, limit = 10 }) {
        const skip = (page - 1) * limit;

        const votes = await this.dbCon.vote.findMany({
            where: { userId },
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                poll: {
                    select: {
                        id: true,
                        title: true
                    }
                },
                option: {
                    select: {
                        id: true,
                        text: true
                    }
                }
            }
        });

        const total = await this.dbCon.vote.count({
            where: { userId }
        });

        return {
            data: votes.map(v => ({
                pollId: v.poll.id,
                title: v.poll.title,
                votedAt: v.createdAt.toISOString(),
                optionChosen: {
                    id: v.option.id,
                    text: v.option.text
                }
            })),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        };
    }

    async contarVotosPorEnquete(pollId) {
        return await this.dbCon.vote.count({
            where: { pollId }
        });
    }
}
