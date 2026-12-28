# AGENTS.md — CapiJs

Especificação técnica para agentes que criam, mantêm, testam ou integram o **CapiJs**.

## 1. Propósito e arquitetura

Aplicação web **100% estática**, sem etapa de build, sem dependências de runtime e compatível com **GitHub Pages** (`.nojekyll` na raiz). Escrita em HTML, CSS nativo (com nesting) e ES modules vanilla (`type="module"`).

### Mapa de módulos

| Caminho | Responsabilidade |
|---|---|
| `index.html` | Shell da aplicação (`#painel`, `#oficina`, `#voltar-lista`, `#lista`, `#editor`, `#depurador`, `#variaveis`, `#pagina`). |
| `tutor.css` | Tokens CSS (`:root`), layout responsivo (`@media (max-width: 860px)`), estilos do carregador, editor, depurador e modo `.embutido`. |
| `capi.css` | Cores, articulações, humores e animações da Capi (o SVG `#capi` fica no `index.html`). |
| `catalogo.json` | Lista opcional de exemplos prontos (`[{ pasta, titulo, assunto }]`) exibida abaixo do carregador na tela inicial. |
| `js/tutor.js` | Orquestrador de UI: boot via URL ou tela inicial (`js/inicio.js`), suporte a exercício único, lista de exercícios (`tipo: "lista"`) e **Editor livre** (`?livre`, com dados de `js/livre.js`), fluxo de etapas, progresso em `localStorage`, dicas e diploma. |
| `js/livre.js` | Dados e helpers **puros** (sem DOM) do Editor livre: `HTML_BASE_LIVRE`, `CSS_BASE_LIVRE`, `EXEMPLOS_LIVRE`, `COLA_RAPIDA`, `extrairIdsHtml`, `dicaContextual`. |
| `js/inicio.js` | Tela inicial com 3 abas: **Conhecer** (apresentação didática no tom da Capi), **Sou aluno** (`?aluno`: upload/colar limpo, guia para montar `tutor.json` com IA e exemplos) e **Sou professor** (`?professor`: assistente guiado em 4 passos, conferência direta por arquivo, montador de listas e gerador de links/iframe). |
| `js/capi.js` | Classe `Capi`: liga e desliga no SVG o humor (`feliz`, `pensando`), a fala, o olhar, as piscadas e a soneca. Com `prefers-reduced-motion`, só o humor muda. |
| `js/carregador.js` | Funções **puras** (sem DOM): `normalizarUrl`, `resolverOrigemUrl`, `montarPaginaDoConfig`, `montarPedidoPalco`, `slugArquivo`, `chaveProgresso`, `chaveProgressoLista`, `montarListaJson`, `extrairPrompt`, `montarLinksCompartilhamento`. |
| `js/seo.js` | Metadados de busca **puros** (sem DOM): `TELAS`, `seoDaTela`, `seoDoConteudo`. `aplicarSeo` (`js/tutor.js`) grava no `<head>`; conteúdo externo, enviado, com erro ou em `?conferir` recebe `noindex`. |
| `icones/`, `manifest.webmanifest`, `sitemap.xml` | Ícone da Capi (`icone.svg` é a fonte dos PNGs), imagem de compartilhamento, manifesto e mapa do site. Exemplo novo no `catalogo.json` também entra no `sitemap.xml`. |
| `js/regras.js` | Validação e regras **puras** (sem DOM): `LINGUAGENS`, `validarConfig`, `ehLista`, `validarLista`, `validarEntrada`, `semComentarios`, `codigoCombina`, `objetivosNoCodigo`, `ajudaPara`, `codigoDePartida`, `linhasNovas`. |
| `js/palco.js` | `montarDocumento` e classe `Palco`: renderiza HTML+CSS+JS do aluno em `<iframe sandbox="allow-scripts allow-modals">` via `srcdoc` e controla o retrato do passo a passo. |
| `js/corredor.js` | Script injetado no iframe: `localStorage` em memória, bloqueio de navegação, suporte a `alert`/`prompt`/`confirm` (simulados no teste automático e nativos com limite na interação livre), execução de roteiro, captura de erros, guarda de laço infinito (~3s / 500k iterações) e envio de lotes de passos via `postMessage`. |
| `js/rastreador.js` | Instrumentação sintática do JS do aluno (preservando contagem de linhas) para gravação passo a passo e inspeção de variáveis. |
| `js/depurador.js` | Controles de reprodução da gravação (*Próximo passo*, *Voltar*, *Continuar*, *Sair*) e painel de variáveis com destaque de mudanças. |
| `js/editor.js` | Editor com CodeMirror 6 (carregado de `js/codemirror.js` via CDN `esm.sh`) e fallback automático offline para editor leve em camadas (`textarea` + `<pre>` + calha). |
| `js/codemirror.js` | Wrapper assíncrono do CodeMirror 6 (JS/HTML/CSS, autocomplete, fechamento de chaves/tags, pontos de parada na calha e destaque de linha no passo a passo). |
| `js/blocos.js` | Fábricas dos 6 tipos de bloco: `info`, `quiz`, `aposta`, `animacao`, `ordenar`, `experimento`. |
| `js/conferencia.js` | Modo `?conferir` no navegador: `conferirTutorial` e `conferirLista` testam `solucao` e `codigoDePartida` de cada etapa no palco real. |
| `js/erros.js` | Tradução de mensagens de erro JS comuns para PT-BR. |
| `js/texto.js` | Helpers de criação DOM e renderização segura de inline markdown (`` `código` `` e `**destaque**`, sem interpretar HTML). |
| `conferir.mjs` | Validador CLI (Node): aceita `<arquivo.json>` ou `<pasta-do-exercicio>`. |
| `testes/*.test.js` | Testes unitários executados com `node:test`. |

## 2. Contrato de boot, URL e embed

Resolvido por `js/carregador.js` a partir de `location.search` e `location.href`:

| Query string | Comportamento |
|---|---|
| *(nenhuma, `?aluno` ou `?professor`)* | Abre a tela inicial (`mostrarInicio()` / `js/inicio.js`) com as abas **Conhecer** (padrão), **Sou aluno** (`?aluno`/`?modo=aluno`) e **Sou professor** (`?professor`/`?modo=professor`). |
| `?livre` *(ou `?editor` / `?modo=livre`)* | Abre o **Editor livre** (laboratório JS/HTML/CSS sem `tutor.json`, com passo a passo, variáveis, console e dicas da Capi para erros). |
| `?json=<url>` ou `?url=<url>` | Normaliza URL (`http:`/`https:` apenas; `github.com/<owner>/<repo>/blob/<ref>/<path>` → `raw.githubusercontent.com/...`), busca JSON, valida e abre. |
| `?exercicio=<pasta\|url>` | Se URL `http(s)`, garante barra final e busca `<url>/tutor.json`. Se caminho relativo, valida `/^[\w.-]+(\/[\w.-]+)*$/` sem `..` e resolve relativo à raiz do `capi-js` (não `../`). |
| `?embed=1` *(ou `window.self !== window.top`)* | Ativa `body.embutido`. |
| `?conferir` | Executa `conferirTutorial` com as soluções de todas as etapas. |

### Regras de carregamento autônomo vs. pasta
- **Upload / clipboard / paste manual:** `montarPaginaDoConfig(..., { exigirHtmlInline: true })` exige `config.html` string não vazia; caso ausente, lança erro explícito.
- **URL externa / pasta local:** se `config.html` estiver presente, usa inline sem fetch adicional; senão busca `new URL(config.pagina ?? 'index.html', base).href`.
- **`<base href>` em `montarDocumento`:** inserido apenas quando `base` é string não vazia.
- **Clipboard API:** `navigator.clipboard.readText()` pode falhar em HTTP, iframes ou permissão negada; sempre manter fallback para abertura e foco do `<textarea>` manual.
- **`localStorage`:** todas as leituras/escritas em `tutor.js` ficam em `try/catch` (iframes cross-origin podem bloquear storage). Chave: `tutor:<idOrigem>` ou `tutor:local:<slug-do-titulo>`.
- **Troca de tutorial:** `abrirTutorial` deve resetar `progresso = { feitas: [], codigos: {}, atual: null }` antes de `lerProgresso()`.

## 3. Esquema e invariantes do `tutor.json`

Fonte de verdade: `validarConfig` em `js/regras.js` e `FORMATO.md`.

- **Raiz obrigatória:** `versao === 1`, `titulo`, `abertura`, `final.fala`, `etapas` (array não vazio).
- **Raiz opcional:** `linguagem` (`'js' | 'html' | 'css'`, padrão `'js'`), `tutor.nome`, `html` (string não vazia quando presente; opcional quando `linguagem === 'html'`), `css` (string), `js` (string, JS fixo de apoio em HTML/CSS), `base` (string), `pagina` (string não vazia), `alturaPagina`.
- **Etapa:** `id` único (estável após publicação), `titulo`, `aprende`, `fala`, `vitoria`, ao menos `blocos` ou `objetivos`.
- **Etapa com objetivos:** exige `solucao` e `dicas` não vazio; cada objetivo exige `id`, `texto` e **exatamente um** entre `padrao` (regex) ou verificação no `roteiro` (que exige `erro`).
- **Ajudas:** exigem `fala` e ao menos uma condição (`seCodigo`, `seFalta`, `seErro`), todas regexes válidas. Nenhuma ajuda sem `seErro` deve disparar contra `etapa.solucao`.
- **Blocos:** `TIPOS_BLOCO = ['info', 'quiz', 'aposta', 'animacao', 'ordenar', 'experimento']`. `correta` é 0-based; `linha` em `animacao` é 1-based. Etapas com `objetivos` aceitam apenas `BLOCOS_COM_CODIGO` (`info`, `aposta`); blocos de lição (`animacao`, `ordenar`, `quiz`, `experimento`) são exclusivos de etapas standalone (sem `objetivos`), que exigem ao menos um `quiz` ou `ordenar` (`BLOCOS_QUE_CONCLUEM`).
- **Paradas:** `etapa.paradas` deve ser array de strings não vazias em etapa com objetivos.
- **Roteiro:** `ACOES = ['clicar', 'digitar', 'escolher', 'tecla', 'esperar', 'responder']`; `VERIFICACOES = ['texto', 'valor', 'quantidade', 'existe', 'classe', 'visivel', 'expressao', 'alerta', 'console', 'estilo', 'atributo']`. Etapas podem opcionalmente declarar `entradas` (array de `string | number | boolean | null`) para `prompt()`/`confirm()` no teste automático.

## 4. Segurança e sandbox

- Executar código do aluno exclusivamente via `Palco` (`iframe` com `sandbox="allow-scripts allow-modals"`, sem `allow-same-origin`, e limite de 20 diálogos nativos por execução).
- Em `montarDocumento`, remover `<script>` e `<base>` originais do HTML do exercício, escapar `</` em `<style>` e escapar `<` como `\u003c` no payload JSON injetado.
- Nunca usar `innerHTML` com texto não confiável de `tutor.json`; usar `escrever()` / `textContent` (`js/texto.js`).
- Validar protocolo em `normalizarUrl`: rejeitar `javascript:`, `data:`, `file:` etc.

## 5. Convenções de implementação

- Não adicionar bundler, framework, transpilação ou dependências npm de runtime.
- Manter módulos puros (`js/carregador.js`, `js/regras.js`, `js/rastreador.js`, `js/erros.js`, `js/seo.js`) livres de referências ao DOM para teste direto no Node.
- Manter textos de UI, comentários e documentação em PT-BR com ortografia/acentuação corretas.
- Não usar `data-*` nem `dataset` para lógica de UI; preferir criação direta de nós e `addEventListener`.
- Ao editar `js/regras.js`, `js/blocos.js`, `js/carregador.js` ou `tutor.json` de exemplo, atualizar testes em `testes/` e documentação correspondente (`FORMATO.md`, `PROMPT.md`, `README.md`).

## 6. Validação (Docker)

Neste ambiente não há Node instalado no host; execute via Docker:

```bash
# Testes unitários
docker run --rm -v "$PWD:/app" -w /app node:24-alpine node --test testes/*.test.js

# Validar um tutor.json (autônomo ou pasta)
docker run --rm -v "$PWD:/app" -w /app node:24-alpine node conferir.mjs exemplos/placar/tutor.json
```

Para validar o comportamento visual/interativo de um tutorial novo, sirva a raiz por HTTP e abra `?json=<url>&conferir` (ou cole em *Colar JSON manualmente* → **Conferir soluções (professor)**).
