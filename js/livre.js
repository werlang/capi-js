/**
 * Dados e helpers puros do Editor livre (sem DOM, testáveis diretamente no Node).
 */

export const HTML_BASE_LIVRE = '<h1 id="titulo">Olá!</h1>\n<p id="saida">O resultado aparece aqui.</p>\n<button id="botao">Clique aqui</button>';

export const CSS_BASE_LIVRE = [
    'body {',
    '    margin: 0;',
    '    padding: 18px;',
    '    font: 16px/1.5 system-ui, sans-serif;',
    '    color: #18302b;',
    '}',
    '',
    '#titulo {',
    '    color: #14784a;',
    '}',
    '',
    'button {',
    '    padding: 8px 14px;',
    '    border: 0;',
    '    border-radius: 8px;',
    '    background: #14784a;',
    '    color: #fff;',
    '    font: inherit;',
    '    cursor: pointer;',
    '}'
].join('\n');

export const EXEMPLOS_LIVRE = [
    {
        id: 'contador',
        titulo: 'Contador (DOM)',
        aba: 'js',
        html: HTML_BASE_LIVRE,
        css: CSS_BASE_LIVRE,
        js: [
            'let cliques = 0;',
            "const saida = document.querySelector('#saida');",
            "const botao = document.querySelector('#botao');",
            '',
            'function mostrarContagem() {',
            '    cliques = cliques + 1;',
            '    saida.textContent = `Você clicou ${cliques} vez(es).`;',
            "    console.log('cliques:', cliques);",
            '}',
            '',
            "botao.addEventListener('click', mostrarContagem);",
            "console.log('Pronto! Clique no botão ao lado.');"
        ].join('\n')
    },
    {
        id: 'laco-for',
        titulo: 'Laço for',
        aba: 'js',
        html: '<h1 id="titulo">Soma de 1 a 5</h1>\n<p id="saida">Clique em Executar.</p>',
        css: CSS_BASE_LIVRE,
        js: [
            'let soma = 0;',
            '',
            'for (let i = 1; i <= 5; i++) {',
            '    soma = soma + i;',
            "    console.log(`Passo ${i}: soma = ${soma}`);",
            '}',
            '',
            "document.querySelector('#saida').textContent = `Total: ${soma}`;"
        ].join('\n')
    },
    {
        id: 'prompt-if',
        titulo: 'prompt + if',
        aba: 'js',
        html: '<h1 id="titulo">Verificador de idade</h1>\n<p id="saida">O resultado aparece aqui.</p>',
        css: CSS_BASE_LIVRE,
        js: [
            "const nome = prompt('Qual é o seu nome?');",
            "const idade = Number(prompt('Qual é a sua idade?'));",
            "const saida = document.querySelector('#saida');",
            '',
            'if (idade >= 18) {',
            '    saida.textContent = `${nome}, você é maior de idade.`;',
            '} else {',
            '    saida.textContent = `${nome}, você ainda é menor de idade.`;',
            '}'
        ].join('\n')
    },
    {
        id: 'array-for-of',
        titulo: 'Array + for...of',
        aba: 'js',
        html: '<h1 id="titulo">Lista de frutas</h1>\n<p id="saida">As frutas aparecem aqui.</p>',
        css: CSS_BASE_LIVRE,
        js: [
            "const frutas = ['Maçã', 'Banana', 'Uva'];",
            "frutas.push('Bergamota');",
            '',
            'for (const fruta of frutas) {',
            "    console.log('Fruta:', fruta);",
            '}',
            '',
            "document.querySelector('#saida').textContent = frutas.join(', ');"
        ].join('\n')
    },
    {
        id: 'funcao',
        titulo: 'Função',
        aba: 'js',
        html: '<h1 id="titulo">Dobro</h1>\n<p id="saida">O resultado aparece aqui.</p>',
        css: CSS_BASE_LIVRE,
        js: [
            'function dobro(numero) {',
            '    return numero * 2;',
            '}',
            '',
            'const resultado = dobro(7);',
            "console.log('dobro(7) =', resultado);",
            "document.querySelector('#saida').textContent = `O dobro de 7 é ${resultado}.`;"
        ].join('\n')
    },
    {
        id: 'flexbox',
        titulo: 'Cartão Flexbox',
        aba: 'css',
        html: '<main id="cartao">\n    <h1 id="titulo">Ana Souza</h1>\n    <p id="saida">Estudante de desenvolvimento web.</p>\n    <button id="botao">Seguir</button>\n</main>',
        css: [
            'body {',
            '    display: flex;',
            '    align-items: center;',
            '    justify-content: center;',
            '    min-height: 100vh;',
            '    margin: 0;',
            '    font-family: system-ui, sans-serif;',
            '    background: #f1f5f3;',
            '}',
            '',
            '#cartao {',
            '    display: flex;',
            '    flex-direction: column;',
            '    align-items: center;',
            '    gap: 10px;',
            '    padding: 24px;',
            '    border-radius: 16px;',
            '    background: #fff;',
            '    box-shadow: 0 4px 16px rgb(24 48 43 / 0.1);',
            '}',
            '',
            '#titulo { color: #14784a; margin: 0; }',
            '#saida { margin: 0; color: #526762; }',
            '#botao { padding: 10px 18px; border: 0; border-radius: 10px; background: #14784a; color: #fff; cursor: pointer; }',
            '#botao:hover { background: #0f6039; }'
        ].join('\n'),
        js: "document.querySelector('#botao').addEventListener('click', () => {\n    document.querySelector('#saida').textContent = 'Agora você segue Ana!';\n});"
    },
    {
        id: 'grid',
        titulo: 'Grade CSS Grid',
        aba: 'css',
        html: '<h1 id="titulo">Grade 2 colunas</h1>\n<p id="saida">Cartão 1</p>\n<button id="botao">Cartão 2</button>',
        css: [
            'body {',
            '    display: grid;',
            '    grid-template-columns: 1fr 1fr;',
            '    gap: 12px;',
            '    padding: 18px;',
            '    margin: 0;',
            '    font-family: system-ui, sans-serif;',
            '}',
            '',
            '#titulo { grid-column: 1 / -1; color: #14784a; margin: 0; }',
            '#saida { padding: 14px; border: 1px solid #c9d6d1; border-radius: 10px; margin: 0; }',
            '#botao { padding: 14px; border: 0; border-radius: 10px; background: #14784a; color: #fff; cursor: pointer; }'
        ].join('\n'),
        js: ''
    },
    {
        id: 'formulario',
        titulo: 'Formulário HTML',
        aba: 'html',
        html: [
            '<form id="form-oi">',
            '    <label for="nome">Seu nome</label>',
            '    <input id="nome" type="text" placeholder="Digite seu nome">',
            '    <button id="botao" type="submit">Cumprimentar</button>',
            '    <p id="saida"></p>',
            '</form>'
        ].join('\n'),
        css: [
            'body { margin: 0; padding: 18px; font-family: system-ui, sans-serif; color: #18302b; }',
            '#form-oi { display: grid; gap: 10px; max-width: 280px; }',
            'input { padding: 8px 10px; border: 1px solid #c9d6d1; border-radius: 8px; font: inherit; }',
            '#botao { padding: 10px 14px; border: 0; border-radius: 8px; background: #14784a; color: #fff; font: inherit; cursor: pointer; }'
        ].join('\n'),
        js: [
            "document.querySelector('#form-oi').addEventListener('submit', evento => {",
            '    evento.preventDefault();',
            "    const nome = document.querySelector('#nome').value || 'visitante';",
            "    document.querySelector('#saida').textContent = `Olá, ${nome}!`;",
            '});'
        ].join('\n')
    }
];

export const COLA_RAPIDA = {
    js: [
        { titulo: 'Buscar elemento', codigo: "const el = document.querySelector('#saida');" },
        { titulo: 'Evento de clique', codigo: "botao.addEventListener('click', () => {\n    \n});" },
        { titulo: 'Condição if / else', codigo: 'if (condicao) {\n    \n} else {\n    \n}' },
        { titulo: 'Laço for', codigo: 'for (let i = 0; i < 5; i++) {\n    console.log(i);\n}' },
        { titulo: 'Mostrar no console', codigo: "console.log('valor:', variavel);" }
    ],
    html: [
        { titulo: 'Título e parágrafo', codigo: '<h2>Título</h2>\n<p>Texto aqui.</p>' },
        { titulo: 'Link externo', codigo: '<a href="https://example.com" target="_blank" rel="noopener">Abrir site</a>' },
        { titulo: 'Lista com itens', codigo: '<ul>\n    <li>Item 1</li>\n    <li>Item 2</li>\n</ul>' },
        { titulo: 'Campo com rótulo', codigo: '<label for="campo">Nome</label>\n<input id="campo" type="text">' },
        { titulo: 'Botão', codigo: '<button id="acao" type="button">Clique</button>' }
    ],
    css: [
        { titulo: 'Centralizar com Flex', codigo: 'display: flex;\nalign-items: center;\njustify-content: center;\ngap: 12px;' },
        { titulo: 'Grade 2 colunas', codigo: 'display: grid;\ngrid-template-columns: 1fr 1fr;\ngap: 12px;' },
        { titulo: 'Espaçamento e borda', codigo: 'padding: 12px 16px;\nborder: 2px solid #c9d6d1;\nborder-radius: 12px;' },
        { titulo: 'Efeito ao passar o mouse', codigo: '#botao:hover {\n    background: #0f6039;\n}' },
        { titulo: 'Cores e fonte', codigo: 'color: #18302b;\nbackground: #f1f5f3;\nfont-family: system-ui, sans-serif;' }
    ]
};

/**
 * Extrai os seletores `#id` presentes em um trecho HTML, em ordem e sem repetição.
 *
 * @param {string} html Código HTML base.
 * @returns {string[]} Lista de seletores como `['#titulo', '#saida']`.
 */
export function extrairIdsHtml(html) {
    const ids = new Set();
    for (const match of String(html ?? '').matchAll(/\bid\s*=\s*(?:"([^"\s]+)"|'([^'\s]+)')/gi)) {
        const id = match[1] ?? match[2];
        if (id) ids.add(`#${id}`);
    }
    return [...ids];
}

const REGRAS_DICA = {
    js: [
        [/\bif\s*\([^)]*(?<![=!<>])=(?!=)[^)]*\)/, 'Atenção no `if`', 'Dentro de `if (...)`, um único `=` **atribui** valor em vez de comparar. Use `===` para comparar igualdade.'],
        [/===|!==/, 'Comparação estrita', '`===` e `!==` comparam **valor e tipo** (evitam surpresas como `\'5\' == 5`). Prefira sempre a versão com três caracteres.'],
        [/&&|\|\|/, 'Operadores lógicos', '`&&` (**E**) exige as duas condições verdadeiras; `||` (**OU**) basta uma delas ser verdadeira.'],
        [/\s\?\s[^:]+:\s/, 'Operador ternário', '`condicao ? valorSim : valorNao` é um `if/else` curto em uma linha. Útil para escolhas simples.'],
        [/\bquerySelectorAll\b/, 'Buscando vários elementos', '`querySelectorAll` devolve uma lista com **todos** os elementos que combinam com o seletor — percorra com `for...of` ou `forEach`.'],
        [/\b(?:querySelector|getElementById)\b/, 'Buscando no HTML', '`querySelector` pega o primeiro elemento que combina com o seletor (`#id`, `.classe` ou tag). Se não achar, retorna `null`.'],
        [/\b(?:createElement|appendChild|append|remove)\b/, 'Criando e removendo elementos', 'Use `document.createElement(\'li\')` para criar, `pai.append(filho)` para colocar na página e `el.remove()` para apagar.'],
        [/\bclassList\b/, 'Alternando classes CSS', '`el.classList.add(\'ativo\')`, `.remove()` e `.toggle()` mudam o visual usando classes do seu CSS.'],
        [/\.style\b/, 'Estilo direto no JS', '`el.style.color = \'red\'` altera um estilo em linha (use camelCase, ex.: `backgroundColor`). Para vários estilos, prefira `classList`.'],
        [/\.value\b/, 'Lendo campos (`.value`)', 'Campos `<input>`, `<select>` e `<textarea>` guardam o texto digitado em `.value` — sempre como **texto** (use `Number()` para contas).'],
        [/\baddEventListener\b/, 'Ouvindo eventos', 'Em `addEventListener(\'click\', funcao)`, passe o **nome** da função sem `()` no final — senão ela roda antes do clique.'],
        [/\bpreventDefault\b/, 'Evitando recarregar (`preventDefault`)', 'Em eventos de `<form>` (`submit`) ou links, `evento.preventDefault()` impede o navegador de recarregar ou sair da página.'],
        [/\b(?:textContent|innerHTML)\b/, 'Atualizando a tela', 'Prefira `textContent` para mostrar texto simples com segurança (ele não interpreta tags HTML).'],
        [/\bconsole\.(?:log|warn|error|info|table)\b/, 'Console', 'Tudo o que você passa para `console.log()` (e `warn`/`error`/`table`) aparece no painel **Console** abaixo da página — ótimo para conferir valores.'],
        [/\bprompt\b/, 'Entrada com `prompt`', '`prompt()` sempre devolve um **texto** (string). Se for fazer conta, converta com `Number(prompt(...))`.'],
        [/\b(?:alert|confirm)\b/, 'Janelas de diálogo', '`alert()` mostra um aviso e `confirm()` devolve `true` (OK) ou `false` (Cancelar).'],
        [/\b(?:Number|parseInt|parseFloat|isNaN)\b/, 'Convertendo para número', '`Number()` converte texto em número; `parseInt()` pega só a parte inteira e `isNaN(x)` testa se **não** é um número válido.'],
        [/\bMath\.(?:random|floor|ceil|round|max|min|abs|sqrt|pow)\b/, 'Funções matemáticas (`Math`)', '`Math.random()` gera número de 0 a quase 1; combine com `Math.floor()` para sortear inteiros (ex.: `Math.floor(Math.random() * 6) + 1`).'],
        [/\b(?:setTimeout|setInterval|clearTimeout|clearInterval)\b/, 'Temporizadores', '`setTimeout(fn, ms)` roda uma vez após o tempo; `setInterval(fn, ms)` repete (1000 ms = 1 segundo). Guarde o retorno para cancelar com `clear*`.'],
        [/\blocalStorage\b/, 'Salvando no navegador', '`localStorage.setItem(\'chave\', valor)` guarda apenas **textos**. Para arrays ou objetos, use `JSON.stringify` ao salvar e `JSON.parse` ao ler.'],
        [/\bJSON\.(?:parse|stringify)\b/, 'Convertendo JSON', '`JSON.stringify(obj)` transforma objeto/array em texto; `JSON.parse(texto)` faz o caminho inverso.'],
        [/\.(?:toLowerCase|toUpperCase|trim|split|replace|replaceAll|startsWith|endsWith|slice|substring|includes)\b/, 'Métodos de texto (string)', '`trim()` tira espaços das pontas, `toLowerCase()` padroniza minúsculas, `split(\',\')` quebra em array e `includes()` testa se contém um trecho.'],
        [/\.(?:push|pop|shift|unshift|splice|forEach|map|filter|find|reduce|sort|join|length)\b/, 'Trabalhando com arrays', '`push()` adiciona ao fim, `length` informa o tamanho, `join(\', \')` junta em texto e `map`/`filter`/`find` percorrem sem alterar o original.'],
        [/\b(?:switch|case)\b/, '`switch / case`', 'Bom para comparar **uma** variável com vários valores fixos. Lembre do `break` no fim de cada `case` para não cair no próximo.'],
        [/\b(?:try|catch)\b/, 'Tratando erros (`try / catch`)', 'O bloco `try` tenta rodar um código arriscado (como `JSON.parse`); se der erro, o `catch (erro)` captura em vez de parar tudo.'],
        [/\bfor\s*\([^)]*\bof\b/, 'Laço `for...of`', '`for (const item of lista)` percorre cada elemento do array ou lista do DOM sem precisar controlar índice `i`.'],
        [/\bfor\s*\(/, 'Laço `for`', 'No `for`, o fluxo é: **início** → **condição** → bloco → **passo**. Use **Passo a passo** para ver cada volta!'],
        [/\bwhile\b/, 'Laço `while`', 'No `while`, garanta que a condição mude dentro do bloco — senão o laço nunca termina (o tutor para em ~3s).'],
        [/\b(?:if|else)\b/, 'Condição `if / else`', '`if (condicao) { ... }` executa o bloco só quando a condição é verdadeira; `else` trata o caso contrário.'],
        [/=>/, 'Função seta (`=>`)', '`(a, b) => a + b` é uma forma curta de escrever função — muito comum em `map`, `filter` e `addEventListener`.'],
        [/\bfunction\b|\breturn\b/, 'Funções e `return`', '`return` encerra a função e devolve um valor para quem chamou. Sem `return`, a função devolve `undefined`.'],
        [/`[^`]*\$\{[^}]+\}[^`]*`/, 'Template string', 'Com crases `` `...` `` você mistura texto e variáveis usando `${variavel}`, sem precisar somar com `+`.'],
        [/\btypeof\b/, 'Tipo de valor (`typeof`)', '`typeof valor` devolve o tipo em texto (`\'string\'`, `\'number\'`, `\'boolean\'`, `\'object\'`, `\'undefined\'`).'],
        [/\bconst\b/, '`const` não muda', 'Use `const` para valores que não vão ser reatribuídos (como elementos do HTML). Se precisar mudar depois, use `let`.'],
        [/\blet\b/, 'Variável com `let`', 'Use `let` quando o valor vai mudar ao longo do programa (como um contador ou soma).'],
        [/\bvar\b/, 'Prefira `let` ou `const`', '`var` é a forma antiga de declarar variáveis e tem escopo confuso. Hoje, prefira `const` (fixo) ou `let` (muda).']
    ],
    html: [
        [/<!--/, 'Comentário HTML', 'Comentários `<!-- ... -->` não aparecem na página — ótimos para anotar o que cada parte faz.'],
        [/<a\b/i, 'Links (`<a>`)', 'Todo link precisa do atributo `href="https://..."`. Para abrir em nova aba, use `target="_blank" rel="noopener"`.'],
        [/<img\b/i, 'Imagens (`<img>`)', 'Use `src="..."` para o endereço e sempre inclua `alt="..."` descrevendo a imagem para acessibilidade.'],
        [/<form\b/i, 'Formulários (`<form>`)', 'No JS, ouça o evento `submit` e use `evento.preventDefault()` para evitar recarregar a página ao enviar.'],
        [/<(?:select|option|textarea)\b/i, 'Campos de escolha e texto', '`<select>` cria uma lista de `<option>` e `<textarea>` serve para textos de várias linhas.'],
        [/<(?:input|label)\b/i, 'Rótulos e campos', 'Conecte cada `<label for="id">` ao `<input id="id">` correspondente — clicar no texto já foca o campo!'],
        [/<button\b/i, 'Botões (`<button>`)', 'Dentro de `<form>`, use `type="button"` quando o botão não deve enviar o formulário (ou `type="submit"` para enviar).'],
        [/<(?:ul|ol|li)\b/i, 'Listas', 'Use `<ul>` para listas sem ordem e `<ol>` para passos numerados; cada item fica dentro de `<li>`.'],
        [/<(?:table|thead|tbody|tr|th|td)\b/i, 'Tabelas', 'Use tabelas apenas para **dados tabulares**: `<tr>` é linha, `<th>` é cabeçalho e `<td>` é célula comum.'],
        [/<h[1-6]\b/i, 'Hierarquia de títulos', 'Use um único `<h1>` para o título principal e siga a ordem `<h2>`, `<h3>`... sem pular níveis.'],
        [/<p\b/i, 'Parágrafos (`<p>`)', 'Prefira `<p>` para blocos de texto em vez de empilhar vários `<br>`.'],
        [/<(?:header|nav|main|footer|section|article|aside)\b/i, 'HTML semântico', 'Tags como `<header>`, `<main>`, `<section>` e `<footer>` dão significado ao layout e ajudam leitores de tela e SEO.'],
        [/<(?:div|span)\b/i, '`div` vs `span`', '`<div>` ocupa a linha inteira (bloco) e `<span>` fica dentro do texto (inline). Se houver uma tag semântica melhor, prefira ela.'],
        [/\b(?:id|class)\s*=/i, '`id` vs `class`', '`id` identifica **um** elemento único (`#nome` no CSS/JS); `class` pode se repetir em vários (`.nome`).'],
        [/\b(?:placeholder|required)\b/i, 'Atributos de formulário', '`placeholder` mostra uma dica antes de digitar e `required` impede enviar o campo vazio.']
    ],
    css: [
        [/@media\b/i, 'Responsividade (`@media`)', '`@media (max-width: 600px) { ... }` aplica regras apenas em telas menores — ótimo para adaptar o site ao celular.'],
        [/--[\w-]+|\bvar\(/i, 'Variáveis CSS', 'Defina cores/medidas em `:root { --cor: #14784a; }` e reutilize com `var(--cor)` para mudar o tema em um só lugar.'],
        [/\b(?:flex|justify-content|align-items|flex-direction|flex-wrap)\b/i, 'Flexbox', '`justify-content` alinha no eixo principal (horizontal por padrão) e `align-items` no eixo cruzado.'],
        [/\b(?:grid|grid-template|grid-column|grid-row)\b/i, 'CSS Grid', '`grid-template-columns: 1fr 1fr` cria duas colunas iguais; use `grid-column: 1 / -1` para atravessar todas.'],
        [/\bgap\b/i, 'Espaçamento com `gap`', 'Em Flexbox e Grid, `gap` dá espaço uniforme **entre** os itens sem precisar encher de `margin`.'],
        [/\bposition\s*:/i, 'Posicionamento (`position`)', '`relative` ajusta a partir do lugar original; `absolute` se baseia no ancestral posicionado; `fixed` e `sticky` acompanham a rolagem.'],
        [/\bbox-sizing\b/i, '`box-sizing: border-box`', 'Com `border-box`, `padding` e `border` entram **dentro** do `width`/`height` — evita caixas maiores do que você pediu.'],
        [/\b(?:width|height|max-width|min-height)\b/i, 'Tamanhos e limites', 'Prefira `max-width` (ex.: `650px`) em vez de `width` fixo para o conteúdo não estourar no celular.'],
        [/\b(?:border|border-radius|box-shadow)\b/i, 'Bordas e sombras', '`border-radius` arredonda os cantos (`999px` faz formato de pílula) e `box-shadow` dá profundidade sutil.'],
        [/\b(?:transition|transform|@keyframes|animation)\b/i, 'Transições e movimento', '`transition: background 0.2s` suaviza mudanças (como no `:hover`); prefira `transform` para mover/escalar com leveza.'],
        [/:(?:hover|focus|active|first-child|nth-child)\b/i, 'Pseudo-classes', '`:hover` atua ao passar o mouse, `:focus` no foco por teclado e `:active` enquanto o botão está pressionado.'],
        [/\b(?:font-family|font-size|font-weight|line-height|text-align)\b/i, 'Tipografia', '`line-height: 1.5` melhora a leitura de parágrafos; use `rem` em `font-size` para respeitar o zoom do usuário.'],
        [/\b(?:margin|padding)\b/i, 'Espaçamento', '`padding` é o espaço **por dentro** da borda; `margin` é o espaço **por fora**. `margin: 0 auto` centraliza blocos com largura definida.'],
        [/\b(?:color|background|opacity)\b/i, 'Cores e contraste', '`color` muda o texto e `background` muda o fundo. Mantenha bom contraste para facilitar a leitura.'],
        [/\bcursor\s*:/i, 'Cursor', 'Use `cursor: pointer` em elementos clicáveis para indicar que respondem ao clique.'],
        [/^\s*#[\w-]+/, 'Seletor por `#id`', '`#nome` estiliza o elemento com `id="nome"` no HTML. Use quando for algo único na página.'],
        [/^\s*\.[\w-]+/, 'Seletor por `.classe`', '`.nome` estiliza todos os elementos com `class="nome"` — ótimo para reutilizar estilos em vários cartões ou botões.']
    ]
};

/**
 * Devolve uma dica contextual curta para o código que o aluno selecionou (prioridade)
 * ou para a linha onde o cursor está.
 *
 * @param {{ selecao?: string, linha?: string }} contexto
 * @param {'js'|'html'|'css'} [linguagem='js']
 * @returns {{ titulo: string, texto: string } | null}
 */
export function dicaContextual({ selecao = '', linha = '' } = {}, linguagem = 'js') {
    const regras = REGRAS_DICA[linguagem] ?? REGRAS_DICA.js;
    const candidatos = [String(selecao ?? '').trim(), String(linha ?? '').trim()].filter(Boolean);
    for (const trecho of candidatos) {
        const achada = regras.find(([padrao]) => padrao.test(trecho));
        if (achada) return { titulo: achada[1], texto: achada[2] };
    }
    return null;
}
