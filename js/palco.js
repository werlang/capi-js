import { corredor } from './corredor.js';
import { rastrear } from './rastreador.js';

const SILENCIO_MAXIMO = 6000;
let contador = 0;

/** Monta o documento do iframe: a página do exercício, sem os scripts dela, com o código do aluno. */
export function montarDocumento({ html = '', base, css = '', programa = corredor, ...dados }) {
    const pagina = new DOMParser().parseFromString(html, 'text/html');
    pagina.querySelectorAll('script, base').forEach(elemento => elemento.remove());

    if (base) {
        const enderecoBase = pagina.createElement('base');
        enderecoBase.href = base;
        pagina.head.prepend(enderecoBase);
    }
    if (!pagina.querySelector('meta[name="viewport"]')) {
        const viewport = pagina.createElement('meta');
        viewport.name = 'viewport';
        viewport.content = 'width=device-width, initial-scale=1.0';
        pagina.head.prepend(viewport);
    }
    if (css) {
        const estilo = pagina.createElement('style');
        estilo.textContent = css.replaceAll('</', '<\\/');
        pagina.head.append(estilo);
    }
    const script = pagina.createElement('script');
    // O "<" escapado impede que um texto do aluno feche a tag script.
    script.textContent = `(${programa.toString()})(${JSON.stringify(dados).replaceAll('<', '\\u003c')});`;
    pagina.body.append(script);
    return `<!DOCTYPE html>${pagina.documentElement.outerHTML}`;
}

/** Roda dentro da segunda moldura, que só mostra como a página estava em cada passo. */
function mostrador() {
    addEventListener('message', function({ data }) {
        document.body.className = data.classe;
        document.body.style.cssText = data.estilo;
        document.body.innerHTML = data.html;
    });
}

/** Uma moldura isolada onde a página do exercício roda. */
export class Palco {
    #lugar;
    #titulo;
    #cancelar = null;
    #pedido = null;
    #retrato = null;
    #foto = null;

    constructor(lugar, titulo = 'Página do exercício') {
        this.#lugar = lugar;
        this.#titulo = titulo;
    }

    /**
     * Roda a página. Um iframe novo a cada vez descarta temporizadores e laços do anterior.
     *
     * @param {object} pedido html, base, css, codigo, roteiro (opcional), ritmo e gravar (guarda os passos).
     * @param {{ aoErrar?: Function, aoConferir?: Function, aoPassar?: Function, aoLogar?: Function }} avisos
     * @returns {Promise<{ fim: 'fim'|'erro'|'travou'|'cancelado', erro?: object }>} Só termina quando há roteiro.
     */
    rodar(pedido, { aoErrar, aoConferir, aoPassar, aoLogar } = {}) {
        this.#cancelar?.();
        const id = `execucao-${++contador}`;
        const moldura = document.createElement('iframe');
        moldura.title = this.#titulo;
        moldura.setAttribute('sandbox', 'allow-scripts allow-modals');
        moldura.srcdoc = montarDocumento({
            codigo: '',
            ritmo: 1,
            preparado: pedido.gravar ? rastrear(pedido.codigo ?? '')?.codigo : undefined,
            ...pedido,
            id
        });
        this.#pedido = pedido;
        this.#retrato = null;

        return new Promise(resolver => {
            let relogio;
            const terminar = resultado => {
                clearTimeout(relogio);
                resolver(resultado);
            };
            const vigiar = () => {
                clearTimeout(relogio);
                if (!pedido.roteiro) return;
                relogio = setTimeout(() => {
                    moldura.remove();
                    terminar({ fim: 'travou' });
                }, SILENCIO_MAXIMO);
            };
            const ouvir = ({ source, data }) => {
                if (source !== moldura.contentWindow || data?.origem !== 'tutor' || data.id !== id) return;
                vigiar();
                if (data.tipo === 'conferiu') aoConferir?.(data);
                if (data.tipo === 'console') aoLogar?.(data);
                if (data.tipo === 'passos' && pedido.gravar) aoPassar?.(data.lote);
                if (data.tipo === 'fim') terminar({ fim: 'fim' });
                if (data.tipo === 'erro') {
                    aoErrar?.(data.erro);
                    terminar({ fim: 'erro', erro: data.erro });
                }
            };
            this.#cancelar = () => {
                removeEventListener('message', ouvir);
                terminar({ fim: 'cancelado' });
            };
            addEventListener('message', ouvir);
            this.#lugar.replaceChildren(moldura);
            vigiar();
        });
    }

    /** Cobre a página com a aparência que ela tinha num passo; null volta para a página de verdade. */
    mostrarFoto(foto) {
        this.#foto = foto;
        if (!foto) {
            if (this.#retrato) this.#retrato.hidden = true;
            return;
        }
        if (!this.#retrato) {
            const { html, base, css } = this.#pedido;
            const retrato = document.createElement('iframe');
            retrato.className = 'retrato-da-pagina';
            retrato.title = 'Página neste passo do código';
            retrato.setAttribute('sandbox', 'allow-scripts');
            retrato.srcdoc = montarDocumento({ html, base, css, programa: mostrador });
            retrato.addEventListener('load', () => this.#foto && retrato.contentWindow.postMessage(this.#foto, '*'));
            this.#lugar.append(retrato);
            this.#retrato = retrato;
        }
        this.#retrato.hidden = false;
        this.#retrato.contentWindow.postMessage(foto, '*');
    }
}
