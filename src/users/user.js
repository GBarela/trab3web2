import crypto from 'crypto';

// ENTITY - tem as regras de usuário
export class User {
    constructor(id, name, email, password) {
        // o id pode vir do banco ou precisa ser criado
        if (id) {
            this.id = id;
        } else {
            this.id = crypto.randomUUID();
        }
        
        // valida nome
        if (!name || name.trim().length < 3) {
            throw new Error('Nome deve ter pelo menos 3 caracteres');
        }
        this.name = name.trim();
        
        // valida email
        if (!email || !this.isValidEmail(email)) {
            throw new Error('Email inválido');
        }
        this.email = email.toLowerCase().trim();
        
        // valida senha
        if (!password || password.length < 6) {
            throw new Error('Senha deve ter pelo menos 6 caracteres');
        }
        this.password = password;
    }

    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    checkPassword(password) {
        return this.password === password;
    }

    toJSON() {
        return {
            id: this.id,
            name: this.name,
            email: this.email
        };
    }
}