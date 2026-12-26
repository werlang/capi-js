import { criar, criarBotao, escrever } from './texto.js';

/**
 * Passo a passo sobre uma gravação. Cada "lote" é o que rodou de uma vez: o começo do
 * programa, um clique, um temporizador. O aluno anda pelos passos do lote, inclusive para trás.
 */
export class Depurador {
    #editor;
    #palco;
    #controles;
    #variaveis;
    #lote = null;
    #fila = [];
    #indice = 0;
    #anteriores = new Map();
    /** Sem pontos de parada, o passo a passo para no começo de cada lote. */
    #passoAPasso = false;
    /** Durante o teste do tutor, os valores aparecem, mas nada para. */
    #testando = false;
    #situacao = criar('p', 'situacao');
    #botoes;

    constructor({ editor, palco, controles, variaveis }) {
        this.#editor = editor;
        this.#palco = palco;
        this.#controles = controles;
        this.#variaveis = variaveis;
        this.#botoes = {
            voltar: criarBotao('Voltar', 'botao pequeno', () => this.#mostrar(this.#indice - 1)),
            proximo: criarBotao('Próximo passo', 'botao pequeno principal', () => this.#avancar()),
            continuar: criarBotao('Continuar', 'botao pequeno', () => this.#continuar()),
            sair: criarBotao('Sair', 'botao pequeno discreto', () => this.sair())
        };
        this.#botoes.continuar.title = 'Vai até o próximo ponto de parada';
        this.#situacao.setAttribute('role', 'status');
        controles.append(this.#situacao, ...Object.values(this.#botoes));
        this.limpar();
    }

    /** Prepara para uma nova execução. */
    comecar({ passoAPasso = false, testando = false } = {}) {
        this.sair();
        this.#passoAPasso = passoAPasso;
        this.#testando = testando;
        this.#anteriores.clear();
        if (passoAPasso) this.#esperar();
    }

    /** O teste acabou: a partir daqui os pontos de parada valem. */
    liberar() {
        this.#testando = false;
    }

    receber(lote) {
        if (this.#lote) {
            if (this.#fila.length < 200) this.#fila.push(lote);
            return;
        }
        const pontos = this.#editor.pontos;
        const parada = pontos.size
            ? lote.passos.findIndex(passo => pontos.has(passo.linha))
            : this.#passoAPasso ? 0 : -1;
        if (this.#testando || parada < 0 || !lote.passos.length) {
            this.#listar(lote.agora);
            return;
        }
        this.#lote = lote;
        this.#mostrar(parada);
        // Só rouba o foco de quem pediu para depurar ou marcou uma parada.
        this.#botoes.proximo.focus({ preventScroll: true });
    }

    /** Fecha o passo a passo e devolve a página de verdade. */
    sair() {
        this.#lote = null;
        this.#fila = [];
        this.#passoAPasso = false;
        this.#controles.hidden = true;
        this.#editor.parar(null);
        this.#palco.mostrarFoto(null);
    }

    /** Esquece tudo, ao trocar de etapa. */
    limpar() {
        this.sair();
        this.#anteriores.clear();
        this.#variaveis.replaceChildren(criar('p', 'vazio', 'Elas aparecem aqui quando o código roda.'));
    }

    #mostrar(indice) {
        const { passos, fotos, cortado } = this.#lote;
        this.#indice = indice;
        const passo = passos[indice];
        this.#controles.hidden = false;
        this.#editor.parar(passo.linha);
        this.#palco.mostrarFoto(fotos[passo.foto]);
        this.#listar(passo.variaveis);
        const ultimo = indice === passos.length - 1;
        escrever(this.#situacao, `**Linha ${passo.linha}** é a próxima${ultimo && cortado ? '. A gravação para aqui, porque são passos demais' : ''}`);
        this.#botoes.voltar.disabled = indice === 0;
        this.#botoes.proximo.disabled = false;
        this.#botoes.continuar.disabled = false;
    }

    #avancar() {
        if (this.#indice + 1 < this.#lote.passos.length) this.#mostrar(this.#indice + 1);
        else this.#terminarLote();
    }

    #continuar() {
        const proxima = this.#lote.passos.findIndex((passo, i) => i > this.#indice && this.#editor.pontos.has(passo.linha));
        if (proxima >= 0) this.#mostrar(proxima);
        else this.#terminarLote();
    }

    #terminarLote() {
        const { agora } = this.#lote;
        const passoAPasso = this.#passoAPasso;
        const fila = this.#fila;
        this.sair();
        this.#passoAPasso = passoAPasso;
        this.#listar(agora);
        if (passoAPasso) this.#esperar();
        fila.forEach(lote => this.receber(lote));
    }

    #esperar() {
        this.#controles.hidden = false;
        this.#situacao.textContent = this.#editor.pontos.size
            ? 'Mexa na página: eu paro nas linhas marcadas'
            : 'Mexa na página: eu paro quando algum código rodar';
        ['voltar', 'proximo', 'continuar'].forEach(nome => { this.#botoes[nome].disabled = true; });
    }

    /** Mostra as variáveis, separando as que só existem dentro da função ou bloco atual. */
    #listar(variaveis) {
        const grupos = [['Do programa', variaveis.filter(([, , local]) => !local)], ['Só deste bloco', variaveis.filter(([, , local]) => local)]];
        const partes = [];
        grupos.filter(([, lista]) => lista.length).forEach(([nome, lista]) => {
            const tabela = criar('dl');
            lista.forEach(([variavel, valor, local]) => {
                const linha = criar('div', 'variavel');
                const chave = `${local}:${variavel}`;
                if (this.#anteriores.get(chave) !== valor) linha.classList.add('mudou');
                linha.append(criar('dt', '', variavel), criar('dd', '', valor));
                tabela.append(linha);
            });
            partes.push(criar('h3', '', nome), tabela);
        });
        this.#anteriores = new Map(variaveis.map(([variavel, valor, local]) => [`${local}:${variavel}`, valor]));
        this.#variaveis.replaceChildren(...(partes.length ? partes : [criar('p', 'vazio', 'Nenhuma variável criada ainda.')]));
    }
}
