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
