import { criar, criarBotao, escrever } from './texto.js';
import { ajudaPara, codigoDePartida, ehLista, linhasNovas, objetivosNoCodigo, validarEntrada } from './regras.js';
import { Capi } from './capi.js';
import { chaveProgresso, chaveProgressoLista, ehModoLivre, extrairJsonDeTexto, montarPaginaDoConfig, montarPedidoPalco, parecePrompt, resolverModoInicio, resolverOrigemUrl } from './carregador.js';
import { criarBloco } from './blocos.js';
import { Depurador } from './depurador.js';
import { Editor } from './editor.js';
import { explicarErro } from './erros.js';
import { Palco } from './palco.js';
import { conferirLista, conferirTutorial } from './conferencia.js';
import { montarInicio } from './inicio.js';
import { seoDaTela, seoDoConteudo } from './seo.js';
import { COLA_RAPIDA, CSS_BASE_LIVRE, EXEMPLOS_LIVRE, HTML_BASE_LIVRE, extrairIdsHtml } from './livre.js';
import { criarAjudaLivre, INSTRUCAO_AJUDA_LIVRE } from './ajuda-livre.js';
import { posicionarTutor } from './posicao-tutor.js';

const $ = seletor => document.querySelector(seletor);
const poucoMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const telaEstreita = matchMedia('(max-width: 860px)');
const PAUSA_PARA_AJUDAR = 6000;

const editor = new Editor($('#editor'), { aoMudar: codigoMudou, aoExecutar: executar, aoCursor: cursorMudou });
const capi = new Capi($('#capi'), { calmo: poucoMovimento });
const palco = new Palco($('#pagina'));
const depurador = new Depurador({ editor, palco, controles: $('#depurador'), variaveis: $('#variaveis') });
const ajudaLivre = criarAjudaLivre({ falar });

let embutido = false;
let modoLivre = false;
let linguagemLivre = 'js';
let codigoLivre = { html: HTML_BASE_LIVRE, css: CSS_BASE_LIVRE, js: EXEMPLOS_LIVRE[0].js };
let atualizarIdsLivre = null;
let listaAtual = null;
let indiceExercicio = -1;
let config;
let pagina;
let chave;
let progresso = { feitas: [], codigos: {}, atual: null };

// Estado da etapa aberta.
let indice = -1;
let blocos = [];
let cumpridos = new Set();
let dicasDadas = 0;
let falhas = 0;
let concluida = false;
let executando = false;
let relogioAjuda;
let relogioPreview;
let ultimaAjuda = '';

const ARQUIVO_POR_LINGUAGEM = { js: 'script.js', html: 'index.html', css: 'style.css' };
const linguagemAtual = () => (modoLivre ? linguagemLivre : (config?.linguagem ?? 'js'));

function atualizarPosicaoTutor() {
    posicionarTutor({
        tutor: $('#tutor'),
        fala: $('#fala'),
        rolagem: $('#rolagem'),
        areaCodigo: $('#area-codigo'),
        modoLivre,
        telaEstreita: telaEstreita.matches
    });
}

async function buscarTexto(url) {
    const resposta = await fetch(url, { cache: 'no-store' });
    if (!resposta.ok) throw new Error(`Não consegui carregar ${url} (${resposta.status}).`);
    return resposta.text();
}

/**
 * Atualiza título, descrição e URL canônica no `<head>`. Sem `canonica`, a tela fica fora dos buscadores.
 *
 * @param {{ titulo: string, descricao?: string, canonica?: string | null }} seo Dados vindos de `js/seo.js`.
 */
function aplicarSeo({ titulo, descricao, canonica }) {
    document.title = titulo;
    if (descricao) $('meta[name="description"]').content = descricao;
    document.head.querySelectorAll('link[rel="canonical"], meta[name="robots"]').forEach(item => item.remove());
    if (canonica) {
        const link = criar('link');
        link.rel = 'canonical';
        link.href = canonica;
        document.head.append(link);
    } else {
        const robos = criar('meta');
        robos.name = 'robots';
        robos.content = 'noindex';
        document.head.append(robos);
    }
}

async function iniciar() {
    const parametros = new URLSearchParams(location.search);
    let dentroDeIframe = false;
    try {
        dentroDeIframe = window.self !== window.top;
    } catch {
        dentroDeIframe = true;
    }
    embutido = parametros.get('embed') === '1' || dentroDeIframe;
    document.body.classList.toggle('embutido', embutido);

    let origem;
    try {
        origem = resolverOrigemUrl(location.search, location.href);
    } catch (erro) {
        mostrarProblemas('Esse endereço de tutorial não é válido.', [erro.message]);
        return;
    }

    if (!origem) {
        if (ehModoLivre(location.search)) abrirModoLivre('js');
        else await mostrarInicio();
        return;
    }

    try {
        const textoJson = await buscarTexto(origem.urlJson);
        const lido = JSON.parse(textoJson);
        const problemas = validarEntrada(lido);
        if (problemas.length) {
            mostrarProblemas('O tutor.json precisa de ajustes:', problemas);
            return;
        }
        if (ehLista(lido)) {
            await abrirLista({
                novaLista: lido,
                idOrigem: origem.idOrigem,
                base: origem.base,
                exigirHtmlInline: false,
                conferir: parametros.has('conferir')
            });
            return;
        }
        listaAtual = null;
        indiceExercicio = -1;
        $('#voltar-lista').hidden = true;
        const paginaMontada = await montarPaginaDoConfig(lido, {
            base: origem.base,
            exigirHtmlInline: false,
            buscarTexto
        });
        await abrirTutorial({
            novoConfig: lido,
            novaPagina: paginaMontada,
            idOrigem: origem.idOrigem,
            conferir: parametros.has('conferir')
        });
    } catch (erro) {
        mostrarProblemas('Não consegui abrir este tutorial.', [erro.message]);
    }
}

async function abrirLista({ novaLista, idOrigem = '', base = '', exigirHtmlInline = false, conferir = false }) {
    modoLivre = false;
    atualizarPosicaoTutor();
    ajudaLivre.interromper();
    listaAtual = { config: novaLista, idOrigem, base, exigirHtmlInline };
    indiceExercicio = -1;
    config = undefined;
    pagina = undefined;
    document.body.classList.remove('sem-tutorial');

    if (conferir) {
        document.body.classList.add('sem-codigo');
        $('#lista').hidden = true;
        $('#voltar-lista').hidden = true;
        $('#trilha').replaceChildren();
        $('#acoes').replaceChildren();
        $('#conteudo').replaceChildren();
        await conferirLista({ lista: novaLista, base, exigirHtmlInline, buscarTexto, falar, conteudo: $('#conteudo') });
        return;
    }

    mostrarListaExercicios();
}

function progressoDoExercicio(indiceEx) {
    try {
        const chaveEx = chaveProgressoLista(listaAtual.idOrigem, listaAtual.config, indiceEx, listaAtual.config.exercicios[indiceEx]);
        const salvo = JSON.parse(localStorage.getItem(chaveEx));
        return { feitas: Array.isArray(salvo?.feitas) ? salvo.feitas : [] };
    } catch {
        return { feitas: [] };
    }
}

function mostrarListaExercicios() {
    clearTimeout(relogioAjuda);
    blocos.forEach(bloco => bloco.parar?.());
    blocos = [];
    document.querySelectorAll('.confete').forEach(papel => papel.remove());
    indice = -1;
    indiceExercicio = -1;
    config = undefined;
    pagina = undefined;

    const lista = listaAtual.config;
    const total = lista.exercicios.length;
    const estados = lista.exercicios.map((ex, i) => {
        const { feitas } = progressoDoExercicio(i);
        const cumpridas = ex.etapas.filter(etapa => feitas.includes(etapa.id)).length;
        return { ex, i, cumpridas, concluido: cumpridas === ex.etapas.length };
    });
    const concluidos = estados.filter(item => item.concluido).length;

    aplicarSeo(seoDoConteudo(lista, location.href));
    $('#nome-exercicio').textContent = 'Lista de exercícios';
    $('#titulo').textContent = lista.titulo;
    $('#contagem').textContent = `${concluidos} de ${total} ${total === 1 ? 'exercício concluído' : 'exercícios concluídos'}`;
    $('#lista').hidden = true;
    $('#voltar-lista').hidden = true;
    $('#acoes').replaceChildren();
    $('#conteudo').replaceChildren();
    $('#rolagem').scrollTop = 0;
    document.body.classList.add('sem-codigo');
    document.body.classList.remove('sem-tutorial');

    $('#trilha').replaceChildren(...estados.map(item => {
        const marca = criar('i');
        if (item.concluido) marca.classList.add('feita');
        return marca;
    }));

    if (concluidos === total) {
        falar('Parabéns! Você concluiu todos os exercícios desta lista.', 'feliz');
    } else {
        falar(lista.descricao || 'Escolha um exercício abaixo para começar. Seu progresso fica salvo neste navegador.');
    }

    const ol = criar('ol', 'lista-etapas');
    estados.forEach(({ ex, i, cumpridas, concluido }) => {
        const item = criar('li');
        const subtitulo = concluido ? 'Concluído' : `${cumpridas} de ${ex.etapas.length} etapas`;
        const botao = criarBotao('', `etapa${concluido ? ' feita' : ''}`, () => abrirExercicioDaLista(i));
        botao.append(
            criar('span', 'marca', concluido ? '✓' : String(i + 1)),
            criar('strong', '', ex.titulo),
            criar('span', 'aprende', subtitulo)
        );
        item.append(botao);
        ol.append(item);
    });
    $('#conteudo').append(ol);

    const proximo = estados.find(item => !item.concluido);
    if (proximo) {
        const comecouAlgum = estados.some(item => item.cumpridas > 0);
        const rotulo = comecouAlgum ? `Continuar: ${proximo.ex.titulo}` : `Começar: ${proximo.ex.titulo}`;
        $('#acoes').append(criarBotao(rotulo, 'botao principal', () => abrirExercicioDaLista(proximo.i)));
    }
}

async function abrirExercicioDaLista(i) {
    const exercicio = listaAtual.config.exercicios[i];
    try {
        const paginaMontada = await montarPaginaDoConfig(exercicio, {
            base: listaAtual.base,
            exigirHtmlInline: listaAtual.exigirHtmlInline,
            buscarTexto
        });
        indiceExercicio = i;
        $('#voltar-lista').hidden = false;
        await abrirTutorial({
            novoConfig: exercicio,
            novaPagina: paginaMontada,
            chaveCustomizada: chaveProgressoLista(listaAtual.idOrigem, listaAtual.config, i, exercicio)
        });
    } catch (erro) {
        mostrarProblemas('Não consegui abrir este exercício da lista.', [erro.message]);
    }
}

async function abrirTutorial({ novoConfig, novaPagina, idOrigem = '', chaveCustomizada = '', conferir = false }) {
    modoLivre = false;
    atualizarPosicaoTutor();
    ajudaLivre.interromper();
    config = novoConfig;
    pagina = novaPagina;
    aplicarSeo(seoDoConteudo(config, location.href));
    $('#nome-exercicio').textContent = config.titulo;
    $('#nome-tutor').textContent = config.tutor?.nome ?? 'Capi';
    document.body.classList.remove('sem-tutorial');
    document.body.classList.toggle('sem-depurador', linguagemAtual() !== 'js');
    editor.definirLinguagem(linguagemAtual());
    $('#area-codigo .barra h2').textContent = ARQUIVO_POR_LINGUAGEM[linguagemAtual()] ?? 'script.js';
    $('#voltar-lista').hidden = !listaAtual || conferir;

    if (conferir) {
        document.body.classList.add('sem-codigo');
        $('#lista').hidden = true;
        $('#trilha').replaceChildren();
        $('#acoes').replaceChildren();
        $('#conteudo').replaceChildren();
        await conferirTutorial({ config, pagina, falar, conteudo: $('#conteudo') });
        return;
    }

    $('#lista').hidden = false;
    chave = chaveCustomizada || chaveProgresso(idOrigem, config);
    progresso = { feitas: [], codigos: {}, atual: null };
    lerProgresso();
    const guardada = config.etapas.findIndex(etapa => etapa.id === progresso.atual);
    if (guardada >= 0) entrar(guardada);
    else mostrarAbertura();
}

async function abrirDeTexto(texto, { conferir = false, mostrarErro }) {
    const bruto = String(texto ?? '').trim();
    if (!bruto) {
        mostrarErro(['Cole ou envie um arquivo tutor.json antes de abrir.']);
        return;
    }
    if (parecePrompt(bruto)) {
        mostrarErro(
            ['Você colou o prompt (as instruções para a IA), e não o JSON gerado. Primeiro cole esse texto no ChatGPT, Claude ou Gemini junto com o exercício do professor, depois copie o bloco que começa com `{` e volte aqui.'],
            'Esse ainda é o prompt, não o JSON:'
        );
        return;
    }
    const limpo = extrairJsonDeTexto(bruto);
    let lido;
    try {
        lido = JSON.parse(limpo);
    } catch (erro) {
        mostrarErro([`JSON inválido: ${erro.message}`]);
        return;
    }
    const problemas = validarEntrada(lido);
    if (problemas.length) {
        mostrarErro(problemas);
        return;
    }
    if (ehLista(lido)) {
        await abrirLista({
            novaLista: lido,
            idOrigem: '',
            base: '',
            exigirHtmlInline: true,
            conferir
        });
        return;
    }
    listaAtual = null;
    indiceExercicio = -1;
    $('#voltar-lista').hidden = true;
    try {
        const paginaMontada = await montarPaginaDoConfig(lido, { exigirHtmlInline: true });
        await abrirTutorial({
            novoConfig: lido,
            novaPagina: paginaMontada,
            idOrigem: '',
            conferir
        });
    } catch (erro) {
        mostrarErro([erro.message]);
    }
}

/* ---------- Progresso ---------- */

function lerProgresso() {
    try {
        progresso = { ...progresso, ...JSON.parse(localStorage.getItem(chave)) };
    } catch {
        // Sem armazenamento, o tutorial funciona, só não lembra.
    }
}

function guardar() {
    try {
        localStorage.setItem(chave, JSON.stringify(progresso));
    } catch {
        // Idem.
    }
}

/* ---------- Tutor ---------- */

function falar(texto, humor = 'normal') {
    ajudaLivre.interromper();
    const fala = $('#fala');
    escrever(fala, texto);
    reagir(humor);
    capi.falar(texto);
    if (!poucoMovimento) {
        fala.animate([
            { transform: 'scale(0.97)', boxShadow: '0 0 0 0 var(--fala-halo)' },
            { transform: 'scale(1.01)', boxShadow: '0 0 0 7px var(--fala-halo)', offset: 0.45 },
            { transform: 'scale(1)', boxShadow: '0 2px 8px rgb(24 48 43 / 0.06)' }
        ], { duration: 420, easing: 'ease-out' });
    }
}

function reagir(humor) {
    $('#tutor').className = `tutor ${humor}`;
    capi.reagir(humor);
}

function comemorar() {
    if (poucoMovimento) return;
    for (let i = 0; i < 28; i++) {
        const papel = criar('i', 'confete');
        papel.style.left = `${Math.random() * 100}%`;
        papel.style.background = ['#ffb020', '#1f9d63', '#3558d4', '#e4572e'][i % 4];
        papel.style.animationDelay = `${Math.random() * 0.35}s`;
        papel.addEventListener('animationend', () => papel.remove());
        $('#painel').append(papel);
    }
}

/* ---------- Telas fora das etapas ---------- */

function limparTela({ titulo, contagem, comCodigo = false }) {
    clearTimeout(relogioAjuda);
    clearTimeout(relogioPreview);
    blocos.forEach(bloco => bloco.parar?.());
    blocos = [];
    document.querySelectorAll('.confete').forEach(papel => papel.remove());
    indice = -1;
    editor.definirSomenteLeitura(false);
    $('#executar').hidden = false;
    $('#titulo').textContent = titulo;
    $('#contagem').textContent = contagem;
    $('#conteudo').replaceChildren();
    $('#acoes').replaceChildren();
    $('#rolagem').scrollTop = 0;
    document.body.classList.toggle('sem-codigo', !comCodigo);
    desenharTrilha();
}

function mostrarAbertura() {
    limparTela({ titulo: config.titulo, contagem: `${config.etapas.length} etapas curtas` });
    falar(config.abertura);
    const amostra = criarBloco({ tipo: 'experimento', pagina: true, convite: 'É isto que você vai construir. Mexa à vontade.', altura: config.alturaPagina ?? 360 }, { config, pagina });
    $('#conteudo').append(amostra.elemento);
    $('#acoes').append(criarBotao('Começar', 'botao principal', () => irParaEtapa(0)));
}

function mostrarLista() {
    limparTela({ titulo: 'Etapas', contagem: `${progresso.feitas.length} de ${config.etapas.length} cumpridas` });
    falar('Pode voltar a qualquer etapa ou pular adiante. Seu código fica guardado em cada uma.');
    const lista = criar('ol', 'lista-etapas');
    config.etapas.forEach(function(etapa, i) {
        const item = criar('li');
        const feita = progresso.feitas.includes(etapa.id);
        const botao = criarBotao('', `etapa${feita ? ' feita' : ''}`, () => irParaEtapa(i));
        botao.append(criar('span', 'marca', feita ? '✓' : String(i + 1)), criar('strong', '', etapa.titulo), criar('span', 'aprende', etapa.aprende));
        item.append(botao);
        lista.append(item);
    });
    $('#conteudo').append(lista);
}

function mostrarFinal() {
    limparTela({ titulo: 'Tutorial concluído', contagem: config.titulo });
    falar(config.final.fala, 'feliz');
    const diploma = criar('section', 'diploma');
    const lista = criar('ul');
    config.etapas.forEach(etapa => lista.append(criar('li', '', etapa.aprende)));
    diploma.append(criar('h3', '', 'Agora você sabe'), lista);
    $('#conteudo').append(diploma);
    if (config.final.desafios?.length) {
        const desafios = criar('section', 'bloco');
        const itens = criar('ul');
        config.final.desafios.forEach(texto => itens.append(escrever(criar('li'), texto)));
        desafios.append(criar('h3', '', 'Para ir além'), itens);
        $('#conteudo').append(desafios);
    }
    if (listaAtual) {
        const proximo = listaAtual.config.exercicios[indiceExercicio + 1];
        if (proximo) {
            $('#acoes').append(
                criarBotao(`Próximo exercício: ${proximo.titulo}`, 'botao principal', () => abrirExercicioDaLista(indiceExercicio + 1)),
                criarBotao('Voltar para a lista', 'botao', mostrarListaExercicios),
                criarBotao('Rever as etapas', 'botao discreto', mostrarLista)
            );
        } else {
            $('#acoes').append(
                criarBotao('Voltar para a lista', 'botao principal', mostrarListaExercicios),
                criarBotao('Rever as etapas', 'botao', mostrarLista)
            );
        }
    } else {
        $('#acoes').append(criarBotao('Rever as etapas', 'botao', mostrarLista));
    }
    progresso.atual = null;
    guardar();
    comemorar();
}

async function mostrarInicio() {
    clearTimeout(relogioAjuda);
    clearTimeout(relogioPreview);
    ajudaLivre.interromper();
    blocos.forEach(bloco => bloco.parar?.());
    blocos = [];
    document.querySelectorAll('.confete').forEach(papel => papel.remove());
    indice = -1;
    modoLivre = false;
    atualizarPosicaoTutor();
    listaAtual = null;
    indiceExercicio = -1;
    config = undefined;
    pagina = undefined;
    document.body.classList.remove('sem-depurador');
    $('#trilha').replaceChildren();
    $('#acoes').replaceChildren();
    $('#conteudo').replaceChildren();
    $('#voltar-lista').hidden = true;
    $('#lista').hidden = true;
    document.body.classList.add('sem-codigo', 'sem-tutorial');

    const modoInicial = resolverModoInicio(location.search);
    const CABECALHOS = {
        inicio: {
            nome: 'CapiJs',
            titulo: 'Aprenda código um passo de cada vez',
            contagem: 'Tutoriais guiados de JS, HTML e CSS no navegador',
            url: location.pathname
        },
        aluno: {
            nome: 'CapiJs · Aluno',
            titulo: 'Abrir um exercício',
            contagem: 'Pratique JS, HTML e CSS passo a passo',
            url: `${location.pathname}?aluno`
        },
        professor: {
            nome: 'CapiJs · Professor',
            titulo: 'Crie e compartilhe tutoriais',
            contagem: 'Assistente em 4 passos e montador de listas',
            url: `${location.pathname}?professor`
        }
    };
    await montarInicio({
        conteudo: $('#conteudo'),
        acoes: $('#acoes'),
        falar,
        abrirDeTexto,
        buscarTexto,
        modoInicial,
        aoAbrirLivre: () => abrirModoLivre('js'),
        aoTrocarModo(modo) {
            const cabecalho = CABECALHOS[modo] ?? CABECALHOS.inicio;
            aplicarSeo(seoDaTela(modo, location.href));
            $('#nome-exercicio').textContent = cabecalho.nome;
            $('#titulo').textContent = cabecalho.titulo;
            $('#contagem').textContent = cabecalho.contagem;
            try {
                history.replaceState(null, '', cabecalho.url);
            } catch {
                // Em contextos restritos, apenas troca a aba visualmente.
            }
        }
    });
}

/* ---------- Editor livre (laboratório) ---------- */

const PADRAO_LIVRE = {
    html: HTML_BASE_LIVRE,
    css: CSS_BASE_LIVRE,
    js: EXEMPLOS_LIVRE[0].js
};

function paginaLivre({ comJs = false } = {}) {
    return {
        html: codigoLivre.html,
        css: codigoLivre.css,
        codigo: comJs ? codigoLivre.js : '',
        base: ''
    };
}

function lerRascunhoLivre(ling) {
    try {
        const salvo = localStorage.getItem(`tutor:livre:${ling}`);
        return salvo !== null ? salvo : (PADRAO_LIVRE[ling] ?? '');
    } catch {
        return PADRAO_LIVRE[ling] ?? '';
    }
}

function salvarRascunhoLivre(ling, texto) {
    try {
        localStorage.setItem(`tutor:livre:${ling}`, texto);
    } catch {
        // Sem armazenamento, funciona sem salvar entre recargas.
    }
}

function cursorMudou({ selecao, linha }) {
    if (!modoLivre) return;
    ajudaLivre.atualizar({ selecao, linha }, linguagemLivre);
}

function abrirModoLivre(lingInicial = 'js') {
    clearTimeout(relogioAjuda);
    clearTimeout(relogioPreview);
    ajudaLivre.interromper();
    blocos.forEach(bloco => bloco.parar?.());
    blocos = [];
    document.querySelectorAll('.confete').forEach(papel => papel.remove());
    indice = -1;
    listaAtual = null;
    indiceExercicio = -1;
    config = undefined;
    pagina = undefined;
    modoLivre = true;
    atualizarPosicaoTutor();
    editor.definirSomenteLeitura(false);
    $('#executar').hidden = false;
    linguagemLivre = ['js', 'html', 'css'].includes(lingInicial) ? lingInicial : 'js';
    codigoLivre = {
        html: lerRascunhoLivre('html'),
        css: lerRascunhoLivre('css'),
        js: lerRascunhoLivre('js')
    };

    try {
        history.replaceState(null, '', `${location.pathname}?livre`);
    } catch {
        // Em contextos restritos, apenas troca a tela.
    }

    aplicarSeo(seoDaTela('livre', location.href));
    $('#nome-exercicio').textContent = 'Editor livre';
    $('#titulo').textContent = 'Laboratório de código';
    $('#contagem').textContent = 'Projeto integrado · HTML, CSS e JS';
    $('#lista').hidden = true;
    $('#voltar-lista').hidden = true;
    $('#trilha').replaceChildren();
    $('#conteudo').replaceChildren();
    $('#acoes').replaceChildren();
    $('#estado-pagina').textContent = '';
    limparConsole();
    depurador.limpar();
    document.body.classList.remove('sem-codigo', 'sem-tutorial');

    // 1. Seletor de arquivos do projeto (HTML, CSS e JS conectados entre si).
    const seletor = criar('div', 'seletor-linguagem');
    seletor.setAttribute('role', 'group');
    seletor.setAttribute('aria-label', 'Escolha o arquivo do projeto livre');
    const botoesLing = [
        ['html', 'index.html'],
        ['css', 'style.css'],
        ['js', 'script.js']
    ].map(([ling, nome]) => {
        const botao = criarBotao(nome, 'botao pequeno', () => trocarLinguagemLivre(ling));
        return { ling, botao };
    });
    seletor.append(...botoesLing.map(item => item.botao));

    // 2. Exemplos rápidos integrados (atualizam HTML + CSS + JS juntos).
    const secaoExemplos = criar('section', 'bloco secao-livre');
    const listaExemplos = criar('div', 'chips-livres');
    listaExemplos.replaceChildren(...EXEMPLOS_LIVRE.map(ex => (
        criarBotao(ex.titulo, 'chip-acao', () => {
            codigoLivre = { html: ex.html, css: ex.css, js: ex.js };
            ['html', 'css', 'js'].forEach(aba => salvarRascunhoLivre(aba, codigoLivre[aba]));
            trocarLinguagemLivre(ex.aba, { salvarAtual: false });
            falar(`Exemplo **${ex.titulo}** carregado! As abas \`index.html\`, \`style.css\` e \`script.js\` funcionam juntas.`);
        })
    )));
    secaoExemplos.append(criar('h3', '', 'Exemplos rápidos'), listaExemplos);

    // 3. Elementos da página (IDs clicáveis extraídos direto de index.html).
    const secaoElementos = criar('section', 'bloco secao-livre');
    const chipsIds = criar('div', 'chips-livres');
    const atualizarChipsIds = () => {
        const ids = extrairIdsHtml(codigoLivre.html);
        if (!ids.length) {
            chipsIds.replaceChildren(criar('span', 'nota-passo', 'Nenhum id encontrado em `index.html`.'));
            return;
        }
        chipsIds.replaceChildren(...ids.map(seletorId => {
            const btn = criarBotao(seletorId, 'chip-acao mono', () => {
                const trecho = linguagemLivre === 'css'
                    ? `${seletorId} {\n    \n}\n`
                    : `document.querySelector('${seletorId}')`;
                editor.inserir(trecho);
            });
            btn.title = linguagemLivre === 'css' ? `Inserir seletor ${seletorId}` : `Inserir document.querySelector('${seletorId}')`;
            return btn;
        }));
    };
    atualizarIdsLivre = atualizarChipsIds;
    secaoElementos.append(criar('h3', '', 'Elementos do index.html'), chipsIds);

    // 4. Cola rápida da linguagem.
    const blocoCola = criar('details', 'bloco bloco-info');
    const listaCola = criar('div', 'cola-lista');
    blocoCola.append(criar('summary', '', 'Cola rápida'), listaCola);

    // 5. Dicas de depuração (JS).
    const blocoDicas = criar('details', 'bloco bloco-info');
    blocoDicas.append(
        criar('summary', '', 'Dicas de depuração'),
        escrever(
            criar('p'),
            'Clique no número da linha (ou aperte **F9**) para marcar um ponto de parada. Use **Passo a passo** para acompanhar cada linha e o painel **Variáveis** — e `console.log()` aparece no **Console** abaixo da página.'
        )
    );

    const preencherColaDaLinguagem = ling => {
        listaCola.replaceChildren(...(COLA_RAPIDA[ling] ?? []).map(item => {
            const card = criar('div', 'cola-item');
            const topo = criar('div', 'cola-topo');
            topo.append(
                criar('strong', '', item.titulo),
                criarBotao('Inserir', 'botao pequeno', () => editor.inserir(item.codigo))
            );
            const pre = criar('pre', 'cola-codigo', item.codigo);
            card.append(topo, pre);
            return card;
        }));
    };

    const trocarLinguagemLivre = (ling, { salvarAtual = true } = {}) => {
        if (salvarAtual) {
            codigoLivre[linguagemLivre] = editor.codigo;
            salvarRascunhoLivre(linguagemLivre, editor.codigo);
        }
        linguagemLivre = ling;
        botoesLing.forEach(({ ling: itemLing, botao }) => {
            botao.setAttribute('aria-pressed', String(itemLing === ling));
        });
        document.body.classList.toggle('sem-depurador', ling !== 'js');
        editor.definirLinguagem(ling);
        $('#area-codigo .barra h2').textContent = ARQUIVO_POR_LINGUAGEM[ling] ?? 'script.js';
        secaoElementos.hidden = ling === 'html';
        blocoDicas.hidden = ling !== 'js';
        preencherColaDaLinguagem(ling);
        atualizarChipsIds();
        editor.codigo = codigoLivre[ling];
        falar(INSTRUCAO_AJUDA_LIVRE);
        limparConsole();
        depurador.limpar();
        $('#estado-pagina').textContent = '';
        palco.rodar(paginaLivre({ comJs: false }));
    };

    $('#conteudo').append(seletor, secaoExemplos, secaoElementos, blocoCola, blocoDicas);
    $('#acoes').append(
        criarBotao('Limpar', 'botao', () => {
            ajudaLivre.limpar();
            codigoLivre[linguagemLivre] = '';
            editor.codigo = '';
            salvarRascunhoLivre(linguagemLivre, '');
            atualizarChipsIds();
            limparConsole();
            depurador.limpar();
            palco.rodar(paginaLivre({ comJs: false }));
        }),
        criarBotao('Início', 'botao discreto', () => {
            try {
                history.replaceState(null, '', location.pathname);
            } catch {
                // Ignora em contextos restritos.
            }
            mostrarInicio();
        })
    );

    trocarLinguagemLivre(linguagemLivre, { salvarAtual: false });
    falar('Aqui `index.html`, `style.css` e `script.js` são **um projeto só**! Selecione um trecho ou clique numa linha do editor para eu explicar o que ela faz.');
}

function executarLivre({ passoAPasso = false } = {}) {
    clearTimeout(relogioPreview);
    ajudaLivre.interromper();
    limparConsole();
    codigoLivre[linguagemLivre] = editor.codigo;
    salvarRascunhoLivre(linguagemLivre, editor.codigo);

    if (!codigoLivre.js.trim()) {
        palco.rodar(paginaLivre({ comJs: false }));
        $('#estado-pagina').textContent = 'Página atualizada.';
        falar('Página atualizada com seu **HTML** e **CSS**!', 'feliz');
        return;
    }

    let teveErro = false;
    let avisouSucesso = false;
    const ehJs = linguagemLivre === 'js';
    $('#estado-pagina').textContent = passoAPasso && ehJs ? 'Passo a passo ativo.' : 'Executando...';
    if (ehJs) depurador.comecar({ passoAPasso });
    palco.rodar({
        ...paginaLivre({ comJs: true }),
        gravar: ehJs
    }, {
        aoPassar(lote) {
            if (ehJs) depurador.receber(lote);
            if (!teveErro && !avisouSucesso) {
                avisouSucesso = true;
                $('#estado-pagina').textContent = 'Agora interaja com a página ao lado.';
                falar(
                    passoAPasso && ehJs
                        ? 'Use **Próximo passo** e **Voltar** para acompanhar cada linha e ver as variáveis mudando.'
                        : 'Rodou sem erros! Seu HTML, CSS e JS estão funcionando juntos.',
                    'feliz'
                );
            }
        },
        aoLogar: mostrarNoConsole,
        aoErrar(erro) {
            teveErro = true;
            $('#estado-pagina').textContent = 'Ops, aconteceu um erro.';
            mostrarNoConsole({
                nivel: 'error',
                texto: erro.linha ? `Linha ${erro.linha}: ${erro.mensagem}` : erro.mensagem
            });
            falar(explicarErro(erro), 'pensando');
            if (ehJs && erro.linha) editor.acender([erro.linha]);
        }
    });
}

function mostrarProblemas(frase, problemas) {
    aplicarSeo({ titulo: 'Algo não abriu | CapiJs' });
    $('#titulo').textContent = 'Algo não abriu';
    const lista = criar('ul', 'problemas');
    problemas.forEach(problema => lista.append(criar('li', '', problema)));
    $('#conteudo').append(lista);
    falar(frase, 'pensando');
}

function desenharTrilha() {
    $('#trilha').replaceChildren(...config.etapas.map(function(etapa, i) {
        const marca = criar('i');
        if (progresso.feitas.includes(etapa.id)) marca.classList.add('feita');
        if (i === indice) marca.classList.add('agora');
        return marca;
    }));
}

/* ---------- Uma etapa ---------- */

/** Abre uma etapa a pedido do aluno e leva o foco para ela. */
function irParaEtapa(novoIndice) {
    entrar(novoIndice);
    $('#titulo').focus({ preventScroll: true });
}

function entrar(novoIndice) {
    const etapa = config.etapas[novoIndice];
    const temCodigo = Boolean(etapa.objetivos?.length);
    const temObservacao = Boolean(etapa.observacao);
    limparTela({ titulo: etapa.titulo, contagem: `Etapa ${novoIndice + 1} de ${config.etapas.length}`, comCodigo: temCodigo || temObservacao });
    indice = novoIndice;
    cumpridos = new Set();
    dicasDadas = 0;
    falhas = 0;
    concluida = false;
    ultimaAjuda = '';
    progresso.atual = etapa.id;
    desenharTrilha();
    falar(etapa.fala);

    const conteudo = $('#conteudo');
    blocos = (etapa.blocos ?? []).map(bloco => criarBloco(bloco, { config, pagina, reagir, aoResolver: conferirConclusao }));
    blocos.forEach(bloco => conteudo.append(bloco.elemento));

    if (temCodigo) {
        const objetivos = criar('ul', 'objetivos');
        etapa.objetivos.forEach(function(objetivo) {
            const item = criar('li', objetivo.extra ? 'extra' : '');
            item.id = `objetivo-${objetivo.id}`;
            const estado = criar('span', 'so-leitor', ' (falta cumprir)');
            item.append(criar('span', 'marca'), escrever(criar('span'), objetivo.texto), estado);
            if (objetivo.extra) item.append(criar('b', 'etiqueta', 'Desafio'));
            objetivos.append(item);
        });
        const dicas = criar('ol', 'dicas');
        dicas.id = 'dicas';
        conteudo.append(criar('h3', 'titulo-objetivos', 'Sua vez'), objetivos, dicas);
    }

    if (temCodigo || temObservacao) {
        editor.codigo = temObservacao ? etapa.observacao.codigo : (progresso.codigos[etapa.id] ?? codigoAnterior(novoIndice));
        editor.definirSomenteLeitura(temObservacao);
        $('#executar').hidden = temObservacao;
        $('#area-codigo .barra h2').textContent = temObservacao
            ? 'Exemplo · script.js (somente leitura)'
            : (ARQUIVO_POR_LINGUAGEM[linguagemAtual()] ?? 'script.js');
        $('#estado-pagina').textContent = '';
        limparConsole();
        const ling = linguagemAtual();
        palco.rodar(montarPedidoPalco(pagina, ling === 'js' ? '' : editor.codigo, ling));
        depurador.limpar();
        editor.marcarTrechos(ling === 'js' ? (etapa.paradas ?? []) : []);
        if (temCodigo) marcarNoCodigo();
    }
    guardar();
    oferecerAcoes();
}

/** O aluno continua do próprio código; se pulou a etapa anterior, da solução dela. */
function codigoAnterior(novoIndice) {
    const etapa = config.etapas[novoIndice];
    if (etapa.inicio !== undefined) return etapa.inicio;
    const anterior = config.etapas.slice(0, novoIndice).findLast(outra => outra.solucao !== undefined);
    if (anterior && progresso.feitas.includes(anterior.id) && progresso.codigos[anterior.id]) return progresso.codigos[anterior.id];
    return codigoDePartida(config, novoIndice);
}

function marcar(id, cumprido) {
    const item = $(`#objetivo-${CSS.escape(id)}`);
    if (cumprido === cumpridos.has(id)) return;
    if (cumprido) cumpridos.add(id);
    else cumpridos.delete(id);
    item.classList.toggle('cumprido', cumprido);
    item.querySelector('.so-leitor').textContent = cumprido ? ' (cumprido)' : ' (falta cumprir)';
}

function marcarNoCodigo() {
    const etapa = config.etapas[indice];
    const prontos = objetivosNoCodigo(etapa, editor.codigo, linguagemAtual());
    etapa.objetivos.filter(objetivo => objetivo.padrao).forEach(objetivo => marcar(objetivo.id, prontos.includes(objetivo.id)));
}

function codigoMudou(codigo) {
    if (modoLivre) {
        codigoLivre[linguagemLivre] = codigo;
        salvarRascunhoLivre(linguagemLivre, codigo);
        if (linguagemLivre === 'html') atualizarIdsLivre?.();
        depurador.sair();
        clearTimeout(relogioPreview);
        if (linguagemLivre !== 'js') {
            relogioPreview = setTimeout(() => {
                if (modoLivre) palco.rodar(paginaLivre({ comJs: false }));
            }, 300);
        }
        return;
    }
    if (indice < 0) return;
    const etapa = config.etapas[indice];
    if (!etapa.objetivos?.length) return;
    const ling = linguagemAtual();
    progresso.codigos[etapa.id] = codigo;
    guardar();
    marcarNoCodigo();
    // A gravação é do código antigo.
    depurador.sair();
    // Em HTML e CSS, atualiza a página ao vivo enquanto o aluno digita.
    clearTimeout(relogioPreview);
    if (ling !== 'js' && !executando) {
        relogioPreview = setTimeout(() => {
            if (!executando && indice >= 0) palco.rodar(montarPedidoPalco(pagina, editor.codigo, ling));
        }, 300);
    }
    // Quando o aluno para de digitar, o tutor olha se há um engano conhecido.
    clearTimeout(relogioAjuda);
    relogioAjuda = setTimeout(function() {
        if (executando || concluida) return;
        const conhecidas = { ajudas: (etapa.ajudas ?? []).filter(ajuda => ajuda.seCodigo && !ajuda.seErro) };
        const ajuda = ajudaPara(conhecidas, editor.codigo, '', ling);
        if (ajuda && ajuda !== ultimaAjuda) falar(ajuda, 'pensando');
        ultimaAjuda = ajuda;
    }, PAUSA_PARA_AJUDAR);
}

async function executar() {
    if (modoLivre) {
        executarLivre({ passoAPasso: false });
        return;
    }
    if (executando || indice < 0) return;
    const etapa = config.etapas[indice];
    if (!etapa.objetivos?.length) return;
    const ling = linguagemAtual();
    clearTimeout(relogioAjuda);
    clearTimeout(relogioPreview);
    executando = true;
    $('#executar').disabled = true;
    const naPagina = etapa.objetivos.filter(objetivo => !objetivo.padrao);
    naPagina.forEach(objetivo => marcar(objetivo.id, false));
    if (naPagina.length) falar('Olho na página: vou testar como um visitante faria.');
    $('#estado-pagina').textContent = 'Testando...';
    limparConsole();
    if (telaEstreita.matches) $('#area-pagina').scrollIntoView({ behavior: 'smooth' });

    if (ling === 'js') depurador.comecar({ testando: true });
    const respostas = new Map();
    const { fim, erro } = await palco.rodar({
        ...montarPedidoPalco(pagina, editor.codigo, ling),
        entradas: etapa.entradas ?? [],
        roteiro: etapa.roteiro ?? [],
        ritmo: poucoMovimento ? 0.3 : 1,
        gravar: ling === 'js'
    }, {
        aoPassar: lote => depurador.receber(lote),
        aoLogar: mostrarNoConsole,
        aoConferir({ objetivo, passou, recebido }) {
            // Um objetivo com várias verificações só vale se todas passarem.
            if (respostas.get(objetivo)?.passou !== false) respostas.set(objetivo, { passou, recebido });
            if (indice >= 0 && config.etapas[indice] === etapa) marcar(objetivo, respostas.get(objetivo).passou);
        }
    });
    executando = false;
    // No celular tudo fica numa coluna: volta para a fala do tutor.
    if (telaEstreita.matches && fim !== 'cancelado') scrollTo({ top: 0, behavior: 'smooth' });
    $('#executar').disabled = false;
    depurador.liberar();
    // O aluno pode ter trocado de etapa no meio do teste.
    if (fim === 'cancelado' || config.etapas[indice] !== etapa) return;
    $('#estado-pagina').textContent = fim === 'fim' ? 'Agora é sua vez de mexer nela.' : '';

    if (fim === 'fim' && conferirConclusao()) return;
    falhas++;
    if (fim === 'travou') {
        falar('A página parou de responder. Procure uma repetição que nunca termina.', 'pensando');
    } else if (erro) {
        const ajuda = ajudaPara({ ajudas: (etapa.ajudas ?? []).filter(item => item.seErro) }, editor.codigo, erro.mensagem, ling);
        falar(ajuda || explicarErro(erro), 'pensando');
        if (erro.linha) editor.acender([erro.linha]);
    } else {
        const falta = etapa.objetivos.find(objetivo => !objetivo.extra && !cumpridos.has(objetivo.id));
        if (!falta) {
            falar('O código está certo. Falta só resolver a atividade aqui embaixo.', 'feliz');
            blocos.find(bloco => bloco.pendente())?.elemento.scrollIntoView({ block: 'center', behavior: 'smooth' });
        } else {
            const ajuda = ajudaPara({ ajudas: (etapa.ajudas ?? []).filter(item => !item.seErro) }, editor.codigo, '', ling);
            const recebido = respostas.get(falta.id)?.recebido ?? 'nada';
            falar(ajuda || falta.erro?.replaceAll('{recebido}', recebido.replaceAll('`', "'")) || `Ainda falta: ${falta.texto}`, 'pensando');
        }
    }
    oferecerAcoes();
}

/** Roda sem testar, parando para o aluno olhar cada linha. */
function executarPassoAPasso() {
    if (modoLivre) {
        executarLivre({ passoAPasso: true });
        return;
    }
    if (executando || indice < 0) return;
    clearTimeout(relogioAjuda);
    $('#estado-pagina').textContent = '';
    limparConsole();
    depurador.comecar({ passoAPasso: true });
    palco.rodar({ ...pagina, codigo: editor.codigo, gravar: true }, {
        aoPassar: lote => depurador.receber(lote),
        aoLogar: mostrarNoConsole,
        aoErrar(erro) {
            falar(explicarErro(erro), 'pensando');
            if (erro.linha) editor.acender([erro.linha]);
        }
    });
}

/** @returns {boolean} Se a etapa está cumprida. */
function conferirConclusao() {
    const etapa = config.etapas[indice];
    if (concluida) return true;
    const faltaObjetivo = (etapa.objetivos ?? []).some(objetivo => !objetivo.extra && !cumpridos.has(objetivo.id));
    if (faltaObjetivo || executando || blocos.some(bloco => bloco.pendente())) return false;

    concluida = true;
    if (!progresso.feitas.includes(etapa.id)) progresso.feitas.push(etapa.id);
    if (etapa.objetivos?.length) progresso.codigos[etapa.id] = editor.codigo;
    guardar();
    blocos.forEach(bloco => bloco.revelar?.());
    falar(etapa.vitoria, 'feliz');
    $('#rolagem').scrollTo({ top: 0, behavior: 'smooth' });
    desenharTrilha();
    comemorar();
    oferecerAcoes();
    return true;
}

/* ---------- Ajuda aos poucos ---------- */

function oferecerAcoes() {
    const etapa = config.etapas[indice];
    const acoes = $('#acoes');
    acoes.replaceChildren();
    if (concluida) {
        const proxima = config.etapas[indice + 1];
        acoes.append(criarBotao(proxima ? `Próxima: ${proxima.titulo}` : 'Ver o que aprendi', 'botao principal', () => (proxima ? irParaEtapa(config.etapas.indexOf(proxima)) : mostrarFinal())));
        return;
    }
    if (!etapa.objetivos?.length) return;
    const restam = etapa.dicas.length - dicasDadas;
    const texto = restam ? (dicasDadas ? 'Mais uma dica' : 'Quero uma dica') : 'Mostrar a solução';
    const botao = criarBotao(texto, `botao${falhas >= 2 ? ' chamando' : ''}`, restam ? darDica : mostrarSolucao);
    acoes.append(botao, criarBotao('Recomeçar a etapa', 'botao discreto', recomecar));
}

function darDica() {
    const etapa = config.etapas[indice];
    const dica = escrever(criar('li'), etapa.dicas[dicasDadas]);
    $('#dicas').append(dica);
    dicasDadas++;
    falhas = 0;
    oferecerAcoes();
    dica.scrollIntoView({ block: 'center', behavior: 'smooth' });
    $('#acoes button').focus({ preventScroll: true });
}

function trocarCodigo(codigo) {
    const antes = editor.codigo;
    editor.codigo = codigo;
    codigoMudou(codigo);
    editor.acender(linhasNovas(antes, codigo));
    const desfazer = criarBotao('Desfazer', 'botao discreto', function() {
        editor.codigo = antes;
        codigoMudou(antes);
        desfazer.remove();
    });
    $('#acoes').append(desfazer);
}

function mostrarSolucao() {
    oferecerAcoes();
    trocarCodigo(config.etapas[indice].solucao);
    falar('Aqui está um jeito de fazer. As linhas novas estão acesas: leia cada uma e tente explicar o que ela faz. Depois, execute.');
}

function recomecar() {
    oferecerAcoes();
    trocarCodigo(codigoAnterior(indice));
}

function limparConsole() {
    $('#console').hidden = true;
    $('#console-saida').replaceChildren();
}

function mostrarNoConsole({ nivel = 'log', texto = '' }) {
    const painel = $('#console');
    const saida = $('#console-saida');
    painel.hidden = false;
    const item = criar('li', `log-${nivel}`, texto);
    saida.append(item);
    saida.scrollTop = saida.scrollHeight;
}

$('#executar').addEventListener('click', executar);
$('#passo-a-passo').addEventListener('click', executarPassoAPasso);
$('#lista').addEventListener('click', mostrarLista);
$('#voltar-lista').addEventListener('click', () => listaAtual && mostrarListaExercicios());
$('#limpar-console').addEventListener('click', limparConsole);
telaEstreita.addEventListener('change', atualizarPosicaoTutor);

// Fica no fim do módulo: o ?livre usa constantes declaradas ao longo do arquivo.
iniciar();
