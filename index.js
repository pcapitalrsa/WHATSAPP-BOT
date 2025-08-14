const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: { headless: true }
});

let menuAtual = {};

const menuPrincipalTexto = `👮‍♂ *Bem vindo(a) ao Atendimento Virtual*  
🏢 *PENITENCIÁRIA DA CAPITAL - RSA*

Prezado(a), você está conversando com uma conta automatizada, sem a interação com os servidores!

*Escolha uma das opções abaixo para iniciar o seu atendimento:*

📋 *MENU DE OPÇÕES*

1️⃣ - LOCALIZAÇÃO DE DETENTOS  
2️⃣ - ROL DE VISITAS - Documentação necessária para cadastro  
3️⃣ - SEDEX/JUMBO e Presencial - Produtos permitidos e informações  
4️⃣ - CONEXÃO FAMILIAR  
5️⃣ - VESTUÁRIO para visita de final de semana  
6️⃣ - ALIMENTOS PERMITIDOS NA VISITAÇÃO  
7️⃣ - SAÚDE - Entrega de medicamentos  
8️⃣ - ADVOGADOS (A) - Agendamento de entrevista com o reeducando  
9️⃣ - OFICIAL DE JUSTIÇA  
1️⃣0️⃣ - ASSISTÊNCIA SOCIAL  
1️⃣1️⃣ - PECÚLIO  
1️⃣2️⃣ - SAÍDA TEMPORÁRIA - Requisitos necessários  
1️⃣3️⃣ - APROXIMAÇÃO FAMILIAR  
1️⃣4️⃣ - CONTATO  
1️⃣5️⃣ - ELOGIOS OU RECLAMAÇÕES

Digite o *número* da opção desejada.`;

function logMensagem(tipo, contato, mensagem) {
    const hora = new Date().toLocaleString();
    console.log(`[${hora}] [${tipo}] [${contato}]: ${mensagem}`);
}

function enviarMensagem(chat, texto) {
    logMensagem('ENVIADA', chat.id._serialized, texto);
    return chat.sendMessage(texto);
}

async function enviarMenuPrincipal(chat) {
    menuAtual[chat.id._serialized] = 'principal';
    await enviarMensagem(chat, menuPrincipalTexto);
}

// Respostas básicas para cada menu:
const respostasMenu = {
    '1': `📍 *LOCALIZAÇÃO NA UNIDADE*  

O Paradeiro é o sistema utilizado por todos para localizar uma pessoa custodiada em Unidades Prisionais da Secretaria da Administração Penitenciária do Estado de São Paulo.

Para saber em qual Unidade Prisional está a pessoa custodiada, será necessário fornecer algumas informações.

O solicitante poderá fazer a pesquisa por Matrícula, CPF, RG ou por Nome + Nome da mãe + Data de nascimento. Além disso, o(a) solicitante deve ter uma conta no Gov.br.

🔐 A conta Gov.br é uma identificação digital gratuita que permite aos cidadãos brasileiros acessar serviços públicos digitais com segurança. Caso ainda não tenha cadastro no Gov.br, https://portal.sap.sp.gov.br/formularios/paradeiro para ser direcionado à página de cadastro.

⚠️ A cada nova consulta, será necessário realizar um novo login no Gov.br.

Acesse o sistema aqui:  
🌐 https://portal.sap.sp.gov.br/formularios/paradeiro`,

    
'2': `📝 *ROL DE VISITAS*  

Ao adentrar na unidade prisional o acautelado será chamado para indicar de quais familiares ele quer receber visitas, ou seja, o familiar *primeiro deve ser incluído pelo acautelado.*

*Após essa indicação o familiar* poderá encaminhar a documentação necessária para confecção da carteirinha de visitante.

*Carteirinhas possuem validade de 1 (um) ano, após esse prazo deverão ser renovadas.*

*Não há atendimento presencial.*  
De segunda a sexta-feira, os documentos para cadastro do visitante podem ser deixados na sub-portaria da unidade prisional.

*O cadastro do ROL* será feito pelo seguinte e-mail: emailrol@sap.sp.gov.br 

- Informar: Nome completo ou matrícula do reeducando;  
- Informar: um telefone para contato;  
- Enviar 01 (uma) foto de rosto com fundo branco para a identificação do visitante. (JPEG ou PNG)  
- Escanear CNH ou RG contendo número do CPF do visitante (ambos os documentos deverão estar abertos, “fora do plástico” e em um único PDF);  
- Enviar Atestado de Antecedentes Criminais, com validade máxima de 30 (trinta) dias emitido pela Polícia Civil do mesmo Estado da emissão do RG. (Enviar Certidão de OBJETO E PÉ, para quem possuir apontamentos Criminais). Para a emissão de certidões do Estado de São Paulo acesse: SSP;  
- Escanear o comprovante de endereço que deverá estar no nome do(a) visitante e ter data máxima de até 6 meses. Caso o comprovante não esteja no nome do visitante, a pessoa na qual se encontra o nome do comprovante deverá fazer uma declaração afirmando que o visitante reside naquele endereço e reconhecer firma em cartório, e escanear o comprovante de endereço (água, energia, internet, cartão de crédito) (PDF);  
- Se for casada(o) legalmente, escanear a certidão de casamento ou averbação do divórcio se houver. (PDF);  
- Escanear declaração de amásia, com assinatura de duas testemunhas, reconhecida em cartório. (PDF);  
- Se tiver filhos com o reeducando, escanear o RG, CPF e/ou certidão de nascimento dos filhos. (PDF);  
- Para cadastro de “avós”, escanear a certidão de nascimento do reeducando. (PDF);  
- Se fizer uso de DIU, possuir pinos ou placas de metal no corpo, ou fizer uso de prótese dentária deve enviar laudo específico. (PDF);  
- Informar se é ou não FUMANTE;

*OBS: Após o recebimento dos documentos, os mesmos passarão por uma análise, sendo respondido em até 5 dias úteis. Favor aguardar a resposta do Rol.*`,

'3': `📦 *SEDEX OU JUMBO PRESENCIAL*\n\n
Apenas visitantes autorizadas(os) podem manter contato com a pessoa presa.\n
A entrega do “jumbo” deverá ser feita *uma vez por semana*, *presencialmente* ou por *correspondência*.\n
Assim sendo, só poderá ser entregue ao preso *um* “jumbo” no prazo de *sete* dias, somente podendo receber outro, após uma semana.\n
Se a entrega for presencial, o prazo será contado a partir do dia da entrega.\n
Já se o “jumbo” chegar por correspondência, o prazo será contado a partir da *data de postagem* contida na caixa de correspondência.\n\n
Clique no link abaixo pra visualizar os itens permitidos:\n
https://www1.sap.sp.gov.br/jumbo-padronizado-unidades.html`,

      
'4': `👨‍👩‍👧‍👦 *CONEXÃO FAMILIAR*\n\n
Conexão Familiar - Mensagem via formulário.\n
O formulário deverá ser preenchido corretamente, sendo os campos identificados com asterisco (*) obrigatórios.\n\n
Cada reeducando(a) poderá receber *uma mensagem POR MÊS*.\n\n
As mensagens encaminhadas aos reeducandos(as) serão impressas e entregues ao destinatário.  
O/A visitante receberá por e-mail a confirmação do recebimento pelo reeducando.  
⚠️ *NÃO HAVERÁ OUTRA RESPOSTA*, apenas a confirmação do recebimento da mensagem.\n\n
Lembramos que este meio de comunicação se destina exclusivamente ao contato de pessoas cadastradas no rol de visitas, caso contrário a mensagem não será encaminhada ao reeducando(a).\n\n
*EXCEÇÃO:* Os familiares dos pacientes nos *HOSPITAIS DE CUSTÓDIA E TRATAMENTO PSIQUIÁTRICO* podem receber *uma mensagem POR SEMANA*, pois estão em tratamento médico.\n\n
📌 Acesse o formulário: https://portal.sap.sp.gov.br/formularios/conexao/familiar`,

    
'5': `👚 *VESTUÁRIO PARA VISITA DE FINAL DE SEMANA*\n\n
✅ *PERMITIDO:*\n
• Uso de camisetas com manga, podendo ser curta ou longa, *exceto* nas cores azul marinho, branca, cáqui/marrom e preta;\n
• Uso de calça de moletom ou legging, sem botões metálicos, sem zíper e sem estampas, *exceto* nas cores azul marinho, branca, cáqui/marrom e preta;\n
• Às visitantes mulheres é possibilitado, ainda, o uso de saias com comprimento abaixo dos joelhos, do tipo “midi”;\n
• Uso de chinelos de dedo, de solado fino e tiras de borracha simples;\n
• Em dias de baixas temperaturas, o(a) visitante poderá ingressar no estabelecimento penal trajando meias e blusa de moletom, desde que esta última não possua capuz, forros, bolsos, botões metálicos, zíper, *exceto* nas cores azul marinho, branca, cáqui/marrom e preta;\n
• Fica assegurado ao visitante LGBTQIA+ o uso de peças de vestuário, seguindo as regras, conforme sua identidade de gênero.\n\n
🚫 *PROIBIDO:*\n
• Uso de roupas, inclusive peças íntimas, que contenham detalhes em metal, alças removíveis, aros de metal ou plástico/silicone, cadarços ou qualquer material que possa acionar os pórticos de detecção de metal ou representar risco à segurança;\n
• Uso de roupas sobrepostas, exceto em dias de baixa temperatura;\n
• Uso de luvas, meias-calças, capuz, boné, chapéu, touca e quaisquer outros tipos de cobertura;\n
• Troca ou empréstimo de roupas e/ou pertences com pessoas privadas de liberdade;\n
• Prendedores de cabelo em metal ou com partes metálicas;\n
• Tiaras e arcos, tranças ou qualquer outra forma de prendê-los;\n
• Apliques capilares ou quaisquer outros meios que impossibilitem ou dificultem a inspeção mecânica e visual de segurança;\n
• Joias, bijuterias, brincos, óculos escuros, relógios, smartwatch, cintos e piercings;\n
• Chaves e chaveiros;\n
• Dispositivos eletrônicos de qualquer tipo, *exceto* quando utilizados por motivo de saúde mediante apresentação de atestado, laudo médico, exames laboratoriais ou outros meios. Nesse caso, a visita será realizada em parlatório ou outro espaço próprio;\n
• Portar dinheiro, cheque, cartões bancários;\n
• Uso de roupas transparentes, curtas ou decotadas.`,

    
'6': `🍽️ *ALIMENTOS PERMITIDOS NA VISITAÇÃO*  

*Prato principal*  
Frios fatiados, pães de forma, salsicha ou linguiça (fatiadas ou moídas), carne fatiada, desfiada ou moída, massa (tipos: gravatinha, espaguete, fettuccine ou parafuso), feijão, lentilha, grão de bico, ervilha, soja e arroz branco.  

Leve em dois recipientes transparentes.  
O tamanho de cada um deve ser de no máximo *11 cm de altura x 28 cm de comprimento x 15 cm de largura*.  

Não esqueça! Cada recipiente pode conter até *dois* dos itens acima.  
❌ Não pode: maionese, caroços, ossos, recheios, farinhas diversas e camadas.  

*Saladas*  
Cenoura, brócolis, couve-flor, berinjela, ervilha, pepino e tomate (sempre fatiados, desfolhados ou ralados).  

Leve em um recipiente transparente medindo até *7 cm de altura x 21 cm de comprimento x 15 cm de largura*.  
❌ Não pode: caroço, recheio, mistura de maionese ou outros molhos perecíveis.  

*Sobremesa*  
Leve em um recipiente transparente medindo até *7 cm de altura x 21 cm de comprimento x 15 cm de largura*.  

✅ Pode: doce caseiro (pudim, manjar, bolo simples sem recheio, brigadeiro sem granulado, mousse), doce industrializado (paçoca, maria mole, doce de leite, chocolate em barra, bolo industrializado lacrado), frutas da estação, bolachas e biscoitos industrializados.  

⚠️ Não esqueça: alimentos industrializados devem estar lacrados e dentro dos recipientes especificados. O que não for industrializado deve estar fatiado.  
❌ Não pode: nada com calda, camadas ou recheio. Não é permitido caroço.  
Cada recipiente deve conter apenas *um* dos itens permitidos.  

*Bebida*  
Água ou refrigerante: três garrafas de até dois litros, sem estar congelado e com lacre original.  

*Cigarro*  
Até dois maços com 20 cigarros ou 100 g de fumo e dois pacotes de palha.  
Mantenha o selo original do cigarro e, para fumo e palha, a embalagem original da fábrica.  

*Bebês*  
Até seis anos podem estar acompanhados de leite ou leite em pó hidratados, em duas mamadeiras ou recipientes semelhantes transparentes de até 250 ml (cada).  
❌ Não pode: nada pastoso, congelado ou alimento em pedaços. O alimento deve ser consumido apenas pela criança.  

⚠️ É permitida a entrada de suco ou iogurte industrializado em recipiente transparente de 200 ml.  
Criança com doença crônica ou portadora de necessidades especiais pode levar o alimento necessário à sua condição de saúde.  

🔗 Saiba mais: https://www1.sap.sp.gov.br/visitantes-alimentos-produtos-unidades.html`,

    
'7': `💊 *SAÚDE - ENTREGA DE MEDICAMENTOS*  

Medicamentos devem ser entregues na portaria da unidade, acompanhados de *receita médica válida*.  

❌ Não são permitidos medicamentos controlados sem autorização prévia.  

⚠️ A entrega deve ser feita *na mesma data de entrega do jumbo* referente ao pavilhão em que o preso está.`,

    
'8': `⚖️ *ADVOGADOS (A)*  

Para agendar entrevista por *teleatendimento* com o reeducando, envie:  
- Nome completo  
- Matrícula do detento  

para o email dcsd@pc.sap.gov.br.  

Será encaminhado posteriormente o link, data e horário.  

📍 *Atendimentos presenciais*: das 09h às 16h.`,

    
'9': `👮 *OFICIAL DE JUSTIÇA*  

📍 *Atendimentos Presenciais*  
Para solicitações, entrar em contato com o Setor de Supervisão, através do telefone: (11) 2221-9444.  

💻 *Atendimentos Virtuais (TEAMs)*  
As solicitações devem ser endereçadas para o e-mail: dcsd@pc.sp.gov.br.  

📌 *Informações obrigatórias no e-mail*:  
- Nome completo do detento e matrícula;  
- Caso não saiba a matrícula, informar outro dado (ex.: RG) para identificação;  
- Anexar os documentos a serem assinados.  

🕒 *Horário de atendimento*:  
Segunda à Sexta: 8h30 às 11h00 e 13h00 às 15h00.  

⚠️ *Atenção*:  
As solicitações de atendimento virtual serão respondidas com o convite e link de acesso, de acordo com a disponibilidade da agenda desta U.P..  
Evite o reenvio de e-mails, pois são conferidos por ordem de chegada. Quando o mesmo remetente reenviar a mensagem, nosso sistema mescla os e-mails e ele volta para o fim da lista de espera.`,

    
'10': `🤝 *ASSISTÊNCIA SOCIAL*  

📄 *Documento Auxílio Reclusão*  

📌 *Certidão INSS - Solicitação de Certidão de Permanência Carcerária*  
A Certidão de Permanência Carcerária é documento comprobatório da prisão do preso, necessário para instruir pedido de Auxílio Reclusão.  
A Secretaria da Administração Penitenciária **não** é responsável pelo pagamento ou autorização do auxílio — essa competência é do INSS. Qualquer negativa deve ser tratada diretamente com o INSS.  

📥 Solicitação: enviar para o e-mail **saude@pcapital.sap.sp.gov.br**, anexando:  
- Comprovante da 1ª folha da carteira profissional **e** do último registro ou holerite;  
- Nome completo do reeducando;  
- Matrícula do reeducando.  

🔗 Mais informações: [www.reintegracaosocial.sp.gov.br](http://www.reintegracaosocial.sp.gov.br/)  

---

🍼 *Registro de Nascimento - Reconhecimento de Paternidade (recém-nascido)*  
Enviar e-mail para **saude@pcapital.sap.sp.gov.br** para agendar e levar cópia simples dos seguintes documentos:  
- Declaração de nascido vivo (folha amarela);  
- RG da mãe;  
- RG ou Certidão de Nascimento do reeducando;  
- Nome que a criança irá receber;  
- Nome e matrícula do reeducando.  

Após análise, será confeccionada a declaração para levar ao cartório. O documento deverá ser retirado na unidade.  

---

🍼 *Reconhecimento de Paternidade - Criança já registrada apenas pela mãe*  
Enviar e-mail para **saude@pcapital.sap.sp.gov.br** e levar cópia simples de:  
- Certidão de nascimento da criança;  
- RG da mãe;  
- RG do pai ou Certidão de Nascimento;  
- Nome que a criança passará a ter;  
- Nome e matrícula do reeducando.  

---

⚰️ *Óbitos Familiares*  
Enviar para o e-mail da unidade **pcapital@sp.gov.br**:  
- Certidão ou declaração de óbito;  
- Data, local e horário do velório e sepultamento;  
- Telefone da funerária responsável.  

Para informar o reeducando, também será necessário enviar para **saude@pcapital.sap.sp.gov.br** a certidão ou declaração de óbito.  

📜 Conforme o art. 120 da Lei nº 7.210/1984, poderá haver permissão para saída mediante escolta em caso de falecimento de cônjuge, companheira(o), ascendente, descendente ou irmão, com confirmação da Polícia Penal ou determinação judicial.`,

    
'11': `💰 *PECÚLIO*  

📜 *Resolução SAP 56, de 02 de junho de 2022*  

**Artigo 4º** - Para movimentação de valores do numerário da pessoa privada de liberdade, observar:  
1️⃣ Será permitido apenas **01 depósito mensal** para cada detento.  
2️⃣ Os valores recebidos devem respeitar o **saldo disponível**, cujo limite é **1 salário mínimo vigente**; valores excedentes serão devolvidos.  
3️⃣ Somente visitantes **cadastrados e ativos**, maiores de 16 anos, podem enviar ou receber valores via **PIX**.  
4️⃣ Apenas conta de **pessoa física** do visitante cadastrado poderá ser utilizada para movimentação.  
5️⃣ A transferência deve ser identificada com **nome e matrícula** do beneficiário no campo “descrição”.  

**Artigo 5º** - Caso a movimentação seja realizada em desacordo com as regras, o estabelecimento prisional fará a devolução do PIX em **até 1 dia útil**.  
⚠️ Despesas decorrentes da restituição serão debitadas do valor da transação.  
❗ Se o visitante não seguir as regras, o PIX será devolvido.  

---

💡 *Como receber PIX*  
- O detento deve preencher o **documento de autorização** e enviar ao setor de pecúlio.  
- O visitante que receberá o PIX deve enviar **e-mail com os dados da chave PIX** para: **pix@pcapital.sap.sp.gov.br**  

💡 *Como enviar PIX*  
- O familiar que enviar valores via PIX deve informar no campo de observação do banco: **nome e matrícula do preso**.  
- Para confirmação, enviar e-mail com os dados da chave PIX para: **pix@pcapital.sap.sp.gov.br**  

✅ Preferencialmente, encaminhar o **comprovante de transferência** para o mesmo e-mail: **pix@pcapital.sap.sp.gov.br**`,

    
'12': `⏳ *SAÍDA TEMPORÁRIA*  

📌 *REQUISITOS EXIGIDOS AO SENTENCIADO*  

1️⃣ Sentenciado classificado em **Regime Semiaberto**  
2️⃣ **Bom comportamento carcerário**  
3️⃣ Cumprimento mínimo da pena:  
   - 1/6 para primários  
   - 1/4 para reincidentes  
4️⃣ **Autorização do Juízo competente**  
5️⃣ Possuir recursos financeiros na **conta Pecúlio** até 15 dias antes da saída, para custear passagem de ida e volta ou a família trazer/ir buscar o detento. Os dados do veículo devem ser informados no **termo de anuência** fornecido pela unidade  
6️⃣ Os requisitos devem ser atendidos **15 dias antes** da saída, exceto o comportamento, que deve ser mantido até a data da saída  

📄 *Envio de documentos*  
- O detento deve estar **cadastrado e ativo no Rol de Visitas** da unidade  
- Enviar **comprovante de endereço** e demais documentos, informando:  
  • Nome completo do remetente  
  • RG do remetente  
  • Nome completo do detento  
  • Número da matrícula  

📧 Enviar para: **cimic@pcapital.sap.sp.gov.br**`,

    
'13': `❤️ *APROXIMAÇÃO FAMILIAR*  

📌 *O que é*  
Pedidos de transferência por aproximação familiar devem ser feitos por escrito e enviados às Coordenadorias Regionais de Unidades Prisionais ou entregues na unidade prisional em que o preso se encontra.  
Podem ser feitos pelo familiar, advogado ou pelo próprio detento.  

📄 *Modelo de Pedido*:  
http://www.sap.sp.gov.br/download_files/pdf_files/modelo_aproximacao-familiar.pdf  

📌 *Requisitos da transferência*:  
- Cumprimento de 1/6 da pena  
- Não ter falta disciplinar recente  
- Não possuir envolvimento em organização criminosa  
- Estar há pelo menos 12 meses em unidade prisional da SAP  
- Pedido deve ser acompanhado de **comprovante de residência dos familiares cadastrados no rol de visitas**, comprovando a distância entre a residência e a unidade prisional solicitada  

👥 *Público*:  
Familiar da pessoa presa  

📌 *Como fazer*:  
- Preencher o pedido conforme o modelo:  
  http://www.sap.sp.gov.br/download_files/pdf_files/modelo_aproximacao-familiar.pdf  
- Juntar comprovante de residência dos familiares  
- Entregar o pedido na unidade prisional ou na Coordenadoria Regional correspondente  

💰 *Custo*:  
Gratuito  

⏳ *Prazo*:  
- Atendimento inicial: até 30 minutos  
- Conclusão do processo: até 1 ano  

📌 *Legislação*:  
Resolução SAP 144, de 29-06-2010  
Mais informações: http://www.sap.sp.gov.br/download_files/pdf_files/resolucoes/Res%20SAP%20144%20de%202010.pdf  

📧 *Envio da solicitação*:  
supervisao@pc.sap.gov.br  
- Incluir todas as informações da pessoa presa e do solicitante`

    
'14': `📞 *CONTATO*  

🏢 *Penitenciária da Capital - RSA*  
Endereço: Av. Zaki Narchi, 1369, Carandiru  
CEP: 02029-001 – São Paulo – SP  

📧 *E-mails*: pcapital@sp.gov.br | pcapital@pc.sap.sp.gov.br  
📱 *Telefone*: (11) 2221-9444`

    
    '15': `📝 *ELOGIOS OU RECLAMAÇÕES*  
Envie sua mensagem e será encaminhada para a ouvidoria da unidade.  
Agradecemos seu feedback para melhoria contínua.`
};

client.on('qr', (qr) => {
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('Cliente WhatsApp pronto!');
});

client.on('message', async (msg) => {
    const chat = await msg.getChat();
    logMensagem('RECEBIDA', chat.id._serialized, msg.body);

    // Se o usuário estiver no menu principal
    if (!menuAtual[chat.id._serialized]) {
        await enviarMenuPrincipal(chat);
        return;
    }

    const opcao = msg.body.trim();
    if (respostasMenu[opcao]) {
        await enviarMensagem(chat, respostasMenu[opcao]);
        await enviarMenuPrincipal(chat);
    } else {
        await enviarMensagem(chat, '❌ Opção inválida. Por favor, digite um número do menu.');
        await enviarMenuPrincipal(chat);
    }
});

client.initialize();