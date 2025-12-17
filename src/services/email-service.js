import nodemailer from 'nodemailer';

/**
 * Serviço de envio de emails
 * Usa nodemailer para envio de emails
 * Configure as variáveis de ambiente para produção
 */
export class EmailService {
    constructor() {
        // Configuração do transporter
        // Em desenvolvimento, usa Ethereal (emails fictícios)
        // Em produção, configure SMTP real via variáveis de ambiente
        this.transporter = null;
        this.initialized = false;
    }

    async initialize() {
        if (this.initialized) return;

        try {
            if (process.env.SMTP_HOST) {
                // Usar configuração SMTP real
                this.transporter = nodemailer.createTransport({
                    host: process.env.SMTP_HOST,
                    port: parseInt(process.env.SMTP_PORT || '587'),
                    secure: process.env.SMTP_SECURE === 'true',
                    auth: {
                        user: process.env.SMTP_USER,
                        pass: process.env.SMTP_PASS
                    }
                });
            } else {
                // Usar Ethereal para testes (emails fictícios)
                const testAccount = await nodemailer.createTestAccount();
                this.transporter = nodemailer.createTransport({
                    host: 'smtp.ethereal.email',
                    port: 587,
                    secure: false,
                    auth: {
                        user: testAccount.user,
                        pass: testAccount.pass
                    }
                });
                console.log(' Email de teste configurado com Ethereal');
                console.log('   Usuário:', testAccount.user);
                console.log('   Senha:', testAccount.pass);
            }
            this.initialized = true;
        } catch (error) {
            console.error('Erro ao inicializar serviço de email:', error);
        }
    }

    /**
     * Envia email de notificação de encerramento de enquete
     */
    async enviarEmailEncerramento({ to, pollTitle, closedAt, winnerOption, winnerVotes, totalVotes }) {
        await this.initialize();

        if (!this.transporter) {
            console.log('📧 [SIMULADO] Email de encerramento de enquete:');
            console.log(`   Para: ${to}`);
            console.log(`   Título: ${pollTitle}`);
            console.log(`   Encerrada em: ${closedAt}`);
            console.log(`   Vencedor: ${winnerOption} com ${winnerVotes} votos (${totalVotes} total)`);
            return;
        }

        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="utf-8">
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: #4A90D9; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
                    .content { background: #f9f9f9; padding: 20px; border: 1px solid #ddd; }
                    .result-box { background: white; padding: 15px; border-radius: 5px; margin: 15px 0; border-left: 4px solid #4CAF50; }
                    .winner { color: #4CAF50; font-weight: bold; font-size: 1.2em; }
                    .footer { text-align: center; padding: 15px; color: #666; font-size: 0.9em; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🗳️ Enquete Encerrada</h1>
                    </div>
                    <div class="content">
                        <h2>${pollTitle}</h2>
                        <p>Sua enquete foi encerrada em <strong>${new Date(closedAt).toLocaleString('pt-BR')}</strong>.</p>
                        
                        <div class="result-box">
                            <p><strong>📊 Resultado Final:</strong></p>
                            <p class="winner">🏆 Opção vencedora: ${winnerOption}</p>
                            <p>Votos recebidos: <strong>${winnerVotes}</strong> de ${totalVotes} votos totais</p>
                        </div>
                        
                        <p>Acesse a plataforma para ver todos os detalhes do resultado.</p>
                    </div>
                    <div class="footer">
                        <p>Este é um email automático do Sistema de Enquetes.</p>
                    </div>
                </div>
            </body>
            </html>
        `;

        try {
            const info = await this.transporter.sendMail({
                from: process.env.SMTP_FROM || '"Sistema de Enquetes" <enquetes@sistema.com>',
                to,
                subject: `🗳️ Enquete encerrada: ${pollTitle}`,
                html
            });

            console.log('📧 Email enviado:', info.messageId);
            
            // Se estiver usando Ethereal, mostra o link para visualizar o email
            if (!process.env.SMTP_HOST) {
                console.log('   Preview URL:', nodemailer.getTestMessageUrl(info));
            }

            return info;
        } catch (error) {
            console.error('Erro ao enviar email:', error);
            throw error;
        }
    }
}
