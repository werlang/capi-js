/**
 * Prepara o código do aluno para o passo a passo: antes de cada instrução, insere uma
 * chamada __passo(linha, variáveis). Nada muda de linha, então os erros do navegador
 * continuam apontando para o lugar certo. Não usa o DOM.
 *
 * É um leitor simples de JavaScript, suficiente para código de aula. Quando não entende
 * algo, devolve null e o código roda sem passo a passo.
 */

const SINAIS = /^(?:>>>=|\.\.\.|===|!==|\*\*=|<<=|>>=|>>>|&&=|\|\|=|\?\?=|=>|==|!=|<=|>=|&&|\|\||\?\?|\?\.(?!\d)|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<|>>|\*\*|[{}()[\];,<>+\-*/%&|^!~?:=.@#])/;
/** Palavras depois das quais ainda vem um valor. */
const PEDEM_VALOR = new Set(['return', 'typeof', 'case', 'in', 'of', 'instanceof', 'new', 'delete', 'void', 'throw', 'await', 'yield', 'else', 'do', 'let', 'const', 'var', 'extends']);

/** Fim de um texto entre crases, pulando os ${...} que houver dentro. */
function fimDaCrase(codigo, inicio) {
    let i = inicio + 1;
    while (i < codigo.length) {
        if (codigo[i] === '\\') i += 2;
        else if (codigo[i] === '`') return i + 1;
        else if (codigo[i] === '$' && codigo[i + 1] === '{') {
            let abertas = 1;
            i += 2;
            while (i < codigo.length && abertas) {
                const aspas = /^(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/.exec(codigo.slice(i));
                if (aspas) i += aspas[0].length;
                else if (codigo[i] === '`') i = fimDaCrase(codigo, i);
                else {
                    if (codigo[i] === '{') abertas++;
                    if (codigo[i] === '}') abertas--;
                    i++;
                }
            }
        } else i++;
    }
    throw new Error('crase aberta');
}

/** Separa o código em peças: nomes, números, textos e sinais. */
function separar(codigo) {
    const pecas = [];
    let i = 0;
    let linha = 1;
    let quebrou = false;
    while (i < codigo.length) {
        const resto = codigo.slice(i);
        const vazio = /^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)/.exec(resto);
        if (vazio) {
            const quebras = vazio[0].split('\n').length - 1;
            linha += quebras;
            quebrou ||= quebras > 0;
            i += vazio[0].length;
            continue;
        }
        const anterior = pecas.at(-1);
        const esperaValor = !anterior || (anterior.tipo === 'sinal' && ![')', ']', '}'].includes(anterior.texto)) || PEDEM_VALOR.has(anterior.texto);
        let tipo;
        let texto;
        if (resto[0] === '`') {
            tipo = 'valor';
            texto = codigo.slice(i, fimDaCrase(codigo, i));
        } else {
            const formas = [
                ['nome', /^[\p{L}_$][\p{L}\p{N}_$]*/u],
                ['valor', /^(?:\d[\w.]*|\.\d+)/],
                ['valor', /^(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/],
                ...(esperaValor ? [['valor', /^\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/\w*/]] : []),
                ['sinal', SINAIS]
            ];
            for (const [nome, forma] of formas) {
                texto = forma.exec(resto)?.[0];
                tipo = nome;
                if (texto) break;
            }
        }
        if (!texto) throw new Error(`símbolo estranho na linha ${linha}`);
        pecas.push({ tipo, texto, inicio: i, fim: i + texto.length, linha, quebrou });
        linha += texto.split('\n').length - 1;
        i += texto.length;
        quebrou = false;
    }
    return pecas;
}

/** Para cada parêntese, colchete ou chave, a posição do seu par. */
function casarPares(pecas) {
    const pares = new Map();
    const abertos = [];
    pecas.forEach(function({ tipo, texto }, i) {
        if (tipo !== 'sinal') return;
        if ('([{'.includes(texto)) abertos.push(i);
        if (')]}'.includes(texto)) {
            const par = abertos.pop();
            if (par === undefined || '([{'.indexOf(pecas[par].texto) !== ')]}'.indexOf(texto)) throw new Error('par trocado');
            pares.set(par, i);
            pares.set(i, par);
        }
    });
    if (abertos.length) throw new Error('par aberto');
    return pares;
}

/**
 * @param {string} codigo
 * @returns {{ codigo: string, linhas: number[] } | null} Código preparado e as linhas em que dá para parar.
 */
export function rastrear(codigo) {
    try {
        return new Leitor(codigo).preparar();
    } catch {
        return null;
    }
}

class Leitor {
    #codigo;
    #pecas;
    #pares;
    #k = 0;
    #insercoes = [];
    #linhas = new Set();

    constructor(codigo) {
        this.#codigo = codigo;
        this.#pecas = separar(codigo);
        this.#pares = casarPares(this.#pecas);
    }

    preparar() {
        const programa = { nomes: new Set(), pai: null };
        while (this.#k < this.#pecas.length) this.#instrucao(programa);
        let pronto = `__passo.ler=()=>${this.#leitura(programa)};`;
        let fim = 0;
        // As leituras só são escritas agora, com os nomes de cada bloco já conhecidos.
        this.#insercoes.sort((a, b) => a.lugar - b.lugar).forEach(({ lugar, escrever }) => {
            pronto += this.#codigo.slice(fim, lugar) + escrever();
            fim = lugar;
        });
        return { codigo: pronto + this.#codigo.slice(fim), linhas: [...this.#linhas].sort((a, b) => a - b) };
    }

    get #atual() {
        return this.#pecas[this.#k];
    }

    #ve(texto) {
        return this.#atual?.texto === texto && this.#atual.tipo !== 'valor';
    }

    #passar(texto) {
        if (!this.#ve(texto)) throw new Error(`esperava ${texto}`);
        return this.#pecas[this.#k++];
    }

    #inserir(lugar, escrever) {
        this.#insercoes.push({ lugar, escrever });
    }

    /** Lista de [nome, função que lê, é local]; cada leitura pode falhar sem afetar as outras. */
    #leitura(escopo) {
        const vistos = new Map();
        for (let e = escopo; e; e = e.pai) {
            e.nomes.forEach(nome => vistos.has(nome) || vistos.set(nome, e.pai ? 1 : 0));
        }
        return `[${[...vistos].map(([nome, local]) => `["${nome}",()=>${nome},${local}]`).join(',')}]`;
    }

    #marcar(lugar, linha, escopo) {
        this.#linhas.add(linha);
        this.#inserir(lugar, () => `;__passo(${linha},()=>${this.#leitura(escopo)});`);
    }

    /* ---------- Instruções ---------- */

    #instrucao(escopo, semMarca = false) {
        const peca = this.#atual;
        if (!peca) throw new Error('faltou uma instrução');
        const marcar = () => semMarca || this.#marcar(peca.inicio, peca.linha, escopo);
        const palavra = peca.tipo === 'nome' ? peca.texto : '';

        if (this.#ve(';')) {
            this.#k++;
        } else if (this.#ve('{')) {
            this.#bloco(escopo);
        } else if (palavra === 'function' || (palavra === 'async' && this.#pecas[this.#k + 1]?.texto === 'function')) {
            while (!this.#ve('{')) this.#pedaco(escopo);
            this.#pedaco(escopo);
        } else if (palavra === 'class') {
            escopo.nomes.add(this.#pecas[this.#k + 1].texto);
            while (!this.#ve('{')) this.#k++;
            this.#pedaco(escopo);
        } else if (palavra === 'if') {
            marcar();
            this.#k++;
            this.#pedaco(escopo);
            this.#corpo(escopo);
            if (this.#ve('else')) {
                this.#k++;
                this.#corpo(escopo);
            }
        } else if (palavra === 'for' || palavra === 'while') {
            marcar();
            this.#k++;
            if (this.#ve('await')) this.#k++;
            const laco = { nomes: new Set(), pai: escopo };
            const abre = this.#k;
            if (['let', 'const', 'var'].includes(this.#pecas[abre + 1]?.texto)) this.#nomesDaDeclaracao(abre + 2, this.#pares.get(abre), laco);
            this.#pedaco(laco);
            this.#corpo(laco, peca.linha);
        } else if (palavra === 'do') {
            marcar();
            this.#k++;
            this.#corpo(escopo, peca.linha);
            this.#passar('while');
            this.#pedaco(escopo);
            if (this.#ve(';')) this.#k++;
        } else if (palavra === 'try') {
            this.#k++;
            this.#bloco(escopo);
            if (this.#ve('catch')) {
                this.#k++;
                const captura = { nomes: new Set(), pai: escopo };
                if (this.#ve('(')) {
                    this.#nomesDoPadrao(this.#k + 1, this.#pares.get(this.#k), captura);
                    this.#pedaco(captura);
                }
                this.#bloco(captura);
            }
            if (this.#ve('finally')) {
                this.#k++;
                this.#bloco(escopo);
            }
        } else if (palavra === 'switch') {
            marcar();
            this.#k++;
            this.#pedaco(escopo);
            this.#passar('{');
            const casos = { nomes: new Set(), pai: escopo };
            while (!this.#ve('}')) {
                if (this.#ve('case') || this.#ve('default')) {
                    while (!this.#ve(':')) this.#pedaco(casos);
                    this.#k++;
                } else {
                    this.#instrucao(casos);
                }
            }
            this.#k++;
        } else if (palavra && this.#pecas[this.#k + 1]?.texto === ':') {
            marcar();
            this.#k += 2;
            this.#instrucao(escopo, true);
        } else {
            marcar();
            this.#simples(escopo);
        }
    }

    /** Corpo de if, else ou laço. Sem chaves, elas são acrescentadas para caber a marca. */
    #corpo(escopo, linhaDoLaco) {
        if (this.#ve('{')) {
            this.#bloco(escopo, { linhaDoLaco });
            return;
        }
        this.#inserir(this.#atual.inicio, () => '{');
        if (linhaDoLaco) this.#marcar(this.#atual.inicio, linhaDoLaco, escopo);
        this.#instrucao(escopo);
        this.#inserir(this.#pecas[this.#k - 1].fim, () => '}');
    }

    #bloco(pai, { linhaDoLaco, parametros, funcao } = {}) {
        const abre = this.#passar('{');
        const escopo = { nomes: new Set(parametros), pai, funcao };
        if (linhaDoLaco) this.#marcar(abre.fim, linhaDoLaco, escopo);
        while (!this.#ve('}')) this.#instrucao(escopo);
        const fecha = this.#pecas[this.#k++];
        if (funcao) this.#marcar(fecha.inicio, fecha.linha, escopo);
    }

    /** Uma declaração ou expressão, até o ponto e vírgula ou até a linha acabar. */
    #simples(escopo) {
        const primeira = this.#k;
        const texto = this.#atual.texto;
        while (this.#atual && !this.#ve('}')) {
            if (this.#ve(';')) {
                this.#k++;
                break;
            }
            if (this.#k > primeira && this.#atual.quebrou && this.#terminouNaLinha()) break;
            this.#pedaco(escopo);
        }
        if (this.#k === primeira) throw new Error('instrução vazia');
        if (['let', 'const', 'var'].includes(texto)) this.#nomesDaDeclaracao(primeira + 1, this.#k, escopo);
    }

    /** A regra do ponto e vírgula automático: a linha nova não continua a anterior. */
    #terminouNaLinha() {
        const antes = this.#pecas[this.#k - 1];
        const agora = this.#atual;
        if (['return', 'break', 'continue'].includes(antes.texto)) return true;
        const completa = antes.tipo === 'sinal' ? [')', ']', '}', '++', '--'].includes(antes.texto) : !PEDEM_VALOR.has(antes.texto);
        const continua = agora.tipo === 'sinal'
            ? !['++', '--', '!', '~', '{'].includes(agora.texto)
            : agora.texto[0] === '`' || ['in', 'instanceof', 'of'].includes(agora.texto);
        return completa && !continua;
    }

    /** Uma peça da expressão, ou um grupo inteiro. Entra nas funções que achar. */
    #pedaco(escopo) {
        const peca = this.#atual;
        if (!peca) throw new Error('acabou antes da hora');
        if (peca.tipo !== 'sinal' || !'([{'.includes(peca.texto)) {
            this.#k++;
            return;
        }
        const antes = this.#pecas[this.#k - 1]?.texto;
        if (peca.texto === '{' && (antes === ')' || antes === '=>')) {
            this.#bloco(escopo, { funcao: true, parametros: this.#parametros(this.#k - (antes === '=>' ? 2 : 1)) });
            return;
        }
        const fim = this.#pares.get(this.#k);
        this.#k++;
        while (this.#k < fim) this.#pedaco(escopo);
        this.#k = fim + 1;
    }

    /* ---------- Nomes ---------- */

    #parametros(ultima) {
        const escopo = { nomes: new Set() };
        if (this.#pecas[ultima].texto === ')') this.#nomesDoPadrao(this.#pares.get(ultima) + 1, ultima, escopo);
        else escopo.nomes.add(this.#pecas[ultima].texto);
        return escopo.nomes;
    }

    /** Nomes criados por let, const ou var: um padrão depois de cada vírgula. */
    #nomesDaDeclaracao(de, ate, escopo) {
        // var vale na função inteira; let e const, só no bloco.
        if (this.#pecas[de - 1].texto === 'var') while (escopo.pai && !escopo.funcao) escopo = escopo.pai;
        let esperaNome = true;
        for (let i = de; i < ate; i++) {
            const { tipo, texto } = this.#pecas[i];
            const grupo = tipo === 'sinal' && '([{'.includes(texto);
            if (esperaNome && tipo === 'nome') escopo.nomes.add(texto);
            if (esperaNome && grupo) this.#nomesDoPadrao(i + 1, this.#pares.get(i), escopo);
            esperaNome = tipo === 'sinal' && texto === ',';
            if (grupo) i = this.#pares.get(i);
        }
    }

    /** Nomes de parâmetros ou de { a, b: c } e [a, b], sem os valores padrão. */
    #nomesDoPadrao(de, ate, escopo) {
        for (let i = de; i < ate; i++) {
            const { tipo, texto } = this.#pecas[i];
            if (tipo === 'nome' && this.#pecas[i + 1]?.texto !== ':') escopo.nomes.add(texto);
            if (tipo === 'sinal' && '[{'.includes(texto)) {
                this.#nomesDoPadrao(i + 1, this.#pares.get(i), escopo);
                i = this.#pares.get(i);
            }
            if (tipo === 'sinal' && texto === '=') {
                while (i + 1 < ate && this.#pecas[i + 1].texto !== ',') {
                    i++;
                    if (this.#pecas[i].tipo === 'sinal' && '([{'.includes(this.#pecas[i].texto)) i = this.#pares.get(i);
                }
            }
        }
    }
}
