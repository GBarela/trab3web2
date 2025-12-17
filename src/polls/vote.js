import crypto from 'crypto';

// ENTITY - Voto
export class Vote {
    constructor({
        id,
        userId,
        pollId,
        optionId,
        createdAt
    }) {
        this.id = id || crypto.randomUUID();

        if (!userId) {
            throw new Error('Usuário é obrigatório');
        }
        this.userId = userId;

        if (!pollId) {
            throw new Error('Enquete é obrigatória');
        }
        this.pollId = pollId;

        if (!optionId) {
            throw new Error('Opção é obrigatória');
        }
        this.optionId = optionId;

        this.createdAt = createdAt ? new Date(createdAt) : new Date();
    }

    toJSON() {
        return {
            id: this.id,
            userId: this.userId,
            pollId: this.pollId,
            optionId: this.optionId,
            createdAt: this.createdAt.toISOString()
        };
    }
}
