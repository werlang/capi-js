const PAUSA_PARA_DORMIR = 90000;
const HUMORES = ['feliz', 'pensando'];

/**
 * Dá vida à Capi: humor, fala, olhar, piscadas e soneca.
 * Só liga e desliga classes e variáveis no SVG; as animações ficam em capi.css.
 */
export class Capi {
    #desenho;
    #calmo;
    #humor = 'normal';
    #relogios = {};

    /** Com `calmo`, só o humor muda: nada pisca, olha em volta ou dorme. */
    constructor(desenho, { calmo = false } = {}) {
        this.#desenho = desenho;
        this.#calmo = calmo;
        if (calmo) return;

        addEventListener('pointermove', evento => this.#olharPara(evento.clientX, evento.clientY), { passive: true });
        for (const tipo of ['focusin', 'input']) addEventListener(tipo, evento => this.#olharElemento(evento.target));
        for (const tipo of ['pointermove', 'pointerdown', 'keydown']) addEventListener(tipo, () => this.#acordar(), { passive: true });

        this.#repetir('piscar', 2200, 5500, () => this.#gesto('piscando', 130));
        this.#repetir('orelha', 6000, 14000, () => this.#gesto('mexendo-orelha', 600));
        this.#acordar();
    }

    /** Muda a expressão. Repetir o mesmo humor recomeça a animação. */
    reagir(humor) {
        const classes = this.#desenho.classList;
        this.#humor = humor;
        classes.remove(...HUMORES);
        this.#desenho.getBoundingClientRect();
        if (HUMORES.includes(humor)) classes.add(humor);
        if (!this.#calmo) this.#acordar();
    }

    /** Mexe a boca por um tempo proporcional ao tamanho da fala. */
    falar(texto) {
        if (this.#calmo) return;
        this.#gesto('falando', Math.min(4200, 500 + String(texto ?? '').length * 28));
    }

    #gesto(classe, duracao) {
        clearTimeout(this.#relogios[classe]);
        this.#desenho.classList.add(classe);
        this.#relogios[classe] = setTimeout(() => this.#desenho.classList.remove(classe), duracao);
    }

    /** Repete uma ação em intervalos sorteados, para não parecer um relógio. */
    #repetir(nome, minimo, maximo, acao) {
        this.#relogios[nome] = setTimeout(() => {
            acao();
            this.#repetir(nome, minimo, maximo, acao);
        }, minimo + Math.random() * (maximo - minimo));
    }

    #olharElemento(alvo) {
        if (!alvo?.getBoundingClientRect) return;
        const area = alvo.getBoundingClientRect();
        this.#olharPara(area.left + area.width / 2, area.top + area.height / 2);
    }

    #olharPara(x, y) {
        const area = this.#desenho.getBoundingClientRect();
        const limitar = valor => Math.max(-1, Math.min(1, valor)).toFixed(2);
        this.#desenho.style.setProperty('--olhar-x', limitar((x - area.left - area.width / 2) / 260));
        this.#desenho.style.setProperty('--olhar-y', limitar((y - area.top - area.height * 0.4) / 260));
    }

    /** Desperta e reinicia a contagem da soneca. Ela só dorme com o humor normal, para não cochilar no meio de uma ajuda. */
    #acordar() {
        this.#desenho.classList.remove('dormindo');
        clearTimeout(this.#relogios.soneca);
        this.#relogios.soneca = setTimeout(() => {
            if (this.#humor === 'normal') this.#desenho.classList.add('dormindo');
        }, PAUSA_PARA_DORMIR);
    }
}
