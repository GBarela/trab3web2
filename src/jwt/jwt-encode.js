import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'segredo-super-secreto-alterar-em-producao';
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

export function encode(data) {
    return jwt.sign(data, SECRET, { expiresIn: EXPIRES_IN });
}