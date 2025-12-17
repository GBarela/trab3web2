import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'segredo-super-secreto-alterar-em-producao';

export function decode(token) {
    return jwt.verify(token, SECRET);
}