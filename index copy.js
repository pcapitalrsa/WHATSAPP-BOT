const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const Firebird = require('node-firebird');
const fs = require('fs');
const path = require('path');
const iconv = require('iconv-lite');

process.env.NODE_ENV = 'production';
require('iconv-lite').encodingExists('win1252');

const dbOptions = {
    host: '10.14.131.240',
    port: 3050,
    database: '/home/sia/banco/dbsia.fdb',
    user: 'SYSDBA',
    password: 'masterkey',
    lowercase_keys: true,
    encoding: 'WIN1252',
    charset: 'WIN1252'
};

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

let menuAtual = {};
let cpfTemporario = {};

function normalizarTexto(texto) {
    if (!texto) return texto;
    if (Buffer.from(texto, 'utf8').toString('utf8') === texto) return texto;
    try {
        return iconv.decode(iconv.encode(texto, 'binary'), 'win1252');
    } catch (e) {
        console.error('Erro na conversão de texto:', e);
        return texto;
    }
}

function enviarMensagem(chat, mensagem, needsNormalization = false) {
    chat.sendMessage(needsNormalization ? normalizarTexto(mensagem) : mensagem);
}

function enviarMenuPrincipal(chat, nomeContato) {
    const nomeFormatado = normalizarTexto(nomeContato);
    const mensagem =
        `👮‍♂ *Bem vindo(a) ao Atendimento Virtual da:*\n\n` +
        `*PENITENCIÁRIA DA CAPITAL - RSA*\n\n` +
        `Prezado(a), você está conversando com uma conta automatizada, sem a interação com os servidores!\n\n` +
        `Escolha uma da opções abaixo para iniciar o seu atendimento:\n\n` +
        `📋 *MENU DE OPÇÕES*\n\n` +
        `1 - Localização na Unidade - Saber Raio e Cela do Detento\n` +
        `2 - Telefones e Endereço de contato\n` +
        `3 - SEDEX/JUMBO e Presencial - Produtos permitidos e informações\n` +
        `4 - ROL DE VISITAS - Documentação necessária para cadastro\n` +
        `5 - PECÚLIO\n` +
        `6 - ASSISTÊNCIA SOCIAL\n` +
        `7 - CONEXÃO FAMILIAR\n` +
        `8 - ADVOGADOS (A) - Agendamento de entrevista com o reeducando\n` +
        `9 - OFICIAL DE JUSTIÇA\n` +
        `10 - VISITA PRESENCIAL\n` +
        `11 - SAIDA TEMPORÁRIA - Requisitos necessários\n` +
        `12 - VESTUÁRIO para visita de final de semana\n` +
        `13 - ALIMENTOS PERMITIDOS NA VISITAÇÃO\n` +
        `14 - SAÚDE - Medicamentos\n` +
        `15 - APROXIMAÇÃO FAMILIAR\n` +
        `16 - ELOGIOS OU RECLAMAÇÕES\n\n` +
        `Digite o *número* da opção desejada.`;

    menuAtual[chat.id._serialized] = 'principal';
    enviarMensagem(chat, mensagem);
}

function enviarSubmenuRolVisitas(chat) {
    const mensagem =
        `👨‍👩‍👧‍👦 *ROL DE VISITAS*\n\n` +
        `1⃣ - Documentos necessários\n` +
        `2⃣ - Dias de Visitação\n` +
        `0⃣ - Voltar ao menu principal`;

    menuAtual[chat.id._serialized] = 'rol_visitas';
    enviarMensagem(chat, mensagem);
}

function enviarDocumentosNecessarios(chat) {
    const mensagem =
        `📄 *DOCUMENTOS NECESSÁRIOS PARA VISITA*\n\n` +
        `🪪 - Carteira de identidade (RG) original\n` +
        `📋 - CPF (original ou cópia autenticada)\n` +
        `💑 - Comprovante de relacionamento\n` +
        `⚖️ - Autorização judicial (quando necessário)\n` +
        `🏥 - Laudo médico (para visitas especiais)`;

    enviarMensagem(chat, mensagem);
}

function enviarSubmenuJumboSedex(chat) {
    const mensagem =
        `📦 *JUMBO E SEDEX*\n\n` +
        `1⃣ - Itens permitidos (enviar resolução)\n` +
        `2⃣ - Dias de entrega de Jumbo\n` +
        `0⃣ - Voltar ao menu principal`;

    menuAtual[chat.id._serialized] = 'jumbo_sedex';
    enviarMensagem(chat, mensagem);
}

async function enviarArquivo(chat, nomeArquivo) {
    try {
        const filePath = path.join(__dirname, 'arquivos', nomeArquivo);
        if (fs.existsSync(filePath)) {
            const media = MessageMedia.fromFilePath(filePath);
            await chat.sendMessage(media, {
                caption: '📁 Não compartilhe informações, LGPD!'
            });
        } else {
            enviarMensagem(chat, '⚠️ Arquivo não disponível no momento.');
        }
    } catch (error) {
        console.error('Erro ao enviar arquivo:', error);
        enviarMensagem(chat, '❌ Erro ao enviar o arquivo. Tente novamente.');
    }
}

function localizarDetentoPorCpfEMatricula(cpf, matricula, chat) {
    Firebird.attach(dbOptions, (err, db) => {
        if (err) {
            console.error('Erro ao conectar ao banco:', err);
            enviarMensagem(chat, '❌ Erro ao acessar o sistema. Tente novamente mais tarde.');
            return;
        }

        db.query("SELECT vis_cpf FROM visitas WHERE vis_cpf = ?", [cpf], (err, visitantes) => {
            if (err) {
                console.error('Erro ao consultar CPF:', err);
                enviarMensagem(chat, '❌ Erro ao verificar CPF. Tente novamente.');
                db.detach();
                return;
            }

            if (visitantes.length === 0) {
                enviarMensagem(chat, '⚠️ Cadastro de visitante não encontrado.');
                db.detach();
                return;
            }

            const query = `
                SELECT i.inc_matricula AS matricula,
                       CAST(CAST(p.nome AS VARCHAR(100) CHARACTER SET WIN1252) AS VARCHAR(100) CHARACTER SET UTF8) AS pavilhao,
                       CAST(CAST(d.det_nome AS VARCHAR(100) CHARACTER SET WIN1252) AS VARCHAR(100) CHARACTER SET UTF8) AS nome,
                       i.inc_cela AS cela,
                       i.inc_exclusao
                FROM inclusao i
                LEFT JOIN pavilhao p ON i.inc_raio = p.id
                LEFT JOIN detentos d ON i.inc_matricula = d.det_matricula
                WHERE i.inc_matricula = ?
            `;

            db.query(query, [matricula], (err, result) => {
                db.detach();

                if (err) {
                    console.error('Erro ao consultar matrícula:', err);
                    enviarMensagem(chat, '❌ Erro ao verificar matrícula.');
                    return;
                }

                if (result.length === 0) {
                    enviarMensagem(chat, `⚠️ Matrícula ${matricula} não encontrada.`);
                    return;
                }

                const preso = result[0];

                if (preso.inc_exclusao === 0) {
                    const mensagem =
                        `🔍 *DETENTO ENCONTRADO*\n\n` +
                        `🆔 Matrícula: ${preso.matricula}\n` +
                        `👤 Nome: ${preso.nome || 'Não informado'}\n` +
                        `🏢 Pavilhão: ${preso.pavilhao || 'Não informado'}\n` +
                        `🚪 Cela: ${preso.cela || 'Não informada'}`;

                    enviarMensagem(chat, mensagem);
                } else {
                    enviarMensagem(chat, `⚠️ Detento com matrícula ${matricula} não está na unidade.`);
                }

                setTimeout(() => {
                    enviarMenuPrincipal(chat, chat.id._serialized);
                }, 4000);
            });
        });
    });
}

client.on('qr', (qr) => {
    qrcode.generate(qr, { small: true });
    console.log('🔢 QR Code gerado - Escaneie com o WhatsApp');
});

client.on('ready', () => {
    console.log('✅ Cliente conectado e pronto para uso!');

    if (client.info && client.info.wid) {
        console.log('📱 Número do WhatsApp do servidor:', client.info.wid.user);
    } else {
        console.log('⚠️ Não foi possível obter o número do WhatsApp.');
    }
});

client.on('message', async msg => {
    if (msg.from.includes('@g.us')) return;

    const nomeContato = normalizarTexto(msg._data.notifyName || msg.from);
    const texto = msg.body.trim().toLowerCase();
    const chat = await msg.getChat();

    const menuChat = menuAtual[chat.id._serialized] || 'principal';

    switch (menuChat) {
    case 'principal':
        if (texto === '1') {
            enviarMensagem(chat, '📄 Digite o CPF do visitante (somente números):');
            menuAtual[chat.id._serialized] = 'cpf_localizar';
        } else if (texto === '2') {
            enviarMensagem(chat, '📞 *TELEFONES E ENDEREÇO*\n\n' +
                               '📞 Central de Atendimento: (11) 1234-5678\n' +
                               '📞 Diretoria: (11) 1234-5679\n' +
                               '📞 Assistência Social: (11) 1234-5680\n\n' +
                               '📍 Endereço:\nRua Exemplo, 123 - Bairro\nCidade/SP - CEP 12345-678\n\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'contatos';
        } else if (texto === '3') {
            enviarSubmenuJumboSedex(chat);
        } else if (texto === '4') {
            enviarSubmenuRolVisitas(chat);
        } else if (texto === '5') {
            enviarMensagem(chat, '💰 *PECÚLIO*\n\n' +
                               '1 - Como depositar valores\n' +
                               '2 - Como sacar valores\n' +
                               '3 - Saldo disponível\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'peculio';
        } else if (texto === '6') {
            enviarMensagem(chat, '👩‍⚕️ *ASSISTÊNCIA SOCIAL*\n\n' +
                               '1 - Agendamento de atendimento\n' +
                               '2 - Documentos necessários\n' +
                               '3 - Programas disponíveis\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'assistencia_social';
        } else if (texto === '7') {
            enviarMensagem(chat, '👨‍👩‍👧‍👦 *CONEXÃO FAMILIAR*\n\n' +
                               '1 - Agendamento de visita íntima\n' +
                               '2 - Requisitos necessários\n' +
                               '3 - Dias disponíveis\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'conexao_familiar';
        } else if (texto === '8') {
            enviarMensagem(chat, '⚖️ *ADVOGADOS*\n\n' +
                               '1 - Agendar entrevista\n' +
                               '2 - Horários disponíveis\n' +
                               '3 - Documentos necessários\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'advogados';
        } else if (texto === '9') {
            enviarMensagem(chat, '⚖️ *OFICIAL DE JUSTIÇA*\n\n' +
                               '1 - Procedimentos para intimação\n' +
                               '2 - Horários de atendimento\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'oficial_justica';
        } else if (texto === '10') {
            enviarMensagem(chat, '👪 *VISITA PRESENCIAL*\n\n' +
                               '1 - Agendamento\n' +
                               '2 - Dias e horários\n' +
                               '3 - Regras de visita\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'visita_presencial';
        } else if (texto === '11') {
            enviarMensagem(chat, '⏳ *SAÍDA TEMPORÁRIA*\n\n' +
                               '1 - Requisitos necessários\n' +
                               '2 - Documentação exigida\n' +
                               '3 - Prazos e processos\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'saida_temporaria';
        } else if (texto === '12') {
            enviarMensagem(chat, '👕 *VESTUÁRIO PARA VISITA*\n\n' +
                               '1 - Itens permitidos\n' +
                               '2 - Tamanhos aceitos\n' +
                               '3 - Dias de entrega\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'vestuario';
        } else if (texto === '13') {
            enviarMensagem(chat, '🍎 *ALIMENTOS PERMITIDOS*\n\n' +
                               '1 - Lista completa\n' +
                               '2 - Quantidades permitidas\n' +
                               '3 - Embalagens aceitas\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'alimentos';
        } else if (texto === '14') {
            enviarMensagem(chat, '💊 *SAÚDE - MEDICAMENTOS*\n\n' +
                               '1 - Medicamentos permitidos\n' +
                               '2 - Como enviar remédios\n' +
                               '3 - Atendimento médico\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'saude';
        } else if (texto === '15') {
            enviarMensagem(chat, '❤️ *APROXIMAÇÃO FAMILIAR*\n\n' +
                               '1 - Programa de aproximação\n' +
                               '2 - Requisitos para participar\n' +
                               '3 - Benefícios\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'aproximacao';
        } else if (texto === '16') {
            enviarMensagem(chat, '📝 *ELOGIOS OU RECLAMAÇÕES*\n\n' +
                               '1 - Registrar elogio\n' +
                               '2 - Registrar reclamação\n' +
                               '3 - Ouvidoria\n' +
                               '0 - Voltar ao menu principal');
            menuAtual[chat.id._serialized] = 'feedback';
        } else {
            enviarMenuPrincipal(chat, nomeContato);
        }
        break;

    // Casos existentes
    case 'rol_visitas':
        if (texto === '1') enviarDocumentosNecessarios(chat);
        else if (texto === '2') await enviarArquivo(chat, 'visitacao.jpg');
        else if (texto === '0') enviarMenuPrincipal(chat, nomeContato);
        else enviarSubmenuRolVisitas(chat);
        break;

    case 'jumbo_sedex':
        if (texto === '1') await enviarArquivo(chat, 'resolucao1302022.pdf');
        else if (texto === '2') await enviarArquivo(chat, 'entregajumboAC.jpg');
        else if (texto === '0') enviarMenuPrincipal(chat, nomeContato);
        else enviarSubmenuJumboSedex(chat);
        break;

    case 'cpf_localizar':
        if (/^\d{11}$/.test(texto)) {
            cpfTemporario[chat.id._serialized] = texto;
            enviarMensagem(chat, '🔢 Agora, digite a matrícula do detento:');
            menuAtual[chat.id._serialized] = 'matricula_localizar';
        } else {
            enviarMensagem(chat, '⚠️ CPF inválido. Digite apenas os 11 números do CPF.');
        }
        break;

    case 'matricula_localizar':
        if (/^\d{5,10}$/.test(texto)) {
            const cpf = cpfTemporario[chat.id._serialized];
            if (!cpf) {
                enviarMensagem(chat, '⚠️ CPF expirado ou não informado. Recomece a consulta.');
                enviarMenuPrincipal(chat, chat.id._serialized);
            } else {
                localizarDetentoPorCpfEMatricula(cpf, texto, chat);
                delete cpfTemporario[chat.id._serialized];
                menuAtual[chat.id._serialized] = 'principal';
            }
        } else {
            enviarMensagem(chat, '⚠️ Matrícula inválida. Digite apenas números (5 a 10 dígitos).');
        }
        break;

    // Novos casos para as opções do menu
    case 'peculio':
    case 'assistencia_social':
    case 'conexao_familiar':
    case 'advogados':
    case 'oficial_justica':
    case 'visita_presencial':
    case 'saida_temporaria':
    case 'vestuario':
    case 'alimentos':
    case 'saude':
    case 'aproximacao':
    case 'feedback':
        if (texto === '0') {
            enviarMenuPrincipal(chat, nomeContato);
        } else {
            // Aqui você pode implementar a lógica específica para cada submenu
            enviarMensagem(chat, 'ℹ️ Esta funcionalidade está em desenvolvimento. Em breve estará disponível.');
            // Mantém o mesmo menu atual para tentar novamente
        }
        break;

    default:
        enviarMenuPrincipal(chat, nomeContato);
}
});

client.initialize();
