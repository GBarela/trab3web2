import { decode } from "../jwt/jwt-decode.js";

/**
 * Middleware de autenticação JWT
 * Verifica se o token é válido e adiciona o usuário ao request
 */
export function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({ message: 'Token não fornecido' });
    }

    // Formato esperado: "Bearer <token>"
    const parts = authHeader.split(' ');

    if (parts.length !== 2) {
        return res.status(401).json({ message: 'Token mal formatado' });
    }

    const [scheme, token] = parts;

    if (!/^Bearer$/i.test(scheme)) {
        return res.status(401).json({ message: 'Token mal formatado' });
    }

    try {
        const decoded = decode(token);
        
        // Adiciona os dados do usuário ao request
        req.user = {
            id: decoded.id,
            name: decoded.name,
            email: decoded.email
        };

        return next();
    } catch (error) {
        return res.status(401).json({ message: 'Token inválido ou expirado' });
    }
}

/**
 * Middleware opcional de autenticação
 * Não bloqueia a requisição se não houver token, mas adiciona o usuário se houver.
 * Pra que as rotas funcionem para usuários logados e anonimos.
 */
export function optionalAuthMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        req.user = null;
        return next();
    }

    const parts = authHeader.split(' ');

    if (parts.length !== 2 || !/^Bearer$/i.test(parts[0])) {
        req.user = null;
        return next();
    }

    try {
        const decoded = decode(parts[1]);
        req.user = {
            id: decoded.id,
            name: decoded.name,
            email: decoded.email
        };
    } catch (error) {
        req.user = null;
    }

    return next();
}
