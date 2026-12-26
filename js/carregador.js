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
    if (typeof config.html === 'string' && config.html.trim()) {
        return {
            html: config.html,
            css: config.css ?? '',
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
        base: config.base ?? base
    };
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
    const bruto = String(config.id || config.titulo || 'tutorial');
    const slug = bruto
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'tutorial';
    return `tutor:local:${slug}`;
}
