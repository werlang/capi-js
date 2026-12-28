import { criar } from './texto.js';
import { rastrear } from './rastreador.js';

const PECAS_POR_LINGUAGEM = {
    js: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|`(?:\\.|[^`\\])*`?)|\b(const|let|var|function|return|if|else|for|while|of|in|new|true|false|null|undefined)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\()/g,
    css: /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(@[a-z-]+|!important|\b[a-z-]+(?=\s*:))|(#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|vh|vw|%|s|ms|deg|fr)?\b)|([A-Za-z-]+)(?=\()/g,
    html: /(<!--[\s\S]*?-->)|("(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?)|(<!DOCTYPE[^>]*>|<\/?[A-Za-z][\w-]*|\/?>)|\b([a-zA-Z_:][\w:.-]*)(?=\s*=)/gi
};
const CLASSES_POR_LINGUAGEM = {
    js: ['comentario', 'texto', 'palavra', 'numero', 'funcao'],
    css: ['comentario', 'texto', 'palavra', 'numero', 'funcao'],
    html: ['comentario', 'texto', 'palavra', 'funcao']
};
const ROTULO_LINGUAGEM = {
    js: 'Seu código JavaScript. Tab recua a linha; aperte Esc e depois Tab para sair do editor. F9 marca um ponto de parada na linha.',
    html: 'Seu código HTML. Tab recua a linha; aperte Esc e depois Tab para sair do editor.',
    css: 'Seu código CSS. Tab recua a linha; aperte Esc e depois Tab para sair do editor.'
};

/** Pinta o código, uma linha por elemento. */
export function pintarCodigo(lugar, codigo, acesas = [], linguagem = 'js') {
    const padrao = PECAS_POR_LINGUAGEM[linguagem] ?? PECAS_POR_LINGUAGEM.js;
    const classes = CLASSES_POR_LINGUAGEM[linguagem] ?? CLASSES_POR_LINGUAGEM.js;
    const linhas = [criar('span', 'linha')];
    const acrescentar = (texto, classe) => texto.split('\n').forEach(function(parte, indice) {
        if (indice) linhas.push(criar('span', 'linha'));
        if (parte) linhas.at(-1).append(classe ? criar('span', `cor-${classe}`, parte) : parte);
    });
    let fim = 0;
    for (const peca of codigo.matchAll(padrao)) {
        acrescentar(codigo.slice(fim, peca.index));
        const grupo = peca.slice(1).findIndex(item => item !== undefined);
        acrescentar(peca[0], grupo >= 0 ? classes[grupo] : '');
        fim = peca.index + peca[0].length;
    }
    acrescentar(codigo.slice(fim));
    acesas.forEach(numero => linhas[numero - 1]?.classList.add('acesa'));
    lugar.replaceChildren(...linhas);
}

/** Editor principal: usa CodeMirror 6 (via CDN) com fallback imediato/offline para o editor leve nativo. */
export class Editor {
    #lugar;
    #aoMudar;
    #aoExecutar;
    #aoCursor;
    #folha;
    #cm = null;
    #campo = criar('textarea');
    #pintura = criar('pre');
    #soltarTab = false;
    #relogio;
    #calha = criar('div', 'calha');
    #anterior = '';
    #parada = null;
    #acesas = [];
    #linguagem = 'js';
    #somenteLeitura = false;
    /** Linhas com ponto de parada. */
    pontos = new Set();

    constructor(lugar, { aoMudar, aoExecutar, aoCursor }) {
        this.#lugar = lugar;
        this.#aoMudar = aoMudar;
        this.#aoExecutar = aoExecutar;
        this.#aoCursor = aoCursor;
        this.#campo.spellcheck = false;
        this.#campo.setAttribute('aria-label', ROTULO_LINGUAGEM.js);
        this.#campo.setAttribute('autocapitalize', 'off');
        this.#pintura.setAttribute('aria-hidden', 'true');
        this.#folha = criar('div', 'folha');
        this.#folha.append(this.#pintura, this.#campo, this.#calha);
        lugar.append(this.#folha);

        this.#campo.addEventListener('input', evento => {
            this.#moverPontos(this.#campo.value);
            this.#pintar();
            aoMudar(this.codigo);
            avisarCursor(evento);
        });
        this.#campo.addEventListener('keydown', evento => {
            if ((evento.ctrlKey || evento.metaKey) && evento.key === 'Enter') {
                evento.preventDefault();
                aoExecutar();
            } else if (evento.key === 'F9') {
                evento.preventDefault();
                this.alternarPonto(this.#campo.value.slice(0, this.#campo.selectionStart).split('\n').length);
            } else if (this.#somenteLeitura) {
                return;
            } else if (evento.key === 'Escape') {
                this.#soltarTab = true;
            } else if (evento.key === 'Tab' && !evento.shiftKey && !this.#soltarTab) {
                evento.preventDefault();
                this.#inserir('    ');
            } else if (evento.key === 'Enter') {
                evento.preventDefault();
                this.#novaLinha();
            } else if (evento.key !== 'Shift') {
                this.#soltarTab = false;
            }
        });
        this.#campo.addEventListener('blur', () => { this.#soltarTab = false; });
        const avisarCursor = evento => {
            if (!this.#aoCursor) return;
            if (evento.type === 'keyup' && evento.key === 'Enter' && (evento.ctrlKey || evento.metaKey)) return;
            const inicio = this.#campo.selectionStart ?? 0;
            const fim = this.#campo.selectionEnd ?? inicio;
            const valor = this.#campo.value;
            const selecao = fim > inicio ? valor.slice(inicio, fim) : '';
            const linhaInicio = valor.lastIndexOf('\n', inicio - 1) + 1;
            const linhaFim = valor.indexOf('\n', inicio);
            const linha = valor.slice(linhaInicio, linhaFim === -1 ? valor.length : linhaFim);
            this.#aoCursor({ selecao, linha });
        };
        ['select', 'keyup', 'click'].forEach(evento => this.#campo.addEventListener(evento, avisarCursor));

        this.#ativarCodeMirror();
    }

    async #ativarCodeMirror() {
        try {
            const { criarEditorCodeMirror } = await import('./codemirror.js');
            const cm = await criarEditorCodeMirror(this.#lugar, {
                codigo: this.#campo.value,
                linguagem: this.#linguagem,
                pontos: this.pontos,
                parada: this.#parada,
                acesas: this.#acesas,
                aoMudar: novoCodigo => {
                    this.#campo.value = novoCodigo;
                    this.#moverPontos(novoCodigo);
                    this.#syncMarcas();
                    this.#aoMudar(novoCodigo);
                },
                aoExecutar: () => this.#aoExecutar(),
                aoAlternarPonto: linha => this.alternarPonto(linha),
                aoCursor: this.#aoCursor
            });
            this.#cm = cm;
            cm.definirCodigo(this.#campo.value);
            cm.definirLinguagem(this.#linguagem);
            cm.definirSomenteLeitura(this.#somenteLeitura);
            this.#folha.remove();
            this.#syncMarcas();
        } catch {
            // Sem internet ou CDN bloqueada, mantém o editor leve nativo.
        }
    }

    get codigo() {
        return this.#cm ? this.#cm.lerCodigo() : this.#campo.value;
    }

    set codigo(valor) {
        const texto = String(valor ?? '');
        this.#campo.value = texto;
        this.#moverPontos(texto);
        if (this.#cm) {
            this.#cm.definirCodigo(texto);
            this.#syncMarcas();
        } else {
            this.#pintar();
        }
    }

    /** Insere texto na posição do cursor (ou substitui a seleção atual) e foca o editor. */
    inserir(texto) {
        if (this.#somenteLeitura) return;
        if (this.#cm) {
            this.#cm.inserir(texto);
        } else {
            this.#campo.focus();
            this.#inserir(texto);
        }
    }

    /** Acende linhas por alguns segundos. */
    acender(linhas) {
        this.#acesas = linhas ?? [];
        this.#syncMarcas();
        clearTimeout(this.#relogio);
        this.#relogio = setTimeout(() => {
            this.#acesas = [];
            this.#syncMarcas();
        }, 5000);
    }

    /** Destaca a linha em que o passo a passo está; null tira o destaque. */
    parar(linha) {
        this.#parada = linha;
        this.#syncMarcas();
        if (!this.#cm) this.#pintura.children[linha - 1]?.scrollIntoView({ block: 'nearest' });
    }

    /** Troca a linguagem de destaque do editor (pontos de parada só valem para JS). */
    definirLinguagem(linguagem = 'js') {
        this.#linguagem = PECAS_POR_LINGUAGEM[linguagem] ? linguagem : 'js';
        if (this.#linguagem !== 'js') {
            this.pontos.clear();
            this.#parada = null;
        }
        this.#campo.setAttribute('aria-label', ROTULO_LINGUAGEM[this.#linguagem]);
        if (this.#cm) this.#cm.definirLinguagem(this.#linguagem);
        this.#syncMarcas();
    }

    definirSomenteLeitura(somenteLeitura) {
        this.#somenteLeitura = somenteLeitura;
        this.#campo.readOnly = somenteLeitura;
        this.#campo.setAttribute('aria-label', somenteLeitura
            ? 'Código de exemplo, somente leitura. F9 marca um ponto de parada na linha.'
            : ROTULO_LINGUAGEM[this.#linguagem]);
        this.#cm?.definirSomenteLeitura(somenteLeitura);
    }

    /** Põe ou tira um ponto de parada. Linha sem instrução passa a marca para a próxima que tenha. */
    alternarPonto(linha) {
        if (this.#linguagem !== 'js') return;
        if (this.pontos.has(linha)) this.pontos.delete(linha);
        else this.pontos.add(rastrear(this.codigo)?.linhas.find(possivel => possivel >= linha) ?? linha);
        this.#syncMarcas();
    }

    /** Marca as linhas que contêm um dos trechos. */
    marcarTrechos(trechos) {
        this.pontos.clear();
        this.codigo.split('\n').forEach((linha, i) => {
            if (trechos.some(trecho => linha.includes(trecho))) this.pontos.add(i + 1);
        });
        this.#syncMarcas();
    }

    #syncMarcas() {
        if (this.#cm) {
            this.#cm.atualizarMarcas({ pontos: this.pontos, parada: this.#parada, acesas: this.#acesas });
        } else {
            this.#pintar(this.#acesas);
        }
    }

    /** Quando linhas entram ou saem, os pontos acompanham o código deles. */
    #moverPontos(valor = this.#campo.value) {
        const antes = this.#anterior.split('\n');
        const agora = valor.split('\n');
        this.#anterior = valor;
        const diferenca = agora.length - antes.length;
        if (!this.pontos.size || !diferenca) return;
        let iguais = 0;
        while (iguais < antes.length && antes[iguais] === agora[iguais]) iguais++;
        const movidos = [...this.pontos].map(ponto => (ponto <= iguais ? ponto : ponto + diferenca));
        this.pontos = new Set(movidos.filter(ponto => ponto >= 1 && ponto <= agora.length));
    }

    #inserir(texto) {
        // execCommand é antigo, mas é o único jeito de manter o Ctrl+Z do navegador.
        if (!document.execCommand('insertText', false, texto)) {
            this.#campo.setRangeText(texto, this.#campo.selectionStart, this.#campo.selectionEnd, 'end');
            this.#campo.dispatchEvent(new Event('input'));
        }
    }

    /** Quebra a linha mantendo o recuo, com um nível a mais depois de abrir chave. */
    #novaLinha() {
        const antes = this.#campo.value.slice(0, this.#campo.selectionStart);
        const linha = antes.slice(antes.lastIndexOf('\n') + 1);
        this.#inserir(`\n${linha.match(/^\s*/)[0]}${/\{\s*$/.test(linha) ? '    ' : ''}`);
    }

    #pintar(acesas) {
        pintarCodigo(this.#pintura, this.#campo.value, acesas, this.#linguagem);
        this.#pintura.children[this.#parada - 1]?.classList.add('parada');
        const ehJs = this.#linguagem === 'js';
        this.#calha.replaceChildren(...[...this.#pintura.children].map((_, i) => {
            const linha = i + 1;
            if (!ehJs) return criar('span', '', String(linha));
            const marcada = this.pontos.has(linha);
            const botao = criar('button', marcada ? 'com-ponto' : '', String(linha));
            botao.type = 'button';
            // Fora da ordem do Tab, que teria uma parada por linha: no teclado, use F9.
            botao.tabIndex = -1;
            botao.setAttribute('aria-pressed', String(marcada));
            botao.setAttribute('aria-label', `Ponto de parada na linha ${linha}`);
            botao.title = 'Parar nesta linha (F9)';
            botao.addEventListener('click', () => this.alternarPonto(linha));
            return botao;
        }));
    }
}
