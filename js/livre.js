/**
 * Dados e helpers puros do Editor livre (sem DOM, testáveis diretamente no Node).
 */

export const HTML_BASE_LIVRE = '<h1 id="titulo">Olá!</h1>\n<p id="saida">O resultado aparece aqui.</p>\n<button id="botao">Clique aqui</button>';

export const CSS_BASE_LIVRE = 'body{margin:0;padding:18px;font:16px/1.5 system-ui,sans-serif;color:#18302b}button{padding:8px 14px;border:0;border-radius:8px;background:#14784a;color:#fff;font:inherit;cursor:pointer}';

export const EXEMPLOS_LIVRE = {
    js: [
        {
            id: 'contador',
            titulo: 'Contador (DOM)',
            codigo: [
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
            codigo: [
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
            codigo: [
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
            codigo: [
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
            codigo: [
                'function dobro(numero) {',
                '    return numero * 2;',
                '}',
                '',
                'const resultado = dobro(7);',
                "console.log('dobro(7) =', resultado);",
                "document.querySelector('#saida').textContent = `O dobro de 7 é ${resultado}.`;"
            ].join('\n')
        }
    ],
    html: [
        {
            id: 'cartao',
            titulo: 'Cartão de perfil',
            codigo: [
                '<main style="font-family: system-ui, sans-serif; padding: 18px; max-width: 340px;">',
                '    <h1>Ana Souza</h1>',
                '    <p>Estudante de desenvolvimento web.</p>',
                '    <a href="https://example.com" target="_blank" rel="noopener">Meu portfólio</a>',
                '</main>'
            ].join('\n')
        },
        {
            id: 'formulario',
            titulo: 'Formulário',
            codigo: [
                '<form style="font-family: system-ui, sans-serif; padding: 18px; display: grid; gap: 10px; max-width: 300px;">',
                '    <label for="nome">Seu nome</label>',
                '    <input id="nome" type="text" placeholder="Digite seu nome">',
                '    <label for="turma">Turma</label>',
                '    <select id="turma">',
                '        <option value="1a">1º semestre</option>',
                '        <option value="2a">2º semestre</option>',
                '    </select>',
                '    <button type="submit">Enviar</button>',
                '</form>'
            ].join('\n')
        },
        {
            id: 'lista-links',
            titulo: 'Lista e links',
            codigo: [
                '<section style="font-family: system-ui, sans-serif; padding: 18px;">',
                '    <h2>Meus links de estudo</h2>',
                '    <ul>',
                '        <li><a href="https://developer.mozilla.org" target="_blank" rel="noopener">MDN Web Docs</a></li>',
                '        <li><a href="https://javascript.info" target="_blank" rel="noopener">JavaScript.info</a></li>',
                '        <li><a href="https://web.dev" target="_blank" rel="noopener">web.dev</a></li>',
                '    </ul>',
                '</section>'
            ].join('\n')
        }
    ],
    css: [
        {
            id: 'flexbox',
            titulo: 'Flexbox',
            codigo: [
                'body {',
                '    display: flex;',
                '    flex-direction: column;',
                '    align-items: center;',
                '    justify-content: center;',
                '    gap: 12px;',
                '    min-height: 100vh;',
                '    margin: 0;',
                '    font-family: system-ui, sans-serif;',
                '    background: #f1f5f3;',
                '}',
                '',
                '#titulo { color: #14784a; margin: 0; }',
                '#saida { margin: 0; color: #526762; }',
                '#botao { padding: 10px 18px; border: 0; border-radius: 10px; background: #14784a; color: #fff; }'
            ].join('\n')
        },
        {
            id: 'grid',
            titulo: 'Grid',
            codigo: [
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
                '#saida { padding: 12px; border: 1px solid #c9d6d1; border-radius: 10px; margin: 0; }',
                '#botao { padding: 12px; border: 0; border-radius: 10px; background: #14784a; color: #fff; }'
            ].join('\n')
        },
        {
            id: 'hover',
            titulo: 'Botão :hover',
            codigo: [
                'body { margin: 0; padding: 24px; font-family: system-ui, sans-serif; color: #18302b; }',
                '#titulo { color: #14784a; }',
                '#botao {',
                '    padding: 12px 20px;',
                '    border: 0;',
                '    border-radius: 12px;',
                '    background: #14784a;',
                '    color: #ffffff;',
                '    font: inherit;',
                '    cursor: pointer;',
                '    transition: transform 0.15s, background 0.2s;',
                '}',
                '#botao:hover { background: #0f6039; transform: translateY(-2px); }'
            ].join('\n')
        }
    ]
};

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
        [/\bquerySelector(?:All)?\b/, 'Buscando no HTML', '`querySelector` pega o primeiro elemento que combina com o seletor (`#id`, `.classe` ou tag). Se não achar, retorna `null`.'],
        [/\baddEventListener\b/, 'Ouvindo eventos', 'Em `addEventListener(\'click\', funcao)`, passe o **nome** da função sem `()` no final — senão ela roda antes do clique.'],
        [/\b(?:textContent|innerHTML)\b/, 'Atualizando a tela', 'Prefira `textContent` para mostrar texto simples com segurança (ele não interpreta tags HTML).'],
        [/\bconsole\.log\b/, 'Console', 'Tudo o que você passa para `console.log()` aparece no painel **Console** abaixo da página — ótimo para conferir valores.'],
        [/\bprompt\b/, 'Entrada com `prompt`', '`prompt()` sempre devolve um **texto** (string). Se for fazer conta, converta com `Number(prompt(...))`.'],
        [/\b(?:alert|confirm)\b/, 'Janelas de diálogo', '`alert()` mostra um aviso e `confirm()` devolve `true` (OK) ou `false` (Cancelar).'],
        [/\bfor\s*\(/, 'Laço `for`', 'No `for`, o fluxo é: **início** → **condição** → bloco → **passo**. Use **Passo a passo** para ver cada volta!'],
        [/\bwhile\b/, 'Laço `while`', 'No `while`, garanta que a condição mude dentro do bloco — senão o laço nunca termina (o tutor para em ~3s).'],
        [/\bfunction\b|\breturn\b/, 'Funções e `return`', '`return` encerra a função e devolve um valor para quem chamou. Sem `return`, a função devolve `undefined`.'],
        [/\.(?:push|length|map|filter|join)\b/, 'Trabalhando com arrays', '`push()` adiciona ao fim, `length` informa o tamanho, `join(\', \')` junta em texto e `map`/`filter` criam novos arrays.'],
        [/\bconst\b/, '`const` não muda', 'Use `const` para valores que não vão ser reatribuídos (como elementos do HTML). Se precisar mudar depois, use `let`.'],
        [/\blet\b/, 'Variável com `let`', 'Use `let` quando o valor vai mudar ao longo do programa (como um contador ou soma).']
    ],
    html: [
        [/<a\b/i, 'Links (`<a>`)', 'Todo link precisa do atributo `href="https://..."`. Para abrir em nova aba, use `target="_blank" rel="noopener"`.'],
        [/<img\b/i, 'Imagens (`<img>`)', 'Sempre inclua o atributo `alt="..."` descrevendo a imagem para acessibilidade e leitores de tela.'],
        [/<(?:form|input|label)\b/i, 'Formulários', 'Conecte cada `<label for="id">` ao `<input id="id">` correspondente para melhorar acessibilidade e clique.'],
        [/<(?:ul|ol|li)\b/i, 'Listas', 'Use `<ul>` para listas sem ordem e `<ol>` para passos numerados; cada item fica dentro de `<li>`.'],
        [/<h[1-3]\b/i, 'Hierarquia de títulos', 'Use um `<h1>` para o título principal e `<h2>`/`<h3>` para subtítulos, sem pular níveis.'],
        [/<button\b/i, 'Botões', 'Em formulários, use `type="button"` quando o botão não deve enviar o formulário.']
    ],
    css: [
        [/\b(?:flex|justify-content|align-items|flex-direction)\b/i, 'Flexbox', '`justify-content` alinha no eixo principal (horizontal por padrão) e `align-items` no eixo cruzado.'],
        [/\b(?:grid|grid-template)\b/i, 'CSS Grid', '`grid-template-columns: 1fr 1fr` cria duas colunas iguais; use `gap` para o espaço entre elas.'],
        [/:hover\b/i, 'Estado `:hover`', '`:hover` aplica o estilo quando o mouse passa por cima. Combine com `transition` para suavizar a mudança.'],
        [/\b(?:margin|padding)\b/i, 'Espaçamento', '`padding` é o espaço **por dentro** da borda; `margin` é o espaço **por fora**, entre um elemento e outro.'],
        [/\b(?:color|background)\b/i, 'Cores', '`color` muda a cor do texto; `background` muda a cor de fundo. Confira sempre o contraste para facilitar a leitura.']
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
