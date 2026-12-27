import { criar, criarBotao, escrever } from './texto.js';
import { montarPedidoPalco } from './carregador.js';
import { pintarCodigo } from './editor.js';
import { Palco } from './palco.js';

/**
 * Cada tipo de bloco do JSON vira uma função aqui. Todas recebem (bloco, contexto) e devolvem:
 * - elemento: o que aparece na página;
 * - pendente(): se o aluno ainda precisa resolver o bloco para concluir a etapa;
 * - revelar(): opcional, chamado quando a etapa é cumprida;
 * - parar(): opcional, chamado ao sair da etapa.
 *
 * Para criar um tipo novo: escreva a função, registre-a em FABRICAS e inclua
 * o nome e as exigências dele em regras.js.
 */
const FABRICAS = { info, quiz, aposta, animacao, ordenar, experimento };

export function criarBloco(bloco, contexto) {
    const pronto = FABRICAS[bloco.tipo](bloco, contexto);
    pronto.elemento.classList.add('bloco', `bloco-${bloco.tipo}`);
    return { pendente: () => false, ...pronto };
}

function info(bloco, { config } = {}) {
    const elemento = criar('details');
    elemento.append(escrever(criar('summary'), bloco.titulo), escrever(criar('p'), bloco.texto));
    if (bloco.codigo) {
        const codigo = criar('pre', 'codigo');
        pintarCodigo(codigo, bloco.codigo, [], config?.linguagem ?? 'js');
        elemento.append(codigo);
    }
    return { elemento };
}

/** Monta pergunta e botões; quem chama decide o que cada escolha faz. */
function montarPergunta(bloco, aoEscolher, linguagem = 'js') {
    const elemento = criar('section');
    const retorno = criar('p', 'retorno');
    retorno.setAttribute('role', 'status');
    const opcoes = criar('div', 'opcoes');
    const botoes = bloco.opcoes.map(function(opcao, indice) {
        const botao = criarBotao('', 'opcao', () => aoEscolher(indice));
        escrever(botao, opcao.texto ?? opcao);
        botao.setAttribute('aria-pressed', 'false');
        opcoes.append(botao);
        return botao;
    });
    elemento.append(escrever(criar('h3'), bloco.pergunta));
    if (bloco.codigo) {
        const codigo = criar('pre', 'codigo');
        pintarCodigo(codigo, bloco.codigo, [], linguagem);
        elemento.append(codigo);
    }
    elemento.append(opcoes, retorno);
    return { elemento, botoes, retorno };
}

function quiz(bloco, { aoResolver, reagir, config }) {
    let resolvido = false;
    const { elemento, botoes, retorno } = montarPergunta(bloco, function(indice) {
        if (resolvido) return;
        const acertou = indice === bloco.correta;
        botoes[indice].classList.add(acertou ? 'certa' : 'errada');
        botoes[indice].setAttribute('aria-pressed', 'true');
        escrever(retorno, bloco.opcoes[indice].retorno);
        reagir(acertou ? 'feliz' : 'pensando');
        if (!acertou) {
            botoes[indice].disabled = true;
            return;
        }
        resolvido = true;
        botoes.forEach(botao => { botao.disabled = true; });
        aoResolver();
    }, config?.linguagem ?? 'js');
    return { elemento, pendente: () => !resolvido };
}

function aposta(bloco, { config } = {}) {
    let escolhida = -1;
    let revelada = false;
    const { elemento, botoes, retorno } = montarPergunta(bloco, function(indice) {
        if (revelada) return;
        escolhida = indice;
        botoes.forEach((botao, i) => botao.setAttribute('aria-pressed', String(i === indice)));
        retorno.textContent = 'Aposta feita. Execute o código para descobrir.';
    }, config?.linguagem ?? 'js');
    elemento.prepend(criar('p', 'etiqueta', 'Aposte antes de executar'));
    return {
        elemento,
        revelar() {
            if (revelada) return;
            revelada = true;
            botoes.forEach(botao => { botao.disabled = true; });
            botoes[bloco.correta].classList.add('certa');
            if (escolhida >= 0 && escolhida !== bloco.correta) botoes[escolhida].classList.add('errada');
            const comeco = escolhida < 0 ? '' : escolhida === bloco.correta ? '**Você acertou.** ' : '**Não foi desta vez.** ';
            escrever(retorno, comeco + bloco.porque);
        }
    };
}

/** Mostra um código sendo executado linha a linha, com a memória e a tela ao lado. */
function animacao(bloco, { config } = {}) {
    let atual = 0;
    let relogio = null;
    const elemento = criar('section');
    const codigo = criar('pre', 'codigo');
    const memoria = criar('div', 'memoria');
    const tela = criar('div', 'tela-mini');
    const nota = criar('p', 'nota');
    nota.setAttribute('role', 'status');
    const contagem = criar('span', 'contagem');
    const voltar = criarBotao('Anterior', 'botao pequeno', () => irPara(atual - 1));
    const tocar = criarBotao('Assistir', 'botao pequeno', alternar);
    const avancar = criarBotao('Próximo', 'botao pequeno', () => irPara(atual + 1));

    function parar() {
        clearInterval(relogio);
        relogio = null;
        tocar.textContent = 'Assistir';
    }

    function alternar() {
        if (relogio) {
            parar();
            return;
        }
        if (atual === bloco.quadros.length - 1) mostrar(0);
        tocar.textContent = 'Pausar';
        relogio = setInterval(function() {
            mostrar(atual + 1);
            if (atual === bloco.quadros.length - 1) parar();
        }, 2600);
    }

    function irPara(indice) {
        parar();
        mostrar(indice);
    }

    function mostrar(indice) {
        const anterior = bloco.quadros[atual];
        atual = indice;
        const quadro = bloco.quadros[atual];
        pintarCodigo(codigo, bloco.codigo, [quadro.linha], config?.linguagem ?? 'js');
        escrever(nota, quadro.nota);
        const memoriaAnterior = anterior.memoria && typeof anterior.memoria === 'object' && !Array.isArray(anterior.memoria) ? anterior.memoria : {};
        const mapaMemoria = quadro.memoria && typeof quadro.memoria === 'object' && !Array.isArray(quadro.memoria) ? quadro.memoria : {};
        memoria.replaceChildren(...Object.entries(mapaMemoria).map(function([nome, valor]) {
            const caixa = criar('div', 'caixa');
            const mudou = JSON.stringify(memoriaAnterior[nome]) !== JSON.stringify(valor);
            if (mudou) caixa.classList.add('mudou');
            caixa.append(criar('span', 'caixa-nome', nome), criar('span', 'caixa-valor', /^<.*>$/.test(valor) ? valor : JSON.stringify(valor)));
            return caixa;
        }));
        tela.hidden = quadro.tela === undefined;
        tela.replaceChildren(criar('span', 'caixa-nome', 'na tela'), criar('span', 'tela-valor', String(quadro.tela ?? '')));
        contagem.textContent = `${atual + 1} de ${bloco.quadros.length}`;
        voltar.disabled = atual === 0;
        avancar.disabled = atual === bloco.quadros.length - 1;
    }

    if (bloco.titulo) elemento.append(escrever(criar('h3'), bloco.titulo));
    const estado = criar('div', 'estado');
    estado.append(memoria, tela);
    const controles = criar('div', 'controles');
    controles.append(voltar, tocar, avancar, contagem);
    elemento.append(codigo, estado, nota, controles);
    mostrar(0);
    return { elemento, parar };
}

/** Quebra-cabeça: tocar nas linhas na ordem em que elas devem ficar. */
function ordenar(bloco, { aoResolver, reagir }) {
    let resolvido = false;
    let escolhidas = [];
    // Embaralha uma vez; se cair na ordem certa, inverte.
    const pecas = bloco.linhas.map(texto => ({ texto, sorte: Math.random() })).sort((a, b) => a.sorte - b.sorte);
    if (pecas.every((peca, i) => peca.texto === bloco.linhas[i])) pecas.reverse();

    const elemento = criar('section');
    const resposta = criar('div', 'resposta');
    const monte = criar('div', 'monte');
    const retorno = criar('p', 'retorno');
    retorno.setAttribute('role', 'status');

    function desenhar(focar) {
        const criarPeca = (peca, aoClicar) => {
            const botao = criarBotao(peca.texto, 'peca', aoClicar);
            botao.disabled = resolvido;
            return botao;
        };
        resposta.replaceChildren(...escolhidas.map(peca => criarPeca(peca, function() {
            escolhidas = escolhidas.filter(outra => outra !== peca);
            retorno.textContent = '';
            desenhar(true);
        })));
        monte.replaceChildren(...pecas.filter(peca => !escolhidas.includes(peca)).map(peca => criarPeca(peca, function() {
            escolhidas.push(peca);
            conferir();
            desenhar(true);
        })));
        if (!escolhidas.length) resposta.append(criar('p', 'vazio', 'Toque nas linhas abaixo, na ordem certa.'));
        if (focar) (monte.querySelector('button') ?? resposta.querySelector('button'))?.focus({ preventScroll: true });
    }

    function conferir() {
        if (escolhidas.length < pecas.length) return;
        const errada = escolhidas.findIndex((peca, i) => peca.texto !== bloco.linhas[i]);
        if (errada >= 0) {
            retorno.textContent = `Até a linha ${errada} está certo. Toque numa linha para tirá-la e troque a partir da ${errada + 1}ª.`;
            if (!errada) retorno.textContent = 'A primeira linha já não é essa. Toque nela para tirá-la.';
            reagir('pensando');
            return;
        }
        resolvido = true;
        escrever(retorno, bloco.retorno);
        resposta.classList.add('certa');
        reagir('feliz');
        aoResolver();
    }

    elemento.append(escrever(criar('h3'), bloco.pedido), resposta, monte, retorno);
    desenhar();
    return { elemento, pendente: () => !resolvido };
}

/** Uma página pequena, já funcionando, para mexer antes de programar. */
function experimento(bloco, { config, pagina }) {
    const elemento = criar('section');
    const lugar = criar('div', 'moldura');
    lugar.style.height = `${Math.min(Math.max(bloco.altura ?? 200, 80), 600)}px`;
    elemento.append(escrever(criar('h3'), bloco.convite), lugar);
    const palco = new Palco(lugar, 'Experimento para mexer');
    // "pagina": true mostra o exercício já terminado.
    const ultimaSolucao = config.etapas.findLast(etapa => etapa.solucao !== undefined)?.solucao ?? '';
    const pedido = bloco.pagina
        ? montarPedidoPalco(pagina, ultimaSolucao, config.linguagem ?? 'js')
        : { base: pagina.base, html: bloco.html, css: `body{margin:0;padding:16px;font:16px system-ui,sans-serif}button,input{font:inherit;padding:8px 12px}${bloco.css ?? ''}`, codigo: bloco.js ?? '' };
    palco.rodar(pedido);
    return { elemento };
}
