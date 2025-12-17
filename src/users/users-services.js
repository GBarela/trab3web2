import { encode } from "../jwt/jwt-encode.js";
import { User } from "./user.js";
import crypto from 'crypto';

export class UserService {

    // injetar o repository
    constructor(usersRepository) {
        this.usersRepository = usersRepository;
    }

    // Hash simples para senha (em produção use bcrypt)
    hashPassword(password) {
        return crypto.createHash('sha256').update(password).digest('hex');
    }

    // objeto é o tal do DTO 
    async createUser({ name, email, password }) {
        // Verifica se email já existe
        const emailExists = await this.usersRepository.existeEmail(email);
        if (emailExists) {
            throw new Error('Email já está em uso');
        }

        // Hash da senha
        const hashedPassword = this.hashPassword(password);

        // cria um objeto do tipo usuario
        const user = new User(null, name, email, hashedPassword);

        // passa o objeto para o repository salvar no banco
        try {
            await this.usersRepository.salvar(user);
            return user.toJSON();
        } catch (error) {
            throw new Error('Não foi possível criar o usuário');
        }
    }

    async login(email, password) {
        const user = await this.usersRepository.buscar(email);

        if (!user) {
            return null;
        }

        // Compara com hash
        const hashedPassword = this.hashPassword(password);
        if (!user.checkPassword(hashedPassword)) {
            return null;
        }

        // monta o jwt
        const accessToken = encode({ 
            id: user.id, 
            name: user.name, 
            email: user.email 
        });

        return { 
            accessToken, 
            user: user.toJSON() 
        };
    }

    async getProfile(userId) {
        const user = await this.usersRepository.buscarPorId(userId);
        if (!user) {
            return null;
        }
        return user.toJSON();
    }
}