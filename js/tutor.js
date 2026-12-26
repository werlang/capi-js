import { criar, criarBotao, escrever } from './texto.js';
import { ajudaPara, codigoDePartida, linhasNovas, objetivosNoCodigo, validarConfig } from './regras.js';
import { Capi } from './capi.js';
import { chaveProgresso, montarPaginaDoConfig, resolverOrigemUrl } from './carregador.js';
import { criarBloco } from './blocos.js';
import { Depurador } from './depurador.js';
import { Editor } from './editor.js';
import { explicarErro } from './erros.js';
import { Palco } from './palco.js';
import { conferirTutorial } from './conferencia.js';

const $ = seletor => document.querySelector(seletor);
const poucoMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const telaEstreita = matchMedia('(max-width: 860px)');
const PAUSA_PARA_AJUDAR = 6000;

const editor = new Editor($('#editor'), { aoMudar: codigoMudou, aoExecutar: executar });
const capi = new Capi($('#capi'), { calmo: poucoMovimento });
const palco = new Palco($('#pagina'));
const depurador = new Depurador({ editor, palco, controles: $('#depurador'), variaveis: $('#variaveis') });

let embutido = false;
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
let ultimaAjuda = '';

iniciar();

async function buscarTexto(url) {
    const resposta = await fetch(url, { cache: 'no-store' });
    if (!resposta.ok) throw new Error(`Não consegui carregar ${url} (${resposta.status}).`);
    return resposta.text();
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
        await mostrarInicio();
        return;
    }

    try {
        const textoJson = await buscarTexto(origem.urlJson);
        const lido = JSON.parse(textoJson);
        const problemas = validarConfig(lido);
        if (problemas.length) {
            mostrarProblemas('O tutor.json precisa de ajustes:', problemas);
            return;
        }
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

async function abrirTutorial({ novoConfig, novaPagina, idOrigem = '', conferir = false }) {
    config = novoConfig;
    pagina = novaPagina;
    document.title = `${config.titulo} | Tutor JS`;
    $('#nome-exercicio').textContent = config.titulo;
    $('#nome-tutor').textContent = config.tutor?.nome ?? 'Capi';
    document.body.classList.remove('sem-tutorial');
    $('#voltar-inicio').hidden = embutido;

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
    chave = chaveProgresso(idOrigem, config);
    progresso = { feitas: [], codigos: {}, atual: null };
    lerProgresso();
    const guardada = config.etapas.findIndex(etapa => etapa.id === progresso.atual);
    if (guardada >= 0) entrar(guardada);
    else mostrarAbertura();
}

async function abrirDeTexto(texto, { conferir = false, mostrarErro }) {
    const limpo = String(texto ?? '').trim();
    if (!limpo) {
        mostrarErro(['Cole ou envie um arquivo tutor.json antes de abrir.']);
        return;
    }
    let lido;
    try {
        lido = JSON.parse(limpo);
    } catch (erro) {
        mostrarErro([`JSON inválido: ${erro.message}`]);
        return;
    }
    const problemas = validarConfig(lido);
    if (problemas.length) {
        mostrarErro(problemas);
        return;
    }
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
    blocos.forEach(bloco => bloco.parar?.());
    blocos = [];
    document.querySelectorAll('.confete').forEach(papel => papel.remove());
    indice = -1;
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
    $('#acoes').append(criarBotao('Rever as etapas', 'botao', mostrarLista));
    progresso.atual = null;
    guardar();
    comemorar();
}

async function mostrarInicio() {
    clearTimeout(relogioAjuda);
    blocos.forEach(bloco => bloco.parar?.());
    blocos = [];
    document.querySelectorAll('.confete').forEach(papel => papel.remove());
    indice = -1;
    config = undefined;
    pagina = undefined;
    document.title = 'Tutor JS';
    $('#nome-exercicio').textContent = 'Tutor JS';
    $('#titulo').textContent = 'Abrir um tutorial';
    $('#contagem').textContent = '';
    $('#trilha').replaceChildren();
    $('#acoes').replaceChildren();
    $('#conteudo').replaceChildren();
    $('#voltar-inicio').hidden = true;
    $('#lista').hidden = true;
    document.body.classList.add('sem-codigo', 'sem-tutorial');
    falar('Oi! Envie um arquivo tutor.json, cole da área de transferência ou escolha um exemplo.');

    const carregador = criar('section', 'carregador');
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

    // Área de upload e arrastar-e-soltar.
    const entradaArquivo = criar('input');
    entradaArquivo.type = 'file';
    entradaArquivo.accept = '.json,application/json';
    entradaArquivo.className = 'so-leitor';
    entradaArquivo.id = 'arquivo-json';

    const zonaArquivo = criar('div', 'zona-arquivo');
    const textoZona = criar('p', '', 'Arraste um arquivo tutor.json aqui ou use o botão abaixo.');
    const botoesAcao = criar('div', 'acoes-carregador');
    const botaoUpload = criarBotao('Enviar arquivo .json', 'botao principal', () => entradaArquivo.click());
    const botaoColar = criarBotao('Colar da área de transferência', 'botao', async () => {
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
            await abrirDeTexto(texto, { mostrarErro });
        } catch {
            areaColar.open = true;
            campoJson.focus();
            mostrarErro([], 'Não foi possível ler a área de transferência automaticamente. Cole com Ctrl+V no campo abaixo.');
        }
    });

    botoesAcao.append(botaoUpload, botaoColar);
    zonaArquivo.append(entradaArquivo, textoZona, botoesAcao);

    const lerArquivo = async arquivo => {
        if (!arquivo) return;
        feedback.replaceChildren();
        try {
            const texto = await arquivo.text();
            await abrirDeTexto(texto, { mostrarErro });
        } catch {
            mostrarErro(['Não consegui ler o arquivo selecionado.']);
        }
    };

    entradaArquivo.addEventListener('change', () => {
        lerArquivo(entradaArquivo.files?.[0]);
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
        lerArquivo(evento.dataTransfer?.files?.[0]);
    });

    // Área manual de colar JSON (fallback e modo professor).
    const areaColar = criar('details', 'colar-json');
    areaColar.append(criar('summary', '', 'Colar JSON manualmente'));
    const campoJson = criar('textarea');
    campoJson.rows = 8;
    campoJson.placeholder = '{\n    "versao": 1,\n    "titulo": "Meu exercício",\n    "html": "...",\n    ...\n}';
    campoJson.setAttribute('aria-label', 'Conteúdo JSON do tutorial');
    const botoesColar = criar('div', 'acoes-carregador');
    const abrirManual = criarBotao('Abrir tutorial', 'botao principal', () => abrirDeTexto(campoJson.value, { mostrarErro }));
    const conferirManual = criarBotao('Conferir soluções (professor)', 'botao', () => abrirDeTexto(campoJson.value, { conferir: true, mostrarErro }));
    botoesColar.append(abrirManual, conferirManual);
    areaColar.append(campoJson, botoesColar);

    carregador.append(zonaArquivo, areaColar, feedback);
    $('#conteudo').append(carregador);

    // Exemplos incluídos no repositório (se o catálogo não carregar, upload/colar continuam funcionando).
    try {
        const resposta = await fetch('catalogo.json', { cache: 'no-store' });
        if (!resposta.ok) return;
        const catalogo = await resposta.json();
        if (!Array.isArray(catalogo) || !catalogo.length) return;
        const secaoExemplos = criar('section', 'exemplos-prontos');
        const lista = criar('ol', 'lista-etapas');
        catalogo.forEach(function({ pasta, titulo, assunto }) {
            const item = criar('li');
            const link = criar('a', 'etapa');
            link.href = `?exercicio=${encodeURIComponent(pasta).replaceAll('%2F', '/')}`;
            link.append(criar('span', 'marca', '▸'), criar('strong', '', titulo), criar('span', 'aprende', assunto));
            item.append(link);
            lista.append(item);
        });
        secaoExemplos.append(criar('h3', '', 'Exemplos prontos'), lista);
        $('#conteudo').append(secaoExemplos);
    } catch {
        // Sem catálogo disponível, o usuário ainda pode enviar ou colar o JSON.
    }
}

function mostrarProblemas(frase, problemas) {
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
    limparTela({ titulo: etapa.titulo, contagem: `Etapa ${novoIndice + 1} de ${config.etapas.length}`, comCodigo: temCodigo });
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

        editor.codigo = progresso.codigos[etapa.id] ?? codigoAnterior(novoIndice);
        $('#estado-pagina').textContent = '';
        palco.rodar({ ...pagina, codigo: '' });
        depurador.limpar();
        editor.marcarTrechos(etapa.paradas ?? []);
        marcarNoCodigo();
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
    const prontos = objetivosNoCodigo(etapa, editor.codigo);
    etapa.objetivos.filter(objetivo => objetivo.padrao).forEach(objetivo => marcar(objetivo.id, prontos.includes(objetivo.id)));
}

function codigoMudou(codigo) {
    if (indice < 0) return;
    const etapa = config.etapas[indice];
    progresso.codigos[etapa.id] = codigo;
    guardar();
    marcarNoCodigo();
    // A gravação é do código antigo.
    depurador.sair();
    // Quando o aluno para de digitar, o tutor olha se há um engano conhecido.
    clearTimeout(relogioAjuda);
    relogioAjuda = setTimeout(function() {
        if (executando || concluida) return;
        const conhecidas = { ajudas: (etapa.ajudas ?? []).filter(ajuda => ajuda.seCodigo && !ajuda.seErro) };
        const ajuda = ajudaPara(conhecidas, editor.codigo);
        if (ajuda && ajuda !== ultimaAjuda) falar(ajuda, 'pensando');
        ultimaAjuda = ajuda;
    }, PAUSA_PARA_AJUDAR);
}

async function executar() {
    if (executando || indice < 0) return;
    const etapa = config.etapas[indice];
    if (!etapa.objetivos?.length) return;
    clearTimeout(relogioAjuda);
    executando = true;
    $('#executar').disabled = true;
    const naPagina = etapa.objetivos.filter(objetivo => !objetivo.padrao);
    naPagina.forEach(objetivo => marcar(objetivo.id, false));
    if (naPagina.length) falar('Olho na página: vou testar como um visitante faria.');
    $('#estado-pagina').textContent = 'Testando...';
    if (telaEstreita.matches) $('#area-pagina').scrollIntoView({ behavior: 'smooth' });

    depurador.comecar({ testando: true });
    const respostas = new Map();
    const { fim, erro } = await palco.rodar({
        ...pagina,
        codigo: editor.codigo,
        roteiro: etapa.roteiro ?? [],
        ritmo: poucoMovimento ? 0.3 : 1,
        gravar: true
    }, {
        aoPassar: lote => depurador.receber(lote),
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
        const ajuda = ajudaPara({ ajudas: (etapa.ajudas ?? []).filter(item => item.seErro) }, editor.codigo, erro.mensagem);
        falar(ajuda || explicarErro(erro), 'pensando');
        if (erro.linha) editor.acender([erro.linha]);
    } else {
        const falta = etapa.objetivos.find(objetivo => !objetivo.extra && !cumpridos.has(objetivo.id));
        if (!falta) {
            falar('O código está certo. Falta só resolver a atividade aqui embaixo.', 'feliz');
            blocos.find(bloco => bloco.pendente())?.elemento.scrollIntoView({ block: 'center', behavior: 'smooth' });
        } else {
            const ajuda = ajudaPara({ ajudas: (etapa.ajudas ?? []).filter(item => !item.seErro) }, editor.codigo);
            const recebido = respostas.get(falta.id)?.recebido ?? 'nada';
            falar(ajuda || falta.erro?.replaceAll('{recebido}', recebido.replaceAll('`', "'")) || `Ainda falta: ${falta.texto}`, 'pensando');
        }
    }
    oferecerAcoes();
}

/** Roda sem testar, parando para o aluno olhar cada linha. */
function executarPassoAPasso() {
    if (executando || indice < 0) return;
    clearTimeout(relogioAjuda);
    $('#estado-pagina').textContent = '';
    depurador.comecar({ passoAPasso: true });
    palco.rodar({ ...pagina, codigo: editor.codigo, gravar: true }, {
        aoPassar: lote => depurador.receber(lote),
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

function voltarInicio() {
    try {
        history.replaceState(null, '', location.pathname);
    } catch {
        // Em contextos restritos, apenas troca a tela.
    }
    mostrarInicio();
}

$('#executar').addEventListener('click', executar);
$('#passo-a-passo').addEventListener('click', executarPassoAPasso);
$('#lista').addEventListener('click', mostrarLista);
$('#voltar-inicio').addEventListener('click', voltarInicio);
