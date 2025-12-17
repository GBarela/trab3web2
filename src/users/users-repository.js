import { User } from "./user.js";

export class UsersRepository {

    // injetando a conexao do banco no repository
    constructor(dbCon) {
        this.dbCon = dbCon;
    }

    async salvar(user) {
        await this.dbCon.usuario.create({
            data: {
                id: user.id,
                name: user.name,
                email: user.email,
                password: user.password
            }
        });
    }

    async buscar(email) {
        const data = await this.dbCon.usuario.findUnique({
            where: {
                email
            }
        });
               
        if (data) {
            const user = new User(data.id, data.name, data.email, data.password);
            return user;
        }

        return null;
    }

    async buscarPorId(id) {
        const data = await this.dbCon.usuario.findUnique({
            where: {
                id
            }
        });
               
        if (data) {
            const user = new User(data.id, data.name, data.email, data.password);
            return user;
        }

        return null;
    }

    async existeEmail(email) {
        const count = await this.dbCon.usuario.count({
            where: {
                email
            }
        });
        return count > 0;
    }
}