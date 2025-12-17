import { UserService } from "./users-services.js";

/**
 * Controller para operações de usuário
 */
export class UserController {

    /**
     * @param {UserService} service 
     */
    constructor(service) {
        this.service = service;
    }

    async getProfile(req, res) {
        try {
            const userId = req.user.id;
            const profile = await this.service.getProfile(userId);
            
            if (!profile) {
                return res.status(404).json({ message: 'Usuário não encontrado' });
            }

            res.json(profile);
        } catch (error) {
            res.status(500).json({ message: 'Erro ao buscar perfil', error: error.message });
        }
    }
}