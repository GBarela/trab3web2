import { UserService } from "./users-services.js";
import { z } from "zod";

// Schemas de validação
const registerSchema = z.object({
    name: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
    email: z.string().email('Email inválido'),
    password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres')
});

const loginSchema = z.object({
    email: z.string().email('Email inválido'),
    password: z.string().min(1, 'Senha é obrigatória')
});

/**
 * Controller de autenticação
 */
export class AuthController {

    /**
     * @param {UserService} service 
     */
    constructor(service) {
        this.service = service;
    }

    async register(req, res) {
        try {
            // Validação de payload
            const validatedData = registerSchema.parse(req.body);
            
            // Chamada ao service
            const user = await this.service.createUser(validatedData);
            
            return res.status(201).json({
                message: 'Usuário criado com sucesso',
                user
            });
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

    async login(req, res) {
        try {
            // Validação de payload
            const { email, password } = loginSchema.parse(req.body);
            
            // Chamada ao service
            const output = await this.service.login(email, password);
            
            if (output) {
                return res.status(200).json(output);
            }

            return res.status(401).json({ message: "Credenciais inválidas" });
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({
                    message: 'Dados inválidos',
                    errors: error.errors
                });
            }
            
            return res.status(500).json({ message: error.message });
        }
    }
}