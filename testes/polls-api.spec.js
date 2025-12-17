/**
 * Testes de integração da API de Enquetes
 * Execute com: npm test
 */

import { describe, it, expect, beforeAll } from '@jest/globals';

const BASE_URL = 'http://localhost:3000';

let authToken = '';
let userId = '';
let pollId = '';
let optionId = '';

// Gerar email único para cada execução do teste
const testEmail = `test${Date.now()}@example.com`;

describe('API de Enquetes', () => {
    
    describe('Autenticação', () => {
        
        it('deve registrar um novo usuário', async () => {
            const response = await fetch(`${BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: 'Usuário Teste',
                    email: testEmail,
                    password: 'senha123'
                })
            });
            
            expect(response.status).toBe(201);
            const data = await response.json();
            expect(data.user).toBeDefined();
            expect(data.user.email).toBe(testEmail);
        });

        it('não deve permitir email duplicado', async () => {
            const response = await fetch(`${BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: 'Outro Usuário',
                    email: testEmail,
                    password: 'senha123'
                })
            });
            
            expect(response.status).toBe(400);
        });

        it('deve fazer login', async () => {
            const response = await fetch(`${BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: testEmail,
                    password: 'senha123'
                })
            });
            
            expect(response.status).toBe(200);
            const data = await response.json();
            expect(data.accessToken).toBeDefined();
            expect(data.user).toBeDefined();
            
            authToken = data.accessToken;
            userId = data.user.id;
        });

        it('não deve fazer login com credenciais inválidas', async () => {
            const response = await fetch(`${BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: testEmail,
                    password: 'senhaerrada'
                })
            });
            
            expect(response.status).toBe(401);
        });
    });

    describe('Enquetes', () => {
        
        it('deve criar uma enquete', async () => {
            const response = await fetch(`${BASE_URL}/polls`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authToken}`
                },
                body: JSON.stringify({
                    title: 'Enquete de Teste',
                    description: 'Descrição da enquete',
                    visibility: 'PUBLIC',
                    endAt: new Date(Date.now() + 86400000).toISOString(), // +1 dia
                    categories: ['teste'],
                    options: [
                        { text: 'Opção 1' },
                        { text: 'Opção 2' },
                        { text: 'Opção 3' }
                    ]
                })
            });
            
            expect(response.status).toBe(201);
            const data = await response.json();
            expect(data.id).toBeDefined();
            expect(data.title).toBe('Enquete de Teste');
            expect(data.options).toHaveLength(3);
            
            pollId = data.id;
            optionId = data.options[0].id;
        });

        it('não deve criar enquete sem autenticação', async () => {
            const response = await fetch(`${BASE_URL}/polls`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: 'Enquete Sem Auth',
                    endAt: new Date(Date.now() + 86400000).toISOString(),
                    options: [
                        { text: 'Opção 1' },
                        { text: 'Opção 2' }
                    ]
                })
            });
            
            expect(response.status).toBe(401);
        });

        it('deve listar enquetes', async () => {
            const response = await fetch(`${BASE_URL}/polls`, {
                headers: { 
                    'Authorization': `Bearer ${authToken}`
                }
            });
            
            expect(response.status).toBe(200);
            const data = await response.json();
            expect(data.data).toBeDefined();
            expect(Array.isArray(data.data)).toBe(true);
        });

        it('deve buscar enquete por ID', async () => {
            const response = await fetch(`${BASE_URL}/polls/${pollId}`, {
                headers: { 
                    'Authorization': `Bearer ${authToken}`
                }
            });
            
            expect(response.status).toBe(200);
            const data = await response.json();
            expect(data.id).toBe(pollId);
            expect(data.hasVoted).toBe(false);
        });
    });

    describe('Votos', () => {
        
        it('deve votar em uma enquete', async () => {
            const response = await fetch(`${BASE_URL}/polls/${pollId}/votes`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authToken}`
                },
                body: JSON.stringify({
                    optionId: optionId
                })
            });
            
            expect(response.status).toBe(201);
            const data = await response.json();
            expect(data.vote).toBeDefined();
        });

        it('não deve permitir votar duas vezes', async () => {
            const response = await fetch(`${BASE_URL}/polls/${pollId}/votes`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authToken}`
                },
                body: JSON.stringify({
                    optionId: optionId
                })
            });
            
            expect(response.status).toBe(400);
        });

        it('deve mostrar que usuário já votou', async () => {
            const response = await fetch(`${BASE_URL}/polls/${pollId}`, {
                headers: { 
                    'Authorization': `Bearer ${authToken}`
                }
            });
            
            expect(response.status).toBe(200);
            const data = await response.json();
            expect(data.hasVoted).toBe(true);
            expect(data.userVote).toBeDefined();
        });
    });

    describe('Resultados', () => {
        
        it('deve ver resultados de enquete pública', async () => {
            const response = await fetch(`${BASE_URL}/polls/${pollId}/results`, {
                headers: { 
                    'Authorization': `Bearer ${authToken}`
                }
            });
            
            expect(response.status).toBe(200);
            const data = await response.json();
            expect(data.pollId).toBe(pollId);
            expect(data.totalVotes).toBe(1);
            expect(data.options).toBeDefined();
        });
    });

    describe('Histórico do Usuário', () => {
        
        it('deve listar enquetes criadas', async () => {
            const response = await fetch(`${BASE_URL}/me/polls/created`, {
                headers: { 
                    'Authorization': `Bearer ${authToken}`
                }
            });
            
            expect(response.status).toBe(200);
            const data = await response.json();
            expect(data.data).toBeDefined();
            expect(data.data.length).toBeGreaterThan(0);
        });

        it('deve listar enquetes votadas', async () => {
            const response = await fetch(`${BASE_URL}/me/polls/voted`, {
                headers: { 
                    'Authorization': `Bearer ${authToken}`
                }
            });
            
            expect(response.status).toBe(200);
            const data = await response.json();
            expect(data.data).toBeDefined();
            expect(data.data.length).toBeGreaterThan(0);
        });
    });

    describe('Encerrar Enquete', () => {
        
        it('deve encerrar uma enquete', async () => {
            const response = await fetch(`${BASE_URL}/polls/${pollId}/close`, {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${authToken}`
                }
            });
            
            expect(response.status).toBe(200);
            const data = await response.json();
            expect(data.poll.status).toBe('CLOSED');
        });

        it('não deve permitir votar em enquete encerrada', async () => {
            // Criar novo usuário para tentar votar
            const email2 = `test2${Date.now()}@example.com`;
            
            await fetch(`${BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: 'Outro Usuário',
                    email: email2,
                    password: 'senha123'
                })
            });
            
            const loginRes = await fetch(`${BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: email2,
                    password: 'senha123'
                })
            });
            
            const { accessToken } = await loginRes.json();
            
            const response = await fetch(`${BASE_URL}/polls/${pollId}/votes`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                },
                body: JSON.stringify({
                    optionId: optionId
                })
            });
            
            expect(response.status).toBe(400);
        });
    });
});
