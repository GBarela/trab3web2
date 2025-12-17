import crypto from 'crypto';

// Value Object para Opção
export class PollOption {
    constructor(id, text) {
        if (id) {
            this.id = id;
        } else {
            this.id = crypto.randomUUID();
        }

        if (!text || text.trim().length < 1) {
            throw new Error('Texto da opção é obrigatório');
        }
        this.text = text.trim();
    }

    toJSON() {
        return {
            id: this.id,
            text: this.text
        };
    }
}

// Enum para Visibilidade
export const PollVisibility = {
    PUBLIC: 'PUBLIC',
    PRIVATE: 'PRIVATE'
};

// Enum para Status
export const PollStatus = {
    OPEN: 'OPEN',
    CLOSED: 'CLOSED',
    SCHEDULED: 'SCHEDULED'
};

// ENTITY - Enquete
export class Poll {
    constructor({
        id,
        title,
        description,
        visibility = PollVisibility.PUBLIC,
        status = PollStatus.OPEN,
        startAt,
        endAt,
        expectedVotes,
        options = [],
        categories = [],
        creatorId,
        creator,
        createdAt,
        updatedAt
    }) {
        // ID
        this.id = id || crypto.randomUUID();

        // Valida título
        if (!title || title.trim().length < 3) {
            throw new Error('Título deve ter pelo menos 3 caracteres');
        }
        this.title = title.trim();

        // Descrição é opcional
        this.description = description?.trim() || null;

        // Visibilidade
        if (!Object.values(PollVisibility).includes(visibility)) {
            throw new Error('Visibilidade inválida. Use PUBLIC ou PRIVATE');
        }
        this.visibility = visibility;

        // Status
        if (!Object.values(PollStatus).includes(status)) {
            throw new Error('Status inválido');
        }
        this.status = status;

        // Datas
        this.startAt = startAt ? new Date(startAt) : new Date();
        this.endAt = endAt ? new Date(endAt) : null;

        // Validação: endAt deve ser maior que startAt
        if (this.endAt && this.endAt <= this.startAt) {
            throw new Error('Data de término deve ser posterior à data de início');
        }

        // Expected votes
        if (expectedVotes !== undefined && expectedVotes !== null) {
            if (expectedVotes < 1) {
                throw new Error('Quantidade esperada de votos deve ser maior que 0');
            }
            this.expectedVotes = expectedVotes;
        } else {
            this.expectedVotes = null;
        }

        // Validação: pelo menos endAt ou expectedVotes deve ser definido
        if (!this.endAt && !this.expectedVotes) {
            throw new Error('É necessário definir data de término ou quantidade esperada de votos');
        }

        // Opções
        if (options.length < 2) {
            throw new Error('A enquete deve ter no mínimo 2 opções');
        }
        this.options = options.map(opt => 
            opt instanceof PollOption ? opt : new PollOption(opt.id, opt.text)
        );

        // Categorias
        this.categories = categories;

        // Criador
        if (!creatorId) {
            throw new Error('Criador é obrigatório');
        }
        this.creatorId = creatorId;
        this.creator = creator;

        // Timestamps
        this.createdAt = createdAt ? new Date(createdAt) : new Date();
        this.updatedAt = updatedAt ? new Date(updatedAt) : new Date();
    }

    // Verifica se a enquete está aberta para votação
    isOpen() {
        if (this.status === PollStatus.CLOSED) {
            return false;
        }

        const now = new Date();
        
        // Verifica se ainda não começou
        if (now < this.startAt) {
            return false;
        }

        // Verifica se já terminou por data
        if (this.endAt && now > this.endAt) {
            return false;
        }

        return true;
    }

    // Verifica se é o criador
    isCreator(userId) {
        return this.creatorId === userId;
    }

    // Verifica se o usuário pode ver os resultados
    canViewResults(userId) {
        if (this.visibility === PollVisibility.PUBLIC) {
            return true;
        }
        return this.isCreator(userId);
    }

    // Encerra a enquete
    close() {
        this.status = PollStatus.CLOSED;
        this.updatedAt = new Date();
    }

    // Estende a enquete
    extend({ endAt, expectedVotes }) {
        if (endAt) {
            const newEndAt = new Date(endAt);
            if (newEndAt <= new Date()) {
                throw new Error('Nova data de término deve ser no futuro');
            }
            this.endAt = newEndAt;
        }

        if (expectedVotes !== undefined && expectedVotes !== null) {
            if (expectedVotes < 1) {
                throw new Error('Quantidade esperada de votos deve ser maior que 0');
            }
            this.expectedVotes = expectedVotes;
        }

        this.updatedAt = new Date();
    }

    toJSON() {
        return {
            id: this.id,
            title: this.title,
            description: this.description,
            visibility: this.visibility,
            status: this.status,
            startAt: this.startAt.toISOString(),
            endAt: this.endAt?.toISOString() || null,
            expectedVotes: this.expectedVotes,
            categories: this.categories,
            options: this.options.map(opt => opt.toJSON()),
            createdBy: this.creator ? {
                id: this.creator.id,
                name: this.creator.name
            } : { id: this.creatorId },
            createdAt: this.createdAt.toISOString(),
            updatedAt: this.updatedAt.toISOString()
        };
    }
}
