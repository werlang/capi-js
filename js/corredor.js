/**
 * Roda DENTRO do iframe isolado: executa o código do aluno e depois segue o roteiro,
 * com um cursor que clica e digita na página. É enviada como texto (toString),
 * por isso não pode usar nada que esteja fora dela.
 */
export function corredor(dados) {
    const avisar = (tipo, extra = {}) => parent.postMessage({ origem: 'tutor', id: dados.id, tipo, ...extra }, '*');
    const pausa = ms => new Promise(resolver => setTimeout(resolver, ms * dados.ritmo));
    let erro = null;
    let linhaInterrompida = null;

    // Diálogos (alert, prompt, confirm): simulados durante o roteiro automático
    // e nativos (com trava contra loops) quando o aluno interage livremente.
    const LIMITE_DIALOGOS = 20;
    const alertaNativo = window.alert.bind(window);
    const promptNativo = window.prompt.bind(window);
    const confirmNativo = window.confirm.bind(window);
    const filaEntradas = Array.isArray(dados.entradas) ? [...dados.entradas] : [];
    const alertas = [];
    let emTeste = Boolean(dados.roteiro);
    let dialogosNativos = 0;
    let listaDialogos = null;

    function registrarDialogo(tipo, mensagem, resposta) {
        if (!listaDialogos) {
            const host = document.createElement('tutor-dialogos');
            const sombra = host.attachShadow({ mode: 'closed' });
            const estilo = document.createElement('style');
            estilo.textContent = ':host{position:fixed;right:12px;bottom:12px;left:12px;z-index:2147483646;pointer-events:none;font:13px/1.4 system-ui,-apple-system,sans-serif}'
                + '.caixa{max-height:140px;overflow:auto;padding:8px 10px;border:1px solid #c9d6d1;border-radius:10px;background:rgba(255,255,255,.96);box-shadow:0 4px 14px rgba(24,48,43,.14);color:#18302b;pointer-events:auto}'
                + '.topo{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;font-size:11px;font-weight:700;color:#526762;text-transform:uppercase;letter-spacing:.03em}'
                + '.fechar{border:0;background:transparent;color:#526762;font:inherit;cursor:pointer;padding:0 4px}'
                + 'ul{margin:0;padding:0;list-style:none;display:grid;gap:4px}'
                + 'li{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline}'
                + '.tag{padding:1px 6px;border-radius:6px;background:#f1f5f3;color:#14784a;font:700 11px ui-monospace,monospace}'
                + '.resp{color:#526762;font-family:ui-monospace,monospace}';
            const caixa = document.createElement('div');
            caixa.className = 'caixa';
            const topo = document.createElement('div');
            topo.className = 'topo';
            const titulo = document.createElement('span');
            titulo.textContent = 'Diálogos do teste';
            const fechar = document.createElement('button');
            fechar.type = 'button';
            fechar.className = 'fechar';
            fechar.textContent = '×';
            fechar.setAttribute('aria-label', 'Fechar registro de diálogos');
            fechar.addEventListener('click', () => host.remove());
            topo.append(titulo, fechar);
            listaDialogos = document.createElement('ul');
            caixa.append(topo, listaDialogos);
            sombra.append(estilo, caixa);
            document.documentElement.append(host);
        }
        const item = document.createElement('li');
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = tipo;
        const texto = document.createElement('span');
        texto.textContent = mensagem;
        item.append(tag, texto);
        if (resposta !== undefined) {
            const resp = document.createElement('span');
            resp.className = 'resp';
            resp.textContent = `→ ${resposta === null ? '(cancelado)' : String(resposta)}`;
            item.append(resp);
        }
        listaDialogos.append(item);
    }

    window.alert = function(mensagem = '') {
        const texto = String(mensagem);
        alertas.push(texto);
        if (emTeste) {
            registrarDialogo('alert', texto);
            return;
        }
        if (++dialogosNativos > LIMITE_DIALOGOS) return;
        const inicio = performance.now();
        alertaNativo(texto);
        if (lote) lote.inicio += performance.now() - inicio;
    };

    window.prompt = function(mensagem = '', padrao = '') {
        const texto = String(mensagem);
        if (emTeste) {
            const proximo = filaEntradas.length ? filaEntradas.shift() : String(padrao ?? '');
            const resposta = proximo === null ? null : String(proximo);
            registrarDialogo('prompt', texto, resposta);
            return resposta;
        }
        if (++dialogosNativos > LIMITE_DIALOGOS) return null;
        const inicio = performance.now();
        const resposta = promptNativo(texto, String(padrao ?? ''));
        if (lote) lote.inicio += performance.now() - inicio;
        return resposta;
    };

    window.confirm = function(mensagem = '') {
        const texto = String(mensagem);
        if (emTeste) {
            const resposta = filaEntradas.length ? Boolean(filaEntradas.shift()) : true;
            registrarDialogo('confirm', texto, resposta);
            return resposta;
        }
        if (++dialogosNativos > LIMITE_DIALOGOS) return false;
        const inicio = performance.now();
        const resposta = confirmNativo(texto);
        if (lote) lote.inicio += performance.now() - inicio;
        return resposta;
    };

    // O iframe isolado não tem localStorage; este vive só na memória.
    function criarArmazenamento() {
        const itens = new Map();
        return {
            getItem: chave => itens.get(String(chave)) ?? null,
            setItem: (chave, valor) => { itens.set(String(chave), String(valor)); },
            removeItem: chave => { itens.delete(String(chave)); },
            clear: () => itens.clear(),
            key: indice => [...itens.keys()][indice] ?? null,
            get length() { return itens.size; }
        };
    }
    ['localStorage', 'sessionStorage'].forEach(nome => Object.defineProperty(window, nome, { value: criarArmazenamento() }));

    addEventListener('error', function(evento) {
        if (!evento.message || erro) return;
        emTeste = false;
        // A interrupção de repetição nasce aqui no motor; a linha que importa é a do aluno.
        erro = { mensagem: evento.message, linha: linhaInterrompida ?? evento.lineno };
        avisar('erro', { erro });
    });
    // Links e formulários não podem tirar o aluno da página do exercício.
    addEventListener('submit', evento => evento.preventDefault());
    addEventListener('click', evento => evento.target.closest?.('a[href]') && evento.preventDefault());

    /* ---------- Gravação do passo a passo ---------- */

    const LIMITE_DE_PASSOS = 1500;
    let lote = null;
    let mudou = true;
    let ultimaFoto = '';
    let ultimosCampos = '';
    const observador = new MutationObserver(() => { mudou = true; });
    observador.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });

    /** Escreve um valor de um jeito curto e legível. */
    function resumir(valor, nivel = 0) {
        if (typeof valor === 'string') return JSON.stringify(valor.length > 80 ? `${valor.slice(0, 80)}...` : valor);
        if (typeof valor === 'function') return 'função';
        if (typeof valor !== 'object' || valor === null) return String(valor);
        if (valor instanceof Element) return `<${valor.localName}${valor.id ? ` id="${valor.id}"` : valor.className ? ` class="${valor.className}"` : ''}>`;
        if (valor instanceof Date) return valor.toLocaleString('pt-BR');
        if (Array.isArray(valor) || valor instanceof NodeList || valor instanceof HTMLCollection) {
            if (nivel > 2) return '[...]';
            return `[${[...valor].slice(0, 20).map(item => resumir(item, nivel + 1)).join(', ')}${valor.length > 20 ? ', ...' : ''}]`;
        }
        if (nivel > 2) return '{...}';
        const partes = Object.entries(valor).slice(0, 12).map(([nome, item]) => `${nome}: ${resumir(item, nivel + 1)}`);
        return partes.length ? `{ ${partes.join(', ')} }` : valor.constructor && valor.constructor !== Object ? valor.constructor.name : '{}';
    }

    // Console: encaminha para o DevTools e também envia ao painel do tutor.
    const LIMITE_CONSOLE = 200;
    const logs = [];
    let totalLogs = 0;
    const formatarConsole = args => args.map(arg => (typeof arg === 'string' ? arg : resumir(arg))).join(' ');
    ['log', 'info', 'warn', 'error'].forEach(function(nivel) {
        const original = console[nivel]?.bind(console);
        console[nivel] = function(...args) {
            original?.(...args);
            const texto = formatarConsole(args);
            if (totalLogs < LIMITE_CONSOLE) {
                totalLogs++;
                logs.push(texto);
                avisar('console', { nivel, texto });
            } else if (totalLogs === LIMITE_CONSOLE) {
                totalLogs++;
                avisar('console', { nivel: 'warn', texto: `... (limite de ${LIMITE_CONSOLE} mensagens no console)` });
            }
        };
    });

    function lerVariaveis(lista) {
        const variaveis = [];
        lista.forEach(function([nome, ler, local]) {
            try {
                const valor = ler();
                if (typeof valor !== 'function') variaveis.push([nome, resumir(valor), local]);
            } catch {
                // A variável ainda não foi criada neste ponto do código.
            }
        });
        return variaveis;
    }

    /** Aparência da página agora; a mesma foto serve enquanto nada muda. */
    function fotografar() {
        const campos = [...document.body.querySelectorAll('input, textarea, select')];
        const valores = campos.map(campo => `${campo.value}|${campo.checked}`).join('\n');
        if (observador.takeRecords().length) mudou = true;
        if (mudou || valores !== ultimosCampos) {
            const copia = document.body.cloneNode(true);
            copia.querySelectorAll('input, textarea, select').forEach(function(campo, i) {
                if (campo.localName === 'textarea') campo.textContent = campos[i].value;
                else if (campo.localName === 'select') [...campo.options].forEach((opcao, n) => opcao.toggleAttribute('selected', n === campos[i].selectedIndex));
                else if (campo.type !== 'file') {
                    campo.setAttribute('value', campos[i].value);
                    campo.toggleAttribute('checked', campos[i].checked);
                }
            });
            copia.querySelectorAll('script').forEach(elemento => elemento.remove());
            ultimaFoto = { classe: copia.className, estilo: copia.style.cssText, html: copia.innerHTML };
            ultimosCampos = valores;
            mudou = false;
        }
        if (lote.fotos.at(-1) !== ultimaFoto) lote.fotos.push(ultimaFoto);
        return lote.fotos.length - 1;
    }

    // Avisa quando a execução atual termina, sem o atraso mínimo do setTimeout.
    const canal = new MessageChannel();
    canal.port1.onmessage = function() {
        const { passos, fotos, cortado } = lote;
        lote = null;
        avisar('passos', { lote: { passos, fotos, cortado, agora: lerVariaveis(window.__passo.ler()) } });
    };

    window.__passo = function(linha, ler) {
        if (!lote) {
            lote = { passos: [], fotos: [], cortado: false, contagem: 0, inicio: performance.now() };
            canal.port2.postMessage('fim');
        }
        lote.contagem++;
        // Sem isto, uma repetição infinita congelaria a página.
        if (lote.contagem > 500000 || (lote.contagem % 200 === 0 && performance.now() - lote.inicio > 3000)) {
            linhaInterrompida = linha;
            throw new Error('REPETICAO_SEM_FIM');
        }
        if (!dados.gravar) return;
        if (lote.passos.length >= LIMITE_DE_PASSOS) {
            lote.cortado = true;
            return;
        }
        lote.passos.push({ linha, variaveis: lerVariaveis(ler()), foto: fotografar() });
    };
    window.__passo.ler = () => [];

    // O código preparado só é usado se o navegador o aceitar. Senão, roda o original,
    // e um erro de sintaxe aparece com a linha que o aluno vê.
    let codigo = dados.codigo;
    if (dados.preparado) {
        try {
            new Function(dados.preparado);
            codigo = dados.preparado;
        } catch {
            // Fica com o original.
        }
    }
    const script = document.createElement('script');
    script.textContent = codigo;
    document.body.append(script);

    const cursor = document.createElement('div');
    cursor.style.cssText = 'position:fixed;left:50%;top:90%;z-index:2147483647;width:26px;height:26px;margin:-13px;border-radius:50%;'
        + 'background:rgba(255,176,32,.55);border:3px solid #7a4b00;box-sizing:border-box;pointer-events:none;opacity:0;'
        + `transition:left ${450 * dados.ritmo}ms ease,top ${450 * dados.ritmo}ms ease,transform .12s,opacity .2s`;

    const achar = passo => document.querySelectorAll(passo.alvo)[passo.indice ?? 0];

    async function irAte(elemento) {
        elemento.scrollIntoView({ block: 'center', behavior: 'instant' });
        const lugar = elemento.getBoundingClientRect();
        cursor.style.opacity = '1';
        cursor.style.left = `${lugar.left + lugar.width / 2}px`;
        cursor.style.top = `${lugar.top + lugar.height / 2}px`;
        await pausa(520);
    }

    async function agir(passo) {
        if (passo.acao === 'esperar') {
            // Espera de verdade: o código do aluno pode depender de um temporizador.
            await new Promise(resolver => setTimeout(resolver, Math.min(passo.ms ?? 500, 3000)));
            return;
        }
        if (passo.acao === 'responder') {
            if (Array.isArray(passo.valores)) filaEntradas.push(...passo.valores);
            else if ('valor' in passo) filaEntradas.push(passo.valor);
            return;
        }
        const elemento = achar(passo);
        if (!elemento) return;
        await irAte(elemento);
        if (passo.acao === 'clicar') {
            cursor.style.transform = 'scale(.6)';
            await pausa(130);
            for (let vez = 1; vez <= (passo.vezes ?? 1); vez++) {
                elemento.click();
                if (vez < passo.vezes) await pausa(140);
            }
            cursor.style.transform = '';
        } else if (passo.acao === 'digitar') {
            elemento.focus({ preventScroll: true });
            elemento.value = '';
            for (const letra of String(passo.texto ?? '')) {
                elemento.value += letra;
                elemento.dispatchEvent(new Event('input', { bubbles: true }));
                await pausa(55);
            }
            elemento.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (passo.acao === 'escolher') {
            elemento.value = passo.valor;
            elemento.dispatchEvent(new Event('input', { bubbles: true }));
            elemento.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (passo.acao === 'tecla') {
            ['keydown', 'keyup'].forEach(tipo => elemento.dispatchEvent(new KeyboardEvent(tipo, { key: passo.tecla, bubbles: true })));
        }
        await pausa(200);
    }

    function medir(passo) {
        if (passo.verifica === 'alerta') return passo.indice === undefined ? alertas.at(-1) : alertas[passo.indice];
        if (passo.verifica === 'console') return passo.indice === undefined ? (logs.length ? logs.join('\n') : undefined) : logs[passo.indice];
        if (passo.verifica === 'expressao') return (0, eval)(`(${passo.expressao})`);
        if (passo.verifica === 'quantidade') return document.querySelectorAll(passo.alvo).length;
        const elemento = achar(passo);
        if (passo.verifica === 'existe') return Boolean(elemento);
        if (!elemento) return undefined;
        if (passo.verifica === 'texto') return elemento.textContent.trim().replace(/\s+/g, ' ');
        if (passo.verifica === 'valor') return elemento.value;
        if (passo.verifica === 'classe') return [...elemento.classList];
        if (passo.verifica === 'estilo') return getComputedStyle(elemento).getPropertyValue(passo.propriedade).trim();
        if (passo.verifica === 'atributo') return elemento.getAttribute(passo.atributo);
        return elemento.checkVisibility();
    }

    function conferir(passo) {
        let recebido;
        try {
            recebido = medir(passo);
        } catch (falha) {
            return { passou: false, recebido: falha.message };
        }
        let passou;
        if ('contem' in passo) passou = Boolean(recebido?.includes?.(passo.contem));
        else if (passo.verifica === 'classe') passou = Boolean(recebido?.includes(passo.igual));
        else passou = JSON.stringify(recebido) === JSON.stringify(passo.igual ?? true);
        return { passou, recebido: recebido === undefined ? 'nada' : typeof recebido === 'string' ? recebido : JSON.stringify(recebido) };
    }

    async function seguirRoteiro() {
        document.documentElement.append(cursor);
        await pausa(300);
        for (const passo of dados.roteiro) {
            avisar('vivo');
            if (passo.acao) {
                await agir(passo);
                continue;
            }
            const resultado = conferir(passo);
            const elemento = passo.alvo && achar(passo);
            avisar('conferiu', { objetivo: passo.objetivo, ...resultado });
            if (elemento && dados.ritmo) {
                elemento.animate([
                    { boxShadow: `0 0 0 5px ${resultado.passou ? '#1f9d63' : '#d64533'}` },
                    { boxShadow: '0 0 0 14px transparent' }
                ], { duration: 900 });
            }
            await pausa(700);
        }
        cursor.style.opacity = '0';
        emTeste = false;
        avisar('fim');
    }

    addEventListener('load', function() {
        if (dados.roteiro) seguirRoteiro();
    });
}
