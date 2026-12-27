/**
 * Funções puras para resolver origens de tutoriais (URL, pasta local ou JSON autônomo).
 * Não usam o DOM para poderem ser testadas diretamente no Node.
 */

const GITHUB_BLOB = /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/;

/**
 * Normaliza uma URL externa ou relativa para http/https.
 * Links de arquivo do GitHub (`github.com/.../blob/...`) são convertidos para `raw.githubusercontent.com`.
 *
 * @param {string} entrada URL digitada ou recebida na query string.
 * @param {string} [baseAtual='https://exemplo.local/'] Base usada para resolver caminhos relativos.
 * @returns {string} URL normalizada.
 */
export function normalizarUrl(entrada, baseAtual = 'https://exemplo.local/') {
    const texto = String(entrada ?? '').trim();
    if (!texto) throw new Error('O endereço do tutorial está vazio.');

    let url;
    try {
        url = new URL(texto, baseAtual);
    } catch {
        throw new Error(`O endereço "${texto}" não é uma URL válida.`);
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new Error(`Protocolo não permitido: "${url.protocol}". Use http:// ou https://.`);
    }

    const bruto = url.href.match(GITHUB_BLOB);
    if (bruto) {
        const [, dono, repo, ref, caminho] = bruto;
        return `https://raw.githubusercontent.com/${dono}/${repo}/${ref}/${caminho}`;
    }

    return url.href;
}

/**
 * Interpreta os parâmetros de busca da página para descobrir de onde carregar o tutorial.
 *
 * Formas aceitas:
 * - `?json=<url>` ou `?url=<url>` — carrega um arquivo `tutor.json` diretamente.
 * - `?exercicio=https://...` — carrega `<pasta>/tutor.json` de um servidor externo.
 * - `?exercicio=<pasta>` — carrega `<pasta>/tutor.json` relativo à raiz do tutor.
 *
 * @param {string} search Query string (ex.: `location.search`).
 * @param {string} baseAtual URL base da página do tutor.
 * @returns {{ modo: 'json'|'exercicio', urlJson: string, base: string, idOrigem: string } | null}
 */
export function resolverOrigemUrl(search, baseAtual) {
    const parametros = new URLSearchParams(search);
    const jsonParam = parametros.get('json') ?? parametros.get('url');
    if (jsonParam) {
        const urlJson = normalizarUrl(jsonParam, baseAtual);
        return {
            modo: 'json',
            urlJson,
            base: new URL('./', urlJson).href,
            idOrigem: urlJson
        };
    }

    const exercicio = parametros.get('exercicio');
    if (!exercicio) return null;

    if (/^https?:\/\//i.test(exercicio.trim())) {
        const normalizada = normalizarUrl(exercicio, baseAtual);
        const base = normalizada.endsWith('/') ? normalizada : `${normalizada}/`;
        return {
            modo: 'exercicio',
            urlJson: new URL('tutor.json', base).href,
            base,
            idOrigem: base
        };
    }

    // Pastas relativas: só letras, números, ponto, hífen, sublinhado e barra, sem "..".
    if (!/^[\w.-]+(\/[\w.-]+)*$/.test(exercicio) || exercicio.includes('..')) {
        throw new Error('Esse endereço de exercício não é válido.');
    }

    const base = new URL(`${exercicio}/`, baseAtual).href;
    return {
        modo: 'exercicio',
        urlJson: new URL('tutor.json', base).href,
        base,
        idOrigem: exercicio
    };
}

/**
 * Monta o objeto `pagina` ({ html, css, base }) a partir da configuração do tutorial.
 * Quando `config.html` existe, o tutorial é autônomo e não precisa buscar arquivos externos.
 *
 * @param {object} config Objeto `tutor.json` já validado.
 * @param {{ base?: string, exigirHtmlInline?: boolean, buscarTexto?: (url: string) => Promise<string> }} opcoes
 * @returns {Promise<{ html: string, css: string, base: string }>}
 */
export async function montarPaginaDoConfig(config, { base = '', exigirHtmlInline = false, buscarTexto } = {}) {
    const extraJs = config.js !== undefined ? { js: config.js } : {};
    if (typeof config.html === 'string' && config.html.trim()) {
        return {
            html: config.html,
            css: config.css ?? '',
            ...extraJs,
            base: config.base ?? base
        };
    }

    if (config.linguagem === 'html') {
        return {
            html: config.html ?? '',
            css: config.css ?? '',
            ...extraJs,
            base: config.base ?? base
        };
    }

    if (exigirHtmlInline) {
        throw new Error('Esse JSON não traz o campo "html". Para enviar arquivo ou colar da área de transferência, use um tutor.json autônomo (com "html" e, se houver, "css").');
    }

    if (typeof buscarTexto !== 'function') {
        throw new Error('Não foi possível buscar o HTML do exercício.');
    }

    const arquivoPagina = config.pagina ?? 'index.html';
    const html = await buscarTexto(new URL(arquivoPagina, base).href);
    return {
        html,
        css: config.css ?? '',
        ...extraJs,
        base: config.base ?? base
    };
}

/**
 * Monta o pedido de execução enviado ao `Palco` conforme a linguagem do tutorial.
 *
 * @param {{ html?: string, css?: string, js?: string, base?: string }} pagina Base do exercício.
 * @param {string} [codigo=''] Código escrito pelo aluno no editor.
 * @param {'js'|'html'|'css'} [linguagem='js'] Linguagem do tutorial.
 * @returns {{ html?: string, css?: string, js?: string, base?: string, codigo: string }}
 */
export function montarPedidoPalco(pagina, codigo = '', linguagem = 'js') {
    if (linguagem === 'html') {
        return { ...pagina, html: codigo, codigo: pagina.js ?? '' };
    }
    if (linguagem === 'css') {
        const css = pagina.css ? `${pagina.css}\n${codigo}` : codigo;
        return { ...pagina, css, codigo: pagina.js ?? '' };
    }
    return { ...pagina, codigo };
}

/** Converte um título ou identificador em slug seguro para chave ou nome de arquivo. */
export function slugArquivo(texto, padrao = 'tutorial') {
    return String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || padrao;
}

/**
 * Gera a chave estável usada para salvar o progresso do aluno no `localStorage`.
 *
 * @param {string} [idOrigem] Identificador da origem (URL ou pasta).
 * @param {object} [config] Configuração do tutorial (usada quando não há origem).
 * @returns {string}
 */
export function chaveProgresso(idOrigem, config = {}) {
    if (idOrigem) return `tutor:${idOrigem}`;
    const slug = slugArquivo(config.id || config.titulo, 'tutorial');
    return `tutor:local:${slug}`;
}

/**
 * Gera a chave estável de progresso para um exercício dentro de uma lista.
 *
 * @param {string} [idOrigem] Identificador da origem da lista.
 * @param {object} lista Configuração da lista (`tipo: "lista"`).
 * @param {number} indiceExercicio Índice 0-based do exercício na lista.
 * @param {object} exercicio Configuração do exercício.
 * @returns {string}
 */
export function chaveProgressoLista(idOrigem, lista, indiceExercicio, exercicio = {}) {
    const baseLista = chaveProgresso(idOrigem, lista);
    const slugEx = slugArquivo(exercicio.id || exercicio.titulo, `exercicio-${indiceExercicio + 1}`);
    return `${baseLista}:ex-${indiceExercicio + 1}:${slugEx}`;
}

/**
 * Empacota vários exercícios `tutor.json` em um único objeto de lista (`tipo: "lista"`)
 * e sugere um nome de arquivo `.json` limpo para download.
 *
 * @param {{ titulo: string, descricao?: string, exercicios: object[] }} dados
 * @returns {{ lista: object, nomeArquivo: string }}
 */
export function montarListaJson({ titulo, descricao = '', exercicios = [] }) {
    const tituloLimpo = String(titulo ?? '').trim();
    if (!tituloLimpo) throw new Error('Informe um título para a lista de exercícios.');
    if (!Array.isArray(exercicios) || !exercicios.length) {
        throw new Error('Adicione pelo menos um arquivo tutor.json à lista.');
    }
    const descricaoLimpa = String(descricao ?? '').trim();
    const lista = {
        versao: 1,
        tipo: 'lista',
        titulo: tituloLimpo,
        ...(descricaoLimpa ? { descricao: descricaoLimpa } : {}),
        exercicios
    };
    return {
        lista,
        nomeArquivo: `${slugArquivo(tituloLimpo, 'lista-exercicios')}.json`
    };
}

/**
 * Extrai o texto do prompt pronto para colar no agente a partir de `PROMPT.md`.
 * Quando há separador horizontal (`---`), devolve apenas o conteúdo abaixo dele.
 *
 * @param {string} markdown Conteúdo bruto do arquivo `PROMPT.md`.
 * @returns {string} Prompt pronto para copiar.
 */
export function extrairPrompt(markdown) {
    const texto = String(markdown ?? '').trim();
    if (!texto) return '';
    const separador = /\r?\n---\r?\n/;
    const partes = texto.split(separador);
    return (partes.length > 1 ? partes.slice(1).join('\n---\n') : texto).trim();
}

/**
 * Monta os endereços prontos para compartilhar um `tutor.json` hospedado com a turma.
 *
 * @param {string} urlJson URL pública do `tutor.json` (aceita links `github.com/.../blob/...`).
 * @param {string} [baseApp='https://exemplo.local/'] URL da página do Tutor JS.
 * @returns {{ urlNormalizada: string, linkAluno: string, linkConferir: string, codigoIframe: string }}
 */
export function montarLinksCompartilhamento(urlJson, baseApp = 'https://exemplo.local/') {
    const urlNormalizada = normalizarUrl(urlJson, baseApp);
    const base = new URL(baseApp);
    base.search = '';
    base.hash = '';

    const aluno = new URL(base);
    aluno.searchParams.set('json', urlNormalizada);

    const embutido = new URL(aluno);
    embutido.searchParams.set('embed', '1');

    const linkAluno = aluno.href;
    const linkConferir = `${linkAluno}&conferir`;
    const srcIframe = embutido.href.replaceAll('"', '&quot;');
    const codigoIframe = [
        '<iframe',
        `  src="${srcIframe}"`,
        '  width="100%"',
        '  height="720"',
        '  style="border: 0; border-radius: 12px;"',
        '  title="Tutor JS"',
        '  loading="lazy">',
        '</iframe>'
    ].join('\n');

    return { urlNormalizada, linkAluno, linkConferir, codigoIframe };
}

/**
 * Indica se a URL inicial pede a abertura direta da aba de professor (`?professor` ou `?modo=professor`).
 *
 * @param {string} [search=''] Query string (ex.: `location.search`).
 * @returns {boolean}
 */
export function ehModoProfessor(search = '') {
    const parametros = new URLSearchParams(search);
    return parametros.has('professor') || parametros.get('modo') === 'professor';
}

/**
 * Resolve qual aba da tela inicial deve abrir a partir da query string:
 * `'professor'` (`?professor` / `?modo=professor`), `'aluno'` (`?aluno` / `?modo=aluno`)
 * ou `'inicio'` (página de apresentação didática).
 *
 * @param {string} [search=''] Query string (ex.: `location.search`).
 * @returns {'inicio' | 'aluno' | 'professor'}
 */
export function resolverModoInicio(search = '') {
    if (ehModoProfessor(search)) return 'professor';
    const parametros = new URLSearchParams(search);
    if (parametros.has('aluno') || parametros.get('modo') === 'aluno') return 'aluno';
    return 'inicio';
}

/**
 * Indica se a URL inicial pede o **Editor livre** (`?livre`, `?editor` ou `?modo=livre`).
 *
 * @param {string} [search=''] Query string (ex.: `location.search`).
 * @returns {boolean}
 */
export function ehModoLivre(search = '') {
    const parametros = new URLSearchParams(search);
    return parametros.has('livre') || parametros.has('editor') || parametros.get('modo') === 'livre';
}

/**
 * Extrai o conteúdo JSON de uma resposta colada de uma IA.
 * Se o texto não começar com `{`, procura um bloco cercado por crases (` ```json ... ``` ` ou ` ``` ... ``` `).
 *
 * @param {string} texto Texto bruto colado pelo usuário.
 * @returns {string}
 */
export function extrairJsonDeTexto(texto) {
    const limpo = String(texto ?? '').trim();
    if (!limpo || limpo.startsWith('{')) return limpo;
    const bloco = limpo.match(/```(?:json)?\s*\r?\n([\s\S]*?)\r?\n?```/i);
    return bloco ? bloco[1].trim() : limpo;
}

/**
 * Detecta se o usuário colou por engano o próprio prompt (`PROMPT.md`) em vez do JSON gerado.
 *
 * @param {string} texto Texto bruto colado pelo usuário.
 * @returns {boolean}
 */
export function parecePrompt(texto) {
    const limpo = String(texto ?? '').trim();
    return limpo.startsWith('# Prompt:') || limpo.startsWith('Transforme o exercício informado pelo professor');
}
