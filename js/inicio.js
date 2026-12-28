import { criar, criarBotao, escrever } from './texto.js';
import { extrairPrompt, montarLinksCompartilhamento, montarListaJson } from './carregador.js';
import { ehLista, validarEntrada } from './regras.js';

const MODELO_PEDIDO = 'Turma de 1º semestre, 1h30 de aula. Já viram querySelector e textContent; o foco hoje é eventos e if. Quero etapas curtas e incrementais, separando explicação de prática. Segue o exercício:';

/**
 * Monta a tela inicial do CapiJs com três abas claras:
 * - **Conhecer**: apresentação didática do projeto no tom da Capi (o que é, para quem é e como funciona).
 * - **Sou aluno**: interface limpa para abrir um exercício/lista `.json` ou testar um exemplo pronto.
 * - **Sou professor**: assistente guiado em 4 passos (preparar, gerar com IA, conferir soluções e montar/compartilhar listas).
 *
 * @param {{
 *   conteudo: HTMLElement,
 *   falar: (texto: string, humor?: string) => void,
 *   abrirDeTexto: (texto: string, opcoes: { conferir?: boolean, mostrarErro: (lista: string[], aviso?: string) => void }) => Promise<void>,
 *   buscarTexto: (url: string) => Promise<string>,
 *   modoInicial?: 'inicio' | 'aluno' | 'professor',
 *   aoTrocarModo?: (modo: 'inicio' | 'aluno' | 'professor') => void,
 *   aoAbrirLivre?: () => void
 * }} opcoes
 */
export async function montarInicio({
    conteudo,
    acoes,
    falar,
    abrirDeTexto,
    buscarTexto,
    modoInicial = 'inicio',
    aoTrocarModo,
    aoAbrirLivre
}) {
    const seletor = criar('div', 'seletor-perfil');
    seletor.setAttribute('role', 'tablist');
    seletor.setAttribute('aria-label', 'Escolha como explorar o CapiJs');

    const criarAba = (id, painelId, titulo, subtitulo) => {
        const botao = criar('button', 'aba-perfil');
        botao.type = 'button';
        botao.id = id;
        botao.setAttribute('role', 'tab');
        botao.setAttribute('aria-controls', painelId);
        botao.append(criar('strong', '', titulo), criar('span', '', subtitulo));
        return botao;
    };

    const abaInicio = criarAba('aba-inicio', 'painel-inicio', 'Conhecer', 'O que é o CapiJs');
    const abaAluno = criarAba('aba-aluno', 'painel-aluno', 'Sou aluno', 'Abrir exercício ou lista');
    const abaProfessor = criarAba('aba-professor', 'painel-professor', 'Sou professor', 'Criar com IA e listas');
    seletor.append(abaInicio, abaAluno, abaProfessor);

    const painelInicio = criar('section', 'fluxo-inicio');
    painelInicio.id = 'painel-inicio';
    painelInicio.setAttribute('role', 'tabpanel');
    painelInicio.setAttribute('aria-labelledby', 'aba-inicio');

    const painelAluno = criar('section', 'fluxo-aluno');
    painelAluno.id = 'painel-aluno';
    painelAluno.setAttribute('role', 'tabpanel');
    painelAluno.setAttribute('aria-labelledby', 'aba-aluno');

    const painelProfessor = criar('section', 'fluxo-professor');
    painelProfessor.id = 'painel-professor';
    painelProfessor.setAttribute('role', 'tabpanel');
    painelProfessor.setAttribute('aria-labelledby', 'aba-professor');

    const carregadorAluno = criarCarregadorAluno({ falar, abrirDeTexto, buscarTexto, aoAbrirLivre });
    painelAluno.append(carregadorAluno);

    const assistente = criarAssistenteProfessor({ falar, buscarTexto, abrirDeTexto });
    painelProfessor.append(assistente.elemento);

    const modos = [
        { chave: 'inicio', aba: abaInicio, painel: painelInicio },
        { chave: 'aluno', aba: abaAluno, painel: painelAluno },
        { chave: 'professor', aba: abaProfessor, painel: painelProfessor }
    ];

    const aplicarModo = (modo, { focar = false, rolar = false } = {}) => {
        const alvo = modos.find(item => item.chave === modo) ?? modos[0];
        modos.forEach(({ chave, aba, painel }) => {
            const ativo = chave === alvo.chave;
            aba.setAttribute('aria-selected', String(ativo));
            aba.tabIndex = ativo ? 0 : -1;
            painel.hidden = !ativo;
        });
        aoTrocarModo?.(alvo.chave);
        if (alvo.chave === 'professor') {
            assistente.falarAtual();
        } else if (alvo.chave === 'aluno') {
            falar('Oi! Envie o arquivo do exercício (ou da lista) aqui embaixo para começar — ou experimente um exemplo pronto.');
        } else {
            falar('Oi! Eu sou a Capi. O CapiJs transforma exercícios de programação em aulas guiadas passo a passo, direto no navegador — sem instalar nada e sem criar conta.');
        }
        if (focar) alvo.aba.focus();
        if (rolar) document.querySelector('#rolagem')?.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const apresentacao = criarPainelApresentacao({
        irParaModo: modo => aplicarModo(modo, { rolar: true }),
        aoAbrirLivre
    });
    painelInicio.append(apresentacao.elemento);

    modos.forEach(({ chave, aba }) => {
        aba.addEventListener('click', () => aplicarModo(chave));
    });
    seletor.addEventListener('keydown', evento => {
        if (evento.key !== 'ArrowRight' && evento.key !== 'ArrowLeft') return;
        evento.preventDefault();
        const atual = modos.findIndex(({ aba }) => aba.getAttribute('aria-selected') === 'true');
        const passo = evento.key === 'ArrowRight' ? 1 : -1;
        const proximo = (atual + passo + modos.length) % modos.length;
        aplicarModo(modos[proximo].chave, { focar: true });
    });

    const rodape = criarRodape();

    conteudo.append(seletor, painelInicio, painelAluno, painelProfessor);
    (acoes ?? conteudo).append(rodape);
    aplicarModo(modoInicial);

    const catalogo = await buscarCatalogo();
    if (catalogo.length) {
        apresentacao.preencherExemplos(catalogo);
        painelAluno.append(criarSecaoExemplos(catalogo, 'Quer ver como funciona antes de abrir o seu? Escolha um exemplo.'));
    }
}

/** Constrói a apresentação didática da aba **Conhecer**. */
function criarPainelApresentacao({ irParaModo, aoAbrirLivre }) {
    const elemento = criar('div', 'apresentacao');

    // Para quem é (dois caminhos claros).
    const perfis = criar('div', 'grade-perfis');
    const criarCartaoPerfil = (titulo, texto, rotuloBotao, classeBotao, aoClicar) => {
        const cartao = criar('article', 'cartao-perfil');
        cartao.append(
            criar('h3', '', titulo),
            escrever(criar('p'), texto),
            criarBotao(rotuloBotao, classeBotao, aoClicar)
        );
        return cartao;
    };
    perfis.append(
        criarCartaoPerfil(
            'Para alunos',
            'Pratique no seu ritmo, sem medo de travar. Cada exercício vira etapas curtas, com prévia na hora, console e dicas aos poucos.',
            'Abrir um exercício →',
            'botao principal',
            () => irParaModo('aluno')
        ),
        criarCartaoPerfil(
            'Para professores',
            'Transforme seus exercícios de JS, HTML ou CSS em tutoriais guiados com IA, confira as soluções antes da aula e compartilhe em arquivo único ou no Moodle.',
            'Montar meus tutoriais →',
            'botao',
            () => irParaModo('professor')
        )
    );

    // Por que funciona pedagogicamente.
    const secaoPilares = criar('section', 'secao-landing');
    secaoPilares.append(criar('h2', '', 'Por que aprender assim funciona melhor?'));
    const gradePilares = criar('div', 'grade-pilares');
    [
        ['Conceito primeiro, código depois', 'Antes de digitar, você vê animações linha a linha, responde quizzes rápidos e monta quebra-cabeças.'],
        ['Um passo pequeno por vez', 'Nada de tela em branco assustadora: cada etapa pede poucas linhas novas e mostra o resultado na hora.'],
        ['Veja o código por dentro', 'Prévia ao vivo em HTML e CSS, console integrado, painel de variáveis e passo a passo com pontos de parada em JS.'],
        ['Ajuda na medida certa', 'Quando algo dá erro, eu explico em português onde olhar e libero dicas graduais sem estragar a descoberta.']
    ].forEach(([titulo, texto], i) => {
        const pilar = criar('article', 'pilar');
        const topo = criar('div', 'pilar-topo');
        topo.append(criar('span', 'pilar-num', String(i + 1)), criar('h3', '', titulo));
        pilar.append(topo, escrever(criar('p'), texto));
        gradePilares.append(pilar);
    });
    secaoPilares.append(gradePilares);

    // O que dá para fazer.
    const secaoRecursos = criar('section', 'secao-landing');
    const chips = criar('div', 'chips-recursos');
    [
        'JavaScript',
        'HTML',
        'CSS',
        'DOM e Eventos',
        'alert · prompt · console.log',
        'Passo a passo + Variáveis',
        'Listas de exercícios',
        'Moodle (iframe)',
        'Sem instalar · sem login'
    ].forEach(label => chips.append(criar('span', 'chip', label)));
    secaoRecursos.append(
        criar('h2', '', 'O que cabe no CapiJs'),
        chips,
        escrever(
            criar('p', 'nota-passo'),
            'Tudo roda **100% no navegador**, em ambiente isolado (ideal para laboratórios) e com progresso salvo no próprio computador.'
        ),
        criar('div', 'acoes-passo')
    );
    if (aoAbrirLivre) {
        secaoRecursos.lastElementChild.append(
            criarBotao('Testar no editor livre →', 'botao pequeno', aoAbrirLivre)
        );
    }

    const areaExemplos = criar('section', 'chamada-exemplo');
    areaExemplos.hidden = true;

    elemento.append(perfis, secaoPilares, secaoRecursos, areaExemplos);

    return {
        elemento,
        preencherExemplos(catalogo) {
            areaExemplos.hidden = false;
            areaExemplos.replaceChildren(
                criar('h2', '', 'Experimente agora em 1 clique'),
                criar('p', 'nota-passo', 'Quer sentir como é na prática? Abra um exemplo pronto e veja a Capi em ação.'),
                criarListaExemplos(catalogo)
            );
        }
    };
}

/** Cria a área de feedback reutilizável nos carregadores. */
function criarFeedback(falar) {
    const feedback = criar('div', 'feedback-carregador');
    feedback.setAttribute('role', 'status');
    const mostrarErro = (lista, aviso = 'Não consegui abrir esse JSON:') => {
        feedback.replaceChildren();
        feedback.append(criar('p', 'erro-titulo', aviso));
        if (lista?.length) {
            const ul = criar('ul', 'problemas');
            lista.forEach(item => ul.append(criar('li', '', item)));
            feedback.append(ul);
        }
        falar(aviso, 'pensando');
    };
    return { feedback, mostrarErro };
}

/** Lê um arquivo `.json` selecionado e encaminha para abertura/conferência. */
async function lerArquivoJson(arquivo, { feedback, mostrarErro, abrirDeTexto, conferir = false }) {
    if (!arquivo) return;
    feedback.replaceChildren();
    try {
        const texto = await arquivo.text();
        await abrirDeTexto(texto, { conferir, mostrarErro });
    } catch {
        mostrarErro(['Não consegui ler o arquivo selecionado.']);
    }
}

/** Copia texto para a área de transferência; retorna `true` se conseguiu. */
async function copiarTexto(texto) {
    try {
        if (!navigator.clipboard?.writeText) return false;
        await navigator.clipboard.writeText(texto);
        return true;
    } catch {
        return false;
    }
}

/** Fluxo enxuto do aluno: enviar arquivo, colar, montar tutor.json próprio ou escolher exemplo pronto. */
function criarCarregadorAluno({ falar, abrirDeTexto, buscarTexto, aoAbrirLivre }) {
    const carregador = criar('div', 'carregador carregador-aluno');
    const { feedback, mostrarErro } = criarFeedback(falar);

    const entradaArquivo = criar('input');
    entradaArquivo.type = 'file';
    entradaArquivo.accept = '.json,application/json';
    entradaArquivo.className = 'so-leitor';
    entradaArquivo.id = 'arquivo-json-aluno';

    const colarDaAreaDeTransferencia = async () => {
        feedback.replaceChildren();
        try {
            if (!navigator.clipboard?.readText) throw new Error('API indisponível');
            const texto = await navigator.clipboard.readText();
            if (!texto.trim()) {
                areaColar.open = true;
                campoJson.focus();
                campoJson.scrollIntoView({ block: 'center', behavior: 'smooth' });
                mostrarErro([], 'A área de transferência está vazia. Cole o JSON no campo abaixo.');
                return;
            }
            campoJson.value = texto;
            await abrirDeTexto(texto, { mostrarErro });
        } catch {
            areaColar.open = true;
            campoJson.focus();
            campoJson.scrollIntoView({ block: 'center', behavior: 'smooth' });
            mostrarErro([], 'Não foi possível ler a área de transferência automaticamente. Cole com Ctrl+V no campo abaixo.');
        }
    };

    const zonaArquivo = criar('div', 'zona-arquivo');
    const textoZona = criar('p', '', 'Arraste o arquivo .json da aula aqui ou escolha abaixo.');
    const botoesAcao = criar('div', 'acoes-carregador');
    const botaoUpload = criarBotao('Escolher arquivo .json', 'botao principal', () => entradaArquivo.click());
    const botaoColar = criarBotao('Colar da área de transferência', 'botao', colarDaAreaDeTransferencia);

    botoesAcao.append(botaoUpload, botaoColar);
    zonaArquivo.append(entradaArquivo, textoZona, botoesAcao);

    entradaArquivo.addEventListener('change', () => {
        lerArquivoJson(entradaArquivo.files?.[0], { feedback, mostrarErro, abrirDeTexto });
        entradaArquivo.value = '';
    });
    zonaArquivo.addEventListener('dragover', evento => {
        evento.preventDefault();
        zonaArquivo.classList.add('arrastando');
    });
    zonaArquivo.addEventListener('dragleave', () => zonaArquivo.classList.remove('arrastando'));
    zonaArquivo.addEventListener('drop', evento => {
        evento.preventDefault();
        zonaArquivo.classList.remove('arrastando');
        lerArquivoJson(evento.dataTransfer?.files?.[0], { feedback, mostrarErro, abrirDeTexto });
    });

    const areaColar = criar('details', 'colar-json');
    areaColar.append(criar('summary', '', 'Colar código JSON manualmente'));
    const campoJson = criar('textarea');
    campoJson.rows = 7;
    campoJson.placeholder = '{\n    "versao": 1,\n    ...\n}';
    campoJson.setAttribute('aria-label', 'Conteúdo JSON do exercício');
    const botoesColar = criar('div', 'acoes-carregador');
    botoesColar.append(criarBotao('Abrir exercício', 'botao principal', () => abrirDeTexto(campoJson.value, { mostrarErro })));
    areaColar.append(campoJson, botoesColar);

    const abrirCampoColar = () => {
        feedback.replaceChildren();
        areaColar.open = true;
        campoJson.focus();
        campoJson.scrollIntoView({ block: 'center', behavior: 'smooth' });
        falar('Cole aqui com Ctrl+V (ou Cmd+V) o bloco JSON que a IA devolveu (começa com `{`) e clique em **Abrir exercício**.');
    };

    const guiaAluno = criarGuiaAlunoJson({
        falar,
        buscarTexto,
        aoAbrirCampoColar: abrirCampoColar
    });

    carregador.append(zonaArquivo, areaColar, feedback, guiaAluno);
    if (aoAbrirLivre) {
        const cartaoLivre = criar('section', 'cartao-livre');
        cartaoLivre.append(
            criar('h3', '', 'Quer só praticar livremente?'),
            escrever(
                criar('p', 'nota-passo'),
                'Abra o editor sem precisar de arquivo: escreva **JS**, **HTML** ou **CSS** com execução passo a passo, painel de variáveis, console e dicas da Capi para erros.'
            ),
            criar('div', 'acoes-passo')
        );
        cartaoLivre.lastElementChild.append(criarBotao('Abrir editor livre →', 'botao', aoAbrirLivre));
        carregador.append(cartaoLivre);
    }
    return carregador;
}

const MODELO_PEDIDO_ALUNO = 'Estou estudando e quero praticar passo a passo, com explicações antes do código e dicas graduais. Segue o exercício que o professor publicou:';

/** Guia recolhível para o aluno transformar um exercício já publicado pelo professor em tutor.json. */
function criarGuiaAlunoJson({ falar, buscarTexto, aoAbrirCampoColar }) {
    const detalhes = criar('details', 'guia-aluno-json');
    detalhes.append(criar('summary', '', 'Seu professor só mandou o enunciado (PDF, link ou texto)? Monte seu tutor.json'));

    const passos = criar('ol', 'passos-aluno');

    const criarItem = (numero, titulo, ...corpo) => {
        const li = criar('li', 'passo-aluno');
        const num = criar('span', 'passo-aluno-num', String(numero));
        const conteudo = criar('div', 'passo-aluno-corpo');
        conteudo.append(criar('strong', '', titulo), ...corpo);
        li.append(num, conteudo);
        return li;
    };

    const retorno = criar('p', 'retorno-passo');
    retorno.setAttribute('role', 'status');

    const detalhesPrompt = criar('details', 'detalhe-passo');
    detalhesPrompt.hidden = true;
    detalhesPrompt.append(criar('summary', '', 'Copiar prompt manualmente'));
    const campoPrompt = criar('textarea');
    campoPrompt.readOnly = true;
    campoPrompt.rows = 7;
    campoPrompt.setAttribute('aria-label', 'Texto completo do prompt para a IA');
    detalhesPrompt.append(campoPrompt);

    let promptCarregado = '';
    const acoesPrompt = criar('div', 'acoes-passo');
    const botaoPrompt = criarBotao('Copiar prompt para a IA', 'botao principal pequeno', async () => {
        retorno.textContent = '';
        try {
            if (!promptCarregado) {
                promptCarregado = extrairPrompt(await buscarTexto('PROMPT.md'));
            }
            if (!promptCarregado) throw new Error('O arquivo PROMPT.md está vazio.');
            const copiou = await copiarTexto(promptCarregado);
            if (copiou) {
                botaoPrompt.textContent = '✓ Prompt copiado!';
                retorno.textContent = 'Agora abra o ChatGPT, Claude ou Gemini, cole o prompt e envie junto com o exercício do professor.';
                falar('Prompt copiado! Agora vá para sua IA, cole esse prompt junto com o enunciado e traga o JSON que ela responder.', 'feliz');
            } else {
                campoPrompt.value = promptCarregado;
                detalhesPrompt.hidden = false;
                detalhesPrompt.open = true;
                campoPrompt.focus();
                campoPrompt.select();
                retorno.textContent = 'Selecione e copie com Ctrl+C (ou Cmd+C) no campo abaixo.';
                falar('Não consegui copiar direto. Deixei o prompt selecionado ali embaixo.', 'pensando');
            }
        } catch (erro) {
            retorno.textContent = `Não consegui carregar o prompt (${erro.message}).`;
            falar('Não consegui abrir o prompt agora. Você pode abrir o arquivo PROMPT.md direto.', 'pensando');
        }
    });
    acoesPrompt.append(botaoPrompt);

    const caixaExemplo = criar('div', 'caixa-exemplo');
    const topoExemplo = criar('div', 'caixa-link-topo');
    topoExemplo.append(
        criar('strong', '', 'Exemplo de mensagem (opcional)'),
        criarBotao('Copiar exemplo', 'botao pequeno discreto', async () => {
            const copiou = await copiarTexto(MODELO_PEDIDO_ALUNO);
            retorno.textContent = copiou ? 'Exemplo de mensagem copiado!' : 'Copie o texto do exemplo abaixo.';
        })
    );
    caixaExemplo.append(topoExemplo, escrever(criar('p', 'modelo-pedido'), MODELO_PEDIDO_ALUNO));

    passos.append(
        criarItem(
            1,
            'Copie o prompt pronto',
            escrever(criar('p', 'nota-passo'), 'Ele ensina a IA a montar um exercício passo a passo no formato do CapiJs.'),
            acoesPrompt,
            retorno,
            detalhesPrompt
        ),
        criarItem(
            2,
            'Envie na sua IA junto com o exercício do professor',
            escrever(criar('p', 'nota-passo'), 'Abra o ChatGPT, Claude, Gemini ou Copilot, cole o prompt e anexe/cole o **PDF**, **link** ou **texto** do exercício (JS, HTML ou CSS).'),
            caixaExemplo
        ),
        criarItem(
            3,
            'Volte aqui com o JSON gerado pela IA',
            escrever(criar('p', 'nota-passo'), 'Na resposta da IA, copie o bloco que começa com `{` e termina com `}`. Depois cole no campo de JSON para começar com a Capi.'),
            criar('div', 'acoes-passo')
        )
    );
    passos.lastElementChild.querySelector('.acoes-passo').append(
        criarBotao('Ir para o campo de colar JSON', 'botao pequeno', aoAbrirCampoColar)
    );

    detalhes.append(passos);
    return detalhes;
}

/** Assistente guiado em 4 passos (um passo focado por vez) para o professor. */
function criarAssistenteProfessor({ falar, buscarTexto, abrirDeTexto }) {
    const FALAS = [
        'Passo 1: escolha um exercício de JS, HTML ou CSS e separe o enunciado com o contexto da turma.',
        'Passo 2: copie o prompt pronto e cole no seu agente de IA junto com o exercício.',
        'Passo 3: envie o `tutor.json` gerado para conferir se todas as soluções funcionam.',
        'Passo 4: monte um arquivo único da lista (sem GitHub) ou gere o link e o iframe do Moodle.'
    ];
    const ROTULOS = ['Preparar', 'Prompt IA', 'Conferir', 'Entregar'];

    let atual = 0;
    const visitados = new Set([0]);
    const concluidos = new Set();

    const elemento = criar('div', 'assistente-professor');
    const trilha = criar('ol', 'trilha-professor');
    const botoesTrilha = ROTULOS.map((rotulo, i) => {
        const li = criar('li');
        const botao = criar('button', 'passo-trilha');
        botao.type = 'button';
        const numero = criar('span', 'passo-trilha-num', String(i + 1));
        const nome = criar('span', 'passo-trilha-nome', rotulo);
        botao.append(numero, nome);
        botao.addEventListener('click', () => irPara(i, { rolar: true }));
        li.append(botao);
        trilha.append(li);
        return { botao, numero };
    });

    const marcarConcluido = indice => {
        concluidos.add(indice);
        atualizarTrilha();
    };

    const atualizarTrilha = () => {
        botoesTrilha.forEach(({ botao, numero }, i) => {
            const ativo = i === atual;
            const feito = concluidos.has(i) || (visitados.has(i) && i < atual);
            botao.classList.toggle('ativo', ativo);
            botao.classList.toggle('feito', feito && !ativo);
            botao.setAttribute('aria-current', ativo ? 'step' : 'false');
            numero.textContent = feito && !ativo ? '✓' : String(i + 1);
        });
    };

    const irPara = (indice, { rolar = false } = {}) => {
        if (indice > atual) concluidos.add(atual);
        atual = indice;
        visitados.add(indice);
        cartoes.forEach((cartao, i) => { cartao.hidden = i !== atual; });
        atualizarTrilha();
        falar(FALAS[atual]);
        if (rolar) {
            document.querySelector('#rolagem')?.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const cartoes = [
        criarPasso1({ aoAvancar: () => irPara(1, { rolar: true }) }),
        criarPasso2({
            falar,
            buscarTexto,
            aoCopiado: () => marcarConcluido(1),
            aoVoltar: () => irPara(0, { rolar: true }),
            aoAvancar: () => irPara(2, { rolar: true })
        }),
        criarPasso3({
            falar,
            abrirDeTexto,
            aoVoltar: () => irPara(1, { rolar: true }),
            aoAvancar: () => irPara(3, { rolar: true })
        }),
        criarPasso4({
            falar,
            abrirDeTexto,
            aoVoltar: () => irPara(2, { rolar: true })
        })
    ];

    cartoes.forEach((cartao, i) => { cartao.hidden = i !== 0; });
    atualizarTrilha();
    elemento.append(trilha, ...cartoes);

    return {
        elemento,
        falarAtual: () => falar(FALAS[atual])
    };
}

/** Cria o cartão focado de um passo do assistente do professor. */
function criarCartaoPasso({ numero, total = 4, titulo, resumo, corpo, rodape }) {
    const cartao = criar('section', 'cartao-passo');
    const cabecalho = criar('header', 'cartao-passo-topo');
    cabecalho.append(
        criar('p', 'cartao-passo-etapa', `Passo ${numero} de ${total}`),
        criar('h3', '', titulo),
        escrever(criar('p', 'passo-resumo'), resumo)
    );
    const miolo = criar('div', 'passo-corpo');
    miolo.append(...corpo);
    const barra = criar('footer', 'rodape-passo');
    barra.append(...rodape);
    cartao.append(cabecalho, miolo, barra);
    return cartao;
}

/** Passo 1: preparar o exercício em dois mini-cartões visuais. */
function criarPasso1({ aoAvancar }) {
    const grade = criar('div', 'grade-dicas');

    const cardBom = criar('div', 'dica-card bom');
    const listaBom = criar('ul', 'lista-guia');
    [
        '**JS** (DOM, eventos, `alert`, `prompt`, `console.log`), **HTML** e **CSS**.',
        'Aceita **PDF**, **link**, **texto/código** ou **pasta local**.'
    ].forEach(item => listaBom.append(escrever(criar('li'), item)));
    cardBom.append(criar('strong', '', 'Funciona direto'), listaBom);

    const cardAtencao = criar('div', 'dica-card atencao');
    const listaAtencao = criar('ul', 'lista-guia');
    [
        '`fetch`, **PHP**, **banco de dados** e `import`/`export`.',
        'Se o exercício usar algum deles, simplifique antes.'
    ].forEach(item => listaAtencao.append(escrever(criar('li'), item)));
    cardAtencao.append(criar('strong', '', 'Simplifique antes'), listaAtencao);

    grade.append(cardBom, cardAtencao);

    const notaContexto = escrever(
        criar('p', 'nota-passo'),
        'Dica: anote também o **contexto da turma** (semestre, tempo de aula e o que os alunos já sabem) para enviar junto ao prompt.'
    );

    return criarCartaoPasso({
        numero: 1,
        titulo: 'Prepare o exercício',
        resumo: 'Separe o enunciado ou o código da atividade antes de abrir seu agente de IA.',
        corpo: [grade, notaContexto],
        rodape: [
            criar('span'),
            criarBotao('Próximo: Copiar prompt →', 'botao principal', aoAvancar)
        ]
    });
}

/** Passo 2: copiar o PROMPT.md e exemplo de mensagem visível. */
function criarPasso2({ falar, buscarTexto, aoCopiado, aoVoltar, aoAvancar }) {
    const acoes = criar('div', 'acoes-passo');
    const retorno = criar('p', 'retorno-passo');
    retorno.setAttribute('role', 'status');

    const detalhesPrompt = criar('details', 'detalhe-passo');
    detalhesPrompt.hidden = true;
    detalhesPrompt.append(criar('summary', '', 'Copiar prompt manualmente'));
    const campoPrompt = criar('textarea');
    campoPrompt.readOnly = true;
    campoPrompt.rows = 8;
    campoPrompt.setAttribute('aria-label', 'Texto completo do prompt para o agente');
    detalhesPrompt.append(campoPrompt);

    let promptCarregado = '';
    const botaoCopiar = criarBotao('Copiar prompt para o agente', 'botao principal', async () => {
        retorno.textContent = '';
        try {
            if (!promptCarregado) {
                const bruto = await buscarTexto('PROMPT.md');
                promptCarregado = extrairPrompt(bruto);
            }
            if (!promptCarregado) throw new Error('O arquivo PROMPT.md está vazio.');
            const copiou = await copiarTexto(promptCarregado);
            if (copiou) {
                aoCopiado?.();
                retorno.textContent = 'Prompt copiado! Cole no seu agente de IA junto com o exercício.';
                falar('Prompt copiado! Agora cole no seu agente de IA junto com o exercício e o contexto da turma.', 'feliz');
            } else {
                campoPrompt.value = promptCarregado;
                detalhesPrompt.hidden = false;
                detalhesPrompt.open = true;
                campoPrompt.focus();
                campoPrompt.select();
                retorno.textContent = 'Selecione e copie com Ctrl+C (ou Cmd+C) no campo abaixo.';
                falar('Não consegui copiar direto. Deixei o prompt selecionado ali embaixo para você copiar.', 'pensando');
            }
        } catch (erro) {
            retorno.textContent = `Não consegui carregar PROMPT.md (${erro.message}).`;
            falar('Não consegui abrir o PROMPT.md agora. Você pode abrir o arquivo pelo link ao lado.', 'pensando');
        }
    });

    const linkPrompt = criar('a', 'botao pequeno', 'Ver PROMPT.md');
    linkPrompt.href = 'PROMPT.md';
    linkPrompt.target = '_blank';
    linkPrompt.rel = 'noopener';

    const linkFormato = criar('a', 'botao pequeno discreto', 'Ver FORMATO.md');
    linkFormato.href = 'FORMATO.md';
    linkFormato.target = '_blank';
    linkFormato.rel = 'noopener';

    acoes.append(botaoCopiar, linkPrompt, linkFormato);

    const exemploMensagem = criar('div', 'caixa-exemplo');
    const topoExemplo = criar('div', 'caixa-link-topo');
    topoExemplo.append(
        criar('strong', '', 'Exemplo de mensagem para enviar junto'),
        criarBotao('Copiar exemplo', 'botao pequeno', async () => {
            const copiou = await copiarTexto(MODELO_PEDIDO);
            retorno.textContent = copiou ? 'Exemplo de mensagem copiado!' : 'Selecione o texto acima para copiar.';
        })
    );
    exemploMensagem.append(topoExemplo, escrever(criar('p', 'modelo-pedido'), MODELO_PEDIDO));

    return criarCartaoPasso({
        numero: 2,
        titulo: 'Gere o tutor.json com um agente de IA',
        resumo: 'Copie o prompt pronto e cole no ChatGPT, Claude, Gemini ou Copilot junto com o exercício.',
        corpo: [acoes, retorno, detalhesPrompt, exemploMensagem],
        rodape: [
            criarBotao('← Voltar', 'botao discreto', aoVoltar),
            criarBotao('Já tenho o JSON: Conferir →', 'botao principal', aoAvancar)
        ]
    });
}

/** Passo 3 (professor): conferir todas as soluções direto pelo arquivo ou abrir como aluno. */
function criarPasso3({ falar, abrirDeTexto, aoVoltar, aoAvancar }) {
    const carregador = criar('div', 'carregador');
    const { feedback, mostrarErro } = criarFeedback(falar);

    const entradaConferir = criar('input');
    entradaConferir.type = 'file';
    entradaConferir.accept = '.json,application/json';
    entradaConferir.className = 'so-leitor';
    entradaConferir.id = 'arquivo-json-prof-conferir';

    const entradaAbrir = criar('input');
    entradaAbrir.type = 'file';
    entradaAbrir.accept = '.json,application/json';
    entradaAbrir.className = 'so-leitor';
    entradaAbrir.id = 'arquivo-json-prof-abrir';

    const zonaArquivo = criar('div', 'zona-arquivo');
    const textoZona = escrever(criar('p'), 'Arraste o `tutor.json` (ou lista) aqui ou escolha uma ação abaixo.');
    const botoesAcao = criar('div', 'acoes-carregador');
    const botaoConferirArquivo = criarBotao('Conferir arquivo .json', 'botao principal', () => entradaConferir.click());
    const botaoAbrirArquivo = criarBotao('Abrir como aluno', 'botao', () => entradaAbrir.click());
    const botaoColar = criarBotao('Colar da área de transferência', 'botao pequeno discreto', async () => {
        feedback.replaceChildren();
        try {
            if (!navigator.clipboard?.readText) throw new Error('API indisponível');
            const texto = await navigator.clipboard.readText();
            if (!texto.trim()) {
                areaColar.open = true;
                campoJson.focus();
                mostrarErro([], 'A área de transferência está vazia. Cole o JSON no campo abaixo.');
                return;
            }
            campoJson.value = texto;
            await abrirDeTexto(texto, { conferir: true, mostrarErro });
        } catch {
            areaColar.open = true;
            campoJson.focus();
            mostrarErro([], 'Não foi possível ler a área de transferência automaticamente. Cole com Ctrl+V no campo abaixo.');
        }
    });

    botoesAcao.append(botaoConferirArquivo, botaoAbrirArquivo, botaoColar);
    zonaArquivo.append(entradaConferir, entradaAbrir, textoZona, botoesAcao);

    entradaConferir.addEventListener('change', () => {
        lerArquivoJson(entradaConferir.files?.[0], { feedback, mostrarErro, abrirDeTexto, conferir: true });
        entradaConferir.value = '';
    });
    entradaAbrir.addEventListener('change', () => {
        lerArquivoJson(entradaAbrir.files?.[0], { feedback, mostrarErro, abrirDeTexto, conferir: false });
        entradaAbrir.value = '';
    });
    zonaArquivo.addEventListener('dragover', evento => {
        evento.preventDefault();
        zonaArquivo.classList.add('arrastando');
    });
    zonaArquivo.addEventListener('dragleave', () => zonaArquivo.classList.remove('arrastando'));
    zonaArquivo.addEventListener('drop', evento => {
        evento.preventDefault();
        zonaArquivo.classList.remove('arrastando');
        lerArquivoJson(evento.dataTransfer?.files?.[0], { feedback, mostrarErro, abrirDeTexto, conferir: true });
    });

    const areaColar = criar('details', 'colar-json');
    areaColar.append(criar('summary', '', 'Colar JSON manualmente'));
    const campoJson = criar('textarea');
    campoJson.rows = 8;
    campoJson.placeholder = '{\n    "versao": 1,\n    "titulo": "Meu exercício",\n    "html": "...",\n    ...\n}';
    campoJson.setAttribute('aria-label', 'Conteúdo JSON do tutorial');
    const botoesColar = criar('div', 'acoes-carregador');
    const conferirManual = criarBotao('Conferir soluções', 'botao principal', () => abrirDeTexto(campoJson.value, { conferir: true, mostrarErro }));
    const abrirManual = criarBotao('Abrir como aluno', 'botao', () => abrirDeTexto(campoJson.value, { mostrarErro }));
    botoesColar.append(conferirManual, abrirManual);
    areaColar.append(campoJson, botoesColar);

    carregador.append(zonaArquivo, areaColar, feedback);

    return criarCartaoPasso({
        numero: 3,
        titulo: 'Confira as soluções antes da aula',
        resumo: 'O tutor testa todas as etapas automaticamente para garantir que a solução passa e que o início não entrega a resposta.',
        corpo: [carregador],
        rodape: [
            criarBotao('← Voltar', 'botao discreto', aoVoltar),
            criarBotao('Próximo: Entregar à turma →', 'botao principal', aoAvancar)
        ]
    });
}

/** Passo 4 (professor): escolha direta entre Arquivo único (sem GitHub) ou Link / Moodle. */
function criarPasso4({ falar, abrirDeTexto, aoVoltar }) {
    const seletorEntrega = criar('div', 'opcoes-entrega');
    seletorEntrega.setAttribute('role', 'group');
    seletorEntrega.setAttribute('aria-label', 'Escolha como entregar para a turma');

    const criarOpcaoEntrega = (titulo, subtitulo) => {
        const botao = criar('button', 'opcao-entrega');
        botao.type = 'button';
        botao.append(criar('strong', '', titulo), criar('span', '', subtitulo));
        return botao;
    };

    const btnArquivo = criarOpcaoEntrega('Arquivo único (sem GitHub)', 'Junte vários .json e poste no Moodle');
    const btnLink = criarOpcaoEntrega('Link / Moodle (iframe)', 'Para um .json ou lista já hospedada');
    seletorEntrega.append(btnArquivo, btnLink);

    const painelArquivo = criarMontadorLista({ falar, abrirDeTexto });
    const painelLink = criarGeradorLink({ falar });

    const escolherEntrega = modo => {
        const ehArquivo = modo === 'arquivo';
        btnArquivo.setAttribute('aria-pressed', String(ehArquivo));
        btnLink.setAttribute('aria-pressed', String(!ehArquivo));
        painelArquivo.hidden = !ehArquivo;
        painelLink.hidden = ehArquivo;
    };

    btnArquivo.addEventListener('click', () => escolherEntrega('arquivo'));
    btnLink.addEventListener('click', () => escolherEntrega('link'));
    escolherEntrega('arquivo');

    return criarCartaoPasso({
        numero: 4,
        titulo: 'Entregue para a turma',
        resumo: 'Escolha como você prefere disponibilizar os exercícios aos alunos.',
        corpo: [seletorEntrega, painelArquivo, painelLink],
        rodape: [criarBotao('← Voltar', 'botao discreto', aoVoltar)]
    });
}

/** Gerador direto de links de aluno, conferência e iframe do Moodle. */
function criarGeradorLink({ falar }) {
    const painel = criar('div', 'painel-entrega');
    const dica = escrever(
        criar('p', 'nota-passo'),
        'Funciona com **exercício único** ou **lista (`tipo: "lista"`)** hospedada em um endereço público (GitHub, GitHub Pages etc.). Links `github.com/.../blob/...` são convertidos automaticamente.'
    );

    const formulario = criar('form', 'gerador-link');
    const rotulo = criar('label', '', 'URL pública do seu tutor.json (ou lista.json)');
    rotulo.htmlFor = 'url-compartilhar';
    const linhaEntrada = criar('div', 'gerador-entrada');
    const entrada = criar('input');
    entrada.type = 'url';
    entrada.id = 'url-compartilhar';
    entrada.placeholder = 'https://github.com/usuario/repo/blob/main/lista-01.json';
    const botaoGerar = criar('button', 'botao principal pequeno', 'Gerar links');
    botaoGerar.type = 'submit';
    linhaEntrada.append(entrada, botaoGerar);

    const saida = criar('div', 'gerador-saida');
    saida.setAttribute('role', 'status');

    formulario.addEventListener('submit', evento => {
        evento.preventDefault();
        saida.replaceChildren();
        try {
            const links = montarLinksCompartilhamento(entrada.value, location.href);
            saida.append(
                criarCaixaLink('Link para os alunos', links.linkAluno, { abrir: true }),
                criarCaixaLink('Link de conferência (professor)', links.linkConferir, { abrir: true }),
                criarCaixaLink('Código iframe para Moodle', links.codigoIframe, { bloco: true })
            );
            falar('Pronto! Copie o link para a turma ou o código do Moodle logo abaixo.', 'feliz');
        } catch (erro) {
            saida.append(criar('p', 'erro-titulo', erro.message));
            falar('Confira se a URL começa com https:// e aponta para o arquivo JSON.', 'pensando');
        }
    });

    formulario.append(rotulo, linhaEntrada, saida);
    painel.append(dica, formulario);
    return painel;
}

/** Montador direto que empacota vários `tutor.json` em um único arquivo de lista. */
function criarMontadorLista({ falar, abrirDeTexto }) {
    const container = criar('div', 'painel-entrega montador-lista');
    const dica = escrever(
        criar('p', 'nota-passo'),
        'Adicione os arquivos `tutor.json` da aula, baixe o arquivo único e envie para os alunos abrirem na aba **Sou aluno**.'
    );
    const exercicios = [];

    const campos = criar('div', 'campos-montador');
    const rotuloTitulo = criar('label', '', 'Título da lista');
    rotuloTitulo.htmlFor = 'titulo-lista';
    const campoTitulo = criar('input');
    campoTitulo.type = 'text';
    campoTitulo.id = 'titulo-lista';
    campoTitulo.placeholder = 'Lista 01 — DOM e Eventos';

    const rotuloDesc = criar('label', '', 'Descrição para os alunos (opcional)');
    rotuloDesc.htmlFor = 'descricao-lista';
    const campoDescricao = criar('input');
    campoDescricao.type = 'text';
    campoDescricao.id = 'descricao-lista';
    campoDescricao.placeholder = 'Resolva os exercícios na ordem.';

    campos.append(rotuloTitulo, campoTitulo, rotuloDesc, campoDescricao);

    const entradaMulti = criar('input');
    entradaMulti.type = 'file';
    entradaMulti.multiple = true;
    entradaMulti.accept = '.json,application/json';
    entradaMulti.className = 'so-leitor';
    entradaMulti.id = 'arquivos-lista';

    const acoesAdd = criar('div', 'acoes-passo');
    const botaoAdd = criarBotao('Adicionar arquivos .json', 'botao pequeno', () => entradaMulti.click());
    acoesAdd.append(entradaMulti, botaoAdd);

    const listaVisual = criar('ol', 'itens-montador');
    const { feedback, mostrarErro } = criarFeedback(falar);

    const acoesLista = criar('div', 'acoes-passo');
    const botaoBaixar = criarBotao('Baixar lista (.json)', 'botao principal pequeno', () => {
        executarAcaoLista(({ lista, nomeArquivo }) => {
            const blob = new Blob([JSON.stringify(lista, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = criar('a');
            link.href = url;
            link.download = nomeArquivo;
            document.body.append(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
            feedback.replaceChildren(criar('p', 'retorno-passo', `Arquivo "${nomeArquivo}" baixado com ${lista.exercicios.length} exercício(s).`));
            falar(`Lista "${lista.titulo}" pronta! Agora é só enviar o arquivo ${nomeArquivo} para os alunos.`, 'feliz');
        });
    });
    const botaoTestar = criarBotao('Testar lista agora', 'botao pequeno', () => {
        executarAcaoLista(({ lista }) => abrirDeTexto(JSON.stringify(lista), { mostrarErro }));
    });
    const botaoConferir = criarBotao('Conferir soluções da lista', 'botao pequeno', () => {
        executarAcaoLista(({ lista }) => abrirDeTexto(JSON.stringify(lista), { conferir: true, mostrarErro }));
    });
    acoesLista.append(botaoBaixar, botaoTestar, botaoConferir);

    const executarAcaoLista = callback => {
        feedback.replaceChildren();
        try {
            const pacote = montarListaJson({
                titulo: campoTitulo.value,
                descricao: campoDescricao.value,
                exercicios
            });
            callback(pacote);
        } catch (erro) {
            mostrarErro([], erro.message);
        }
    };

    const renderizarItens = () => {
        listaVisual.replaceChildren();
        const temItens = exercicios.length > 0;
        botaoBaixar.disabled = !temItens;
        botaoTestar.disabled = !temItens;
        botaoConferir.disabled = !temItens;

        if (!temItens) {
            listaVisual.append(criar('li', 'nota-passo', 'Nenhum exercício adicionado ainda.'));
            return;
        }

        exercicios.forEach((ex, i) => {
            const li = criar('li', 'item-montador');
            const info = criar('span', 'item-montador-info');
            info.append(
                criar('strong', '', `${i + 1}. ${ex.titulo}`),
                criar('span', 'nota-passo', ` (${ex.etapas.length} ${ex.etapas.length === 1 ? 'etapa' : 'etapas'})`)
            );
            const acoesItem = criar('div', 'item-montador-acoes');
            const subir = criarBotao('↑', 'botao pequeno discreto', () => {
                if (i === 0) return;
                [exercicios[i - 1], exercicios[i]] = [exercicios[i], exercicios[i - 1]];
                renderizarItens();
            });
            subir.disabled = i === 0;
            subir.setAttribute('aria-label', `Mover ${ex.titulo} para cima`);

            const descer = criarBotao('↓', 'botao pequeno discreto', () => {
                if (i === exercicios.length - 1) return;
                [exercicios[i], exercicios[i + 1]] = [exercicios[i + 1], exercicios[i]];
                renderizarItens();
            });
            descer.disabled = i === exercicios.length - 1;
            descer.setAttribute('aria-label', `Mover ${ex.titulo} para baixo`);

            const remover = criarBotao('Remover', 'botao pequeno discreto', () => {
                exercicios.splice(i, 1);
                renderizarItens();
            });
            acoesItem.append(subir, descer, remover);
            li.append(info, acoesItem);
            listaVisual.append(li);
        });
    };

    entradaMulti.addEventListener('change', async () => {
        const arquivos = [...(entradaMulti.files ?? [])];
        entradaMulti.value = '';
        if (!arquivos.length) return;
        feedback.replaceChildren();
        const erros = [];
        let adicionados = 0;

        for (const arquivo of arquivos) {
            try {
                const lido = JSON.parse(await arquivo.text());
                const problemas = validarEntrada(lido);
                if (problemas.length) {
                    erros.push(`${arquivo.name}: ${problemas[0]}`);
                    continue;
                }
                if (ehLista(lido)) {
                    const semHtml = lido.exercicios.find(ex => ex.linguagem !== 'html' && !(typeof ex.html === 'string' && ex.html.trim()));
                    if (semHtml) {
                        erros.push(`${arquivo.name}: o exercício "${semHtml.titulo}" precisa do campo "html" embutido.`);
                        continue;
                    }
                    exercicios.push(...lido.exercicios);
                    adicionados += lido.exercicios.length;
                } else {
                    if (lido.linguagem !== 'html' && !(typeof lido.html === 'string' && lido.html.trim())) {
                        erros.push(`${arquivo.name}: precisa do campo "html" embutido para funcionar dentro da lista.`);
                        continue;
                    }
                    exercicios.push(lido);
                    adicionados++;
                }
            } catch (erro) {
                erros.push(`${arquivo.name}: JSON inválido (${erro.message}).`);
            }
        }

        renderizarItens();
        if (erros.length) {
            mostrarErro(erros, adicionados ? `${adicionados} adicionado(s), mas alguns arquivos precisam de ajuste:` : 'Não consegui adicionar os arquivos:');
        } else if (adicionados) {
            feedback.append(criar('p', 'retorno-passo', `${adicionados} exercício(s) adicionado(s) à lista.`));
        }
    });

    renderizarItens();
    container.append(dica, campos, acoesAdd, listaVisual, acoesLista, feedback);
    return container;
}

/** Cria um campo de saída pronto para copiar (link ou código iframe). */
function criarCaixaLink(titulo, valor, { abrir = false, bloco = false } = {}) {
    const caixa = criar('div', 'caixa-link');
    const topo = criar('div', 'caixa-link-topo');
    const acoes = criar('div', 'caixa-link-acoes');
    const aviso = criar('span', 'retorno-passo');

    const copiar = criarBotao('Copiar', 'botao pequeno', async () => {
        const ok = await copiarTexto(valor);
        aviso.textContent = ok ? 'Copiado!' : 'Selecione e copie.';
    });
    acoes.append(aviso, copiar);

    if (abrir) {
        const link = criar('a', 'botao pequeno discreto', 'Abrir');
        link.href = valor;
        link.target = '_blank';
        link.rel = 'noopener';
        acoes.append(link);
    }

    topo.append(criar('strong', '', titulo), acoes);
    const campo = criar(bloco ? 'textarea' : 'input');
    campo.readOnly = true;
    campo.value = valor;
    campo.setAttribute('aria-label', titulo);
    if (bloco) campo.rows = 5;
    campo.addEventListener('focus', () => campo.select());

    caixa.append(topo, campo);
    return caixa;
}

/** Cria o rodapé da tela inicial com assinatura e pill do repositório no GitHub. */
function criarRodape() {
    const rodape = criar('footer', 'rodape-projeto');
    const assinatura = escrever(criar('p'), '**CapiJs** · por Pablo Werlang');

    const linkGithub = criar('a', 'rodape-github');
    linkGithub.href = 'https://github.com/werlang/capi-js';
    linkGithub.target = '_blank';
    linkGithub.rel = 'noopener';
    linkGithub.setAttribute('aria-label', 'Abrir repositório werlang/capi-js no GitHub');

    const NS = 'http://www.w3.org/2000/svg';
    const icone = document.createElementNS(NS, 'svg');
    icone.setAttribute('viewBox', '0 0 16 16');
    icone.setAttribute('width', '16');
    icone.setAttribute('height', '16');
    icone.setAttribute('fill', 'currentColor');
    icone.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z');
    icone.append(path);

    linkGithub.append(icone, criar('span', '', 'werlang/capi-js'));
    // Links de verdade (as abas são botões) para buscadores acharem cada tela e para abrir em nova guia.
    const navegacao = criar('nav', 'rodape-links');
    navegacao.setAttribute('aria-label', 'Páginas do CapiJs');
    [['?aluno', 'Para alunos'], ['?professor', 'Para professores'], ['?livre', 'Editor livre']].forEach(([href, texto]) => {
        const link = criar('a', '', texto);
        link.href = href;
        navegacao.append(link);
    });

    rodape.append(assinatura, navegacao, linkGithub);
    return rodape;
}

/** Busca os exemplos prontos definidos em `catalogo.json`. */
async function buscarCatalogo() {
    try {
        const resposta = await fetch('catalogo.json', { cache: 'no-store' });
        if (!resposta.ok) return [];
        const catalogo = await resposta.json();
        return Array.isArray(catalogo) ? catalogo : [];
    } catch {
        return [];
    }
}

/** Cria a lista clicável de exemplos prontos. */
function criarListaExemplos(catalogo) {
    const lista = criar('ol', 'lista-etapas');
    catalogo.forEach(function({ pasta, titulo, assunto }) {
        const item = criar('li');
        const link = criar('a', 'etapa');
        link.href = `?exercicio=${encodeURIComponent(pasta).replaceAll('%2F', '/')}`;
        link.append(criar('span', 'marca', '▸'), criar('strong', '', titulo), criar('span', 'aprende', assunto));
        item.append(link);
        lista.append(item);
    });
    return lista;
}

/** Cria a seção de exemplos prontos exibida na aba do aluno. */
function criarSecaoExemplos(catalogo, subtitulo) {
    const secaoExemplos = criar('section', 'exemplos-prontos');
    secaoExemplos.append(
        criar('h3', '', 'Exemplos prontos'),
        criar('p', 'nota-passo', subtitulo),
        criarListaExemplos(catalogo)
    );
    return secaoExemplos;
}
