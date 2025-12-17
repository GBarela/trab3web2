//  AO INICIAR UMA APLICAÇÃO NÓS CONFIGURAMOS E INICIALIZAMOS AS DEPENDENCIAS
import { configDotenv } from 'dotenv';
configDotenv();

import express from 'express';

const app = express();
     
app.use(express.json());

// Importar rotas
import authRouter from './auth/auth-routes.js';
import userRouter from './users/users-routes.js';
import pollsRouter from './polls/polls-routes.js';
import meRouter from './me/me-routes.js';

// Configurar rotas
app.use('/auth', authRouter);
app.use('/users', userRouter);
app.use('/polls', pollsRouter);
app.use('/me', meRouter);

// Rota raiz
app.get('/', (req, res) => {
    return res.status(200).json({
        message: "API de Enquetes",
        version: "1.0.0",
        endpoints: {
            auth: {
                register: "POST /auth/register",
                login: "POST /auth/login"
            },
            polls: {
                list: "GET /polls",
                create: "POST /polls",
                getById: "GET /polls/:pollId",
                close: "POST /polls/:pollId/close",
                extend: "PATCH /polls/:pollId/extend",
                vote: "POST /polls/:pollId/votes",
                results: "GET /polls/:pollId/results"
            },
            me: {
                profile: "GET /me/profile",
                createdPolls: "GET /me/polls/created",
                votedPolls: "GET /me/polls/voted"
            }
        }
    });
});

// Middleware de tratamento de erros
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Erro interno do servidor' });
});

// Middleware para rotas não encontradas
app.use((req, res) => {
    res.status(404).json({ message: 'Rota não encontrada' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(` Servidor rodando na porta ${PORT}`);
    console.log(` Acesse: http://localhost:${PORT}`);
});