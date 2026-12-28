import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { ajudaPara, codigoCombina, codigoDePartida, ehLista, linhasNovas, semComentarios, validarConfig, validarEntrada, validarLista } from '../js/regras.js';
import { explicarErro } from '../js/erros.js';

const raiz = new URL('../', import.meta.url);
const ler = caminho => JSON.parse(readFileSync(new URL(caminho, raiz), 'utf8'));
const catalogo = ler('catalogo.json');

for (const { pasta } of catalogo) {
    const config = ler(`${pasta}/tutor.json`);

    test(`${pasta}: formato certo e página existente`, function() {
        assert.deepEqual(validarConfig(config), []);
        assert.ok(config.html?.trim() || existsSync(new URL(`${pasta}/${config.pagina ?? 'index.html'}`, raiz)));
    });

    test(`${pasta}: nenhuma ajuda reclama da solução`, function() {
        config.etapas.filter(etapa => etapa.solucao).forEach(function(etapa) {
            const ajudas = (etapa.ajudas ?? []).filter(ajuda => !ajuda.seErro);
            assert.equal(ajudaPara({ ajudas }, etapa.solucao), '', etapa.id);
        });
    });
}

test('os comentários não contam como código, mas os textos sim', function() {
    assert.equal(semComentarios("a = 'http://x'; // oi"), "a = 'http://x'; ");
    assert.equal(codigoCombina('// let pontos = 0;', 'let\\s+pontos'), false);
});

test('as ajudas do placar reconhecem os enganos que descrevem', function() {
    const etapas = ler('exemplos/placar/tutor.json').etapas;
    const somar = etapas.find(etapa => etapa.id === 'somar');
    const fim = etapas.find(etapa => etapa.id === 'fim');
    assert.match(ajudaPara(somar, "b.addEventListener('click', function() {\n let pontos = 0;\n});"), /dentro/);
    assert.match(ajudaPara(fim, 'if (pontos = 5) {}'), /===/);
    assert.match(ajudaPara(fim, "b.addEventListener('click', function() {\n});\nif (pontos === 5) {}"), /fora do evento/);
});

test('o placar separa previsão e observação da implementação, preservando o código anterior', function() {
    const config = ler('exemplos/placar/tutor.json');
    const indiceFim = config.etapas.findIndex(etapa => etapa.id === 'fim');
    const observacao = config.etapas[indiceFim - 1];
    const somar = config.etapas.find(etapa => etapa.id === 'somar');
    assert.equal(observacao.id, 'observar-fim');
    assert.deepEqual(observacao.blocos.map(bloco => bloco.tipo), ['aposta', 'quiz']);
    assert.equal(observacao.objetivos, undefined);
    assert.ok(observacao.paradas.every(trecho => observacao.observacao.codigo.includes(trecho)));
    assert.equal(codigoDePartida(config, indiceFim), somar.solucao);
    assert.equal(config.etapas[indiceFim].blocos, undefined);

    const visor = { textContent: '' };
    const mensagem = { textContent: '' };
    const botao = {
        disabled: false,
        addEventListener(tipo, funcao) {
            assert.equal(tipo, 'click');
            this.aoClicar = funcao;
        },
        clicar() {
            if (!this.disabled) this.aoClicar();
        }
    };
    const elementos = { '#pontos': visor, '#aviso': mensagem, '#btn-ponto': botao };
    runInNewContext(observacao.observacao.codigo, { document: { querySelector: seletor => elementos[seletor] } });
    botao.clicar();
    assert.equal(String(visor.textContent), '4');
    assert.equal(mensagem.textContent, 'Valendo!');
    botao.clicar();
    assert.equal(String(visor.textContent), '5');
    assert.equal(mensagem.textContent, 'Fim de jogo!');
    assert.equal(botao.disabled, true);
    botao.clicar();
    assert.equal(String(visor.textContent), '5');
});

test('observação exige JavaScript e código próprio em lição sem objetivos', function() {
    const config = ler('exemplos/placar/tutor.json');
    const etapa = config.etapas.find(item => item.id === 'observar-fim');
    assert.deepEqual(validarConfig(config), []);

    etapa.observacao.codigo = ' ';
    assert.ok(validarConfig(config).some(problema => problema.includes('"observacao" precisa de "codigo"')));
    etapa.observacao.codigo = 'console.log(1);';
    etapa.solucao = 'console.log(1);';
    assert.ok(validarConfig(config).some(problema => problema.includes('lição sem objetivos, inicio ou solucao')));
    delete etapa.solucao;
    config.linguagem = 'css';
    assert.ok(validarConfig(config).some(problema => problema.includes('"observacao" só funciona com JavaScript')));
});

test('o código de partida vem da solução anterior', function() {
    const config = { etapas: [{ inicio: 'a', solucao: 'b' }, {}, { solucao: 'c' }] };
    assert.equal(codigoDePartida(config, 0), 'a');
    assert.equal(codigoDePartida(config, 2), 'b');
});

test('linhasNovas aponta só o que mudou', function() {
    assert.deepEqual(linhasNovas('a\nb', 'a\nx\nb\nb'), [2, 4]);
});

test('a validação aponta objetivo sem verificação', function() {
    const config = ler('exemplos/placar/tutor.json');
    config.etapas.find(etapa => etapa.id === 'acender').roteiro = [];
    assert.ok(validarConfig(config).some(problema => problema.includes('objetivo zero')));
});

test('a validação impede blocos de lição dentro de etapas com código e exige conclusão nas etapas sem código', function() {
    const config = ler('exemplos/placar/tutor.json');
    const etapaComCodigo = config.etapas.find(etapa => etapa.id === 'acender');
    etapaComCodigo.blocos.push({
        tipo: 'ordenar',
        pedido: 'Ordene',
        linhas: ['a', 'b', 'c'],
        retorno: 'ok'
    });
    const problemasCodigo = validarConfig(config);
    assert.ok(problemasCodigo.some(problema => problema.includes('"ordenar"') && problema.includes('etapa própria')));

    const configSemConclusao = ler('exemplos/placar/tutor.json');
    const etapaSemCodigo = configSemConclusao.etapas.find(etapa => etapa.id === 'achar-e-trocar');
    etapaSemCodigo.blocos = etapaSemCodigo.blocos.filter(bloco => bloco.tipo === 'animacao');
    const problemasSemCodigo = validarConfig(configSemConclusao);
    assert.ok(problemasSemCodigo.some(problema => problema.includes('"quiz" ou "ordenar"')));
});

test('a validação confere html, css, base e pagina opcionais', function() {
    const valido = ler('exemplos/placar/tutor.json');
    assert.deepEqual(validarConfig({ ...valido, html: '<p>oi</p>', css: 'p{}', base: 'https://exemplo.com/' }), []);

    const invalido = { ...valido, html: '   ', css: 123, base: {}, pagina: '' };
    const problemas = validarConfig(invalido);
    assert.ok(problemas.some(p => p.includes('html:')));
    assert.ok(problemas.some(p => p.includes('css:')));
    assert.ok(problemas.some(p => p.includes('base:')));
    assert.ok(problemas.some(p => p.includes('pagina:')));
});

test('a validação aceita entradas, acao responder e verifica alerta e rejeita formas inválidas', function() {
    const base = {
        versao: 1,
        titulo: 'Saudação',
        html: '<button id="go">Ir</button>',
        abertura: 'Oi',
        final: { fala: 'Fim' },
        etapas: [{
            id: 'oi',
            titulo: 'Cumprimentar',
            aprende: 'prompt e alert',
            fala: 'Peça o nome e dê oi.',
            inicio: '',
            entradas: ['Ana', true, null, 5],
            objetivos: [
                { id: 'alerta1', texto: 'Mostra oi', erro: 'Mostrou `{recebido}`.' },
                { id: 'alerta2', texto: 'Mostra tchau', erro: 'Mostrou `{recebido}`.' }
            ],
            roteiro: [
                { verifica: 'alerta', objetivo: 'alerta1', contem: 'Ana' },
                { acao: 'responder', valores: ['Bia'] },
                { acao: 'clicar', alvo: '#go' },
                { verifica: 'alerta', indice: 1, objetivo: 'alerta2', igual: 'Oi, Bia' }
            ],
            dicas: ['Use prompt e alert.'],
            solucao: "const n = prompt('Nome?'); alert('Oi, ' + n);",
            vitoria: 'Boa!'
        }]
    };
    assert.deepEqual(validarConfig(base), []);

    const invalido = structuredClone(base);
    invalido.etapas[0].entradas = [{ nome: 'Ana' }];
    invalido.etapas[0].roteiro = [
        { acao: 'responder' },
        { verifica: 'alerta', objetivo: 'alerta1' }
    ];
    const problemas = validarConfig(invalido);
    assert.ok(problemas.some(p => p.includes('"entradas"')));
    assert.ok(problemas.some(p => p.includes('"responder"')));
    assert.ok(problemas.some(p => p.includes('"igual" ou "contem"')));
});

test('ehLista, validarLista e validarEntrada validam listas de exercícios e rejeitam erros', function() {
    const ex1 = ler('exemplos/placar/tutor.json');
    const ex2 = { ...structuredClone(ex1), titulo: 'Segundo exercício', html: '<p>2</p>' };
    const lista = { versao: 1, tipo: 'lista', titulo: 'Lista 01', descricao: 'Faça em ordem.', exercicios: [ex1, ex2] };

    assert.equal(ehLista(lista), true);
    assert.equal(ehLista(ex1), false);
    assert.deepEqual(validarLista(lista), []);
    assert.deepEqual(validarEntrada(lista), []);
    assert.deepEqual(validarEntrada(ex1), []);

    assert.ok(validarLista({ versao: 1, tipo: 'lista', titulo: ' ', exercicios: [] }).some(p => p.includes('titulo')));
    assert.ok(validarLista({ versao: 1, tipo: 'lista', titulo: 'Lista', exercicios: [] }).some(p => p.includes('exercicios')));

    const comListaAninhada = { versao: 1, tipo: 'lista', titulo: 'Pai', exercicios: [lista] };
    assert.ok(validarLista(comListaAninhada).some(p => p.includes('lista dentro de outra lista')));

    const exInvalido = { ...structuredClone(ex1), titulo: '' };
    assert.ok(validarLista({ versao: 1, tipo: 'lista', titulo: 'Lista', exercicios: [exInvalido] }).some(p => p.includes('Exercício 1')));
});

test('a validação rejeita memoria não-objeto em animacao e opções não-string em aposta', function() {
    const base = ler('exemplos/placar/tutor.json');
    const comMemoriaTexto = structuredClone(base);
    comMemoriaTexto.etapas.find(etapa => etapa.id === 'achar-e-trocar').blocos[0].quadros[0].memoria = '7 % 2 = 1';
    assert.ok(validarConfig(comMemoriaTexto).some(p => p.includes('"memoria"')));

    const comMemoriaArray = structuredClone(base);
    comMemoriaArray.etapas.find(etapa => etapa.id === 'achar-e-trocar').blocos[0].quadros[0].memoria = [1, 2];
    assert.ok(validarConfig(comMemoriaArray).some(p => p.includes('"memoria"')));

    const comMemoriaObjeto = structuredClone(base);
    comMemoriaObjeto.etapas.find(etapa => etapa.id === 'achar-e-trocar').blocos[0].quadros[0].memoria = { x: 1, tag: '<h1>' };
    assert.deepEqual(validarConfig(comMemoriaObjeto), []);

    const comApostaInvalida = structuredClone(base);
    comApostaInvalida.etapas.find(etapa => etapa.id === 'acender').blocos.push({
        tipo: 'aposta',
        pergunta: 'O que acontece?',
        opcoes: [{ texto: 'Errado', retorno: 'Não' }, 'Certo'],
        correta: 1,
        porque: 'Porque sim.'
    });
    assert.ok(validarConfig(comApostaInvalida).some(p => p.includes('"aposta"')));
});

test('a validação aceita verifica console válido e rejeita sem igual/contem', function() {
    const base = {
        versao: 1,
        titulo: 'Console',
        html: '<p>Veja o console</p>',
        abertura: 'Oi',
        final: { fala: 'Fim' },
        etapas: [{
            id: 'log',
            titulo: 'Mostrar no console',
            aprende: 'console.log',
            fala: 'Escreva no console.',
            inicio: '',
            objetivos: [
                { id: 'c1', texto: 'Mostra olá', erro: 'Mostrou `{recebido}`.' },
                { id: 'c2', texto: 'Mostra 42 na segunda linha', erro: 'Mostrou `{recebido}`.' }
            ],
            roteiro: [
                { verifica: 'console', objetivo: 'c1', contem: 'olá' },
                { verifica: 'console', indice: 1, objetivo: 'c2', igual: '42' }
            ],
            dicas: ['Use console.log.'],
            solucao: "console.log('olá');\nconsole.log(42);",
            vitoria: 'Boa!'
        }]
    };
    assert.deepEqual(validarConfig(base), []);

    const invalido = structuredClone(base);
    invalido.etapas[0].roteiro = [{ verifica: 'console', objetivo: 'c1' }];
    assert.ok(validarConfig(invalido).some(p => p.includes('"igual" ou "contem"')));
});

test('semComentarios, codigoCombina e validarConfig suportam html e css com estilo e atributo', function() {
    assert.equal(semComentarios('<!-- <h1>oi</h1> --><h1>ok</h1>', 'html'), '<h1>ok</h1>');
    assert.equal(codigoCombina('<!-- <h1>oi</h1> --><p>ok</p>', '<h1', 'html'), false);
    assert.equal(semComentarios('/* color: red; */ a { content: "/* keep */"; }', 'css'), ' a { content: "/* keep */"; }');
    assert.equal(codigoCombina('/* display: flex; */ .box { display: block; }', 'display\\s*:\\s*flex', 'css'), false);

    const htmlTutor = {
        versao: 1,
        linguagem: 'html',
        titulo: 'Cartão HTML',
        css: 'body { font-family: sans-serif; }',
        abertura: 'Vamos montar HTML.',
        final: { fala: 'Pronto!' },
        etapas: [{
            id: 'link',
            titulo: 'Criar link',
            aprende: 'Tag a e href',
            fala: 'Crie um link.',
            inicio: '',
            objetivos: [{ id: 'href', texto: 'Link aponta para https://ifsul.edu.br', erro: 'Faltou o href certo (`{recebido}`).' }],
            roteiro: [{ verifica: 'atributo', alvo: 'a', atributo: 'href', objetivo: 'href', igual: 'https://ifsul.edu.br' }],
            dicas: ['Use a tag `<a>` com `href`.'],
            solucao: '<a href="https://ifsul.edu.br">IFSul</a>',
            vitoria: 'Boa!'
        }]
    };
    assert.deepEqual(validarConfig(htmlTutor), []);

    const cssTutor = {
        versao: 1,
        linguagem: 'css',
        titulo: 'Flexbox',
        html: '<div class="caixa"><span>A</span></div>',
        css: '.caixa { padding: 8px; }',
        js: '',
        abertura: 'Vamos estilizar.',
        final: { fala: 'Pronto!' },
        etapas: [{
            id: 'flex',
            titulo: 'Ativar flex',
            aprende: 'display: flex',
            fala: 'Use Flexbox.',
            inicio: '.caixa {\n\n}',
            objetivos: [{ id: 'display', texto: 'Usa `display: flex`', erro: 'Está `{recebido}`.' }],
            roteiro: [{ verifica: 'estilo', alvo: '.caixa', propriedade: 'display', objetivo: 'display', igual: 'flex' }],
            dicas: ['Adicione `display: flex;`.'],
            solucao: '.caixa { display: flex; }',
            vitoria: 'Boa!'
        }]
    };
    assert.deepEqual(validarConfig(cssTutor), []);

    const invalidos = validarConfig({
        ...cssTutor,
        linguagem: 'ruby',
        js: 123,
        etapas: [{
            ...cssTutor.etapas[0],
            objetivos: [
                { id: 'display', texto: 'Usa flex', erro: 'Erro' },
                { id: 'attr', texto: 'Tem href', erro: 'Erro' }
            ],
            roteiro: [
                { verifica: 'estilo', alvo: '.caixa', objetivo: 'display', igual: 'flex' },
                { verifica: 'atributo', alvo: 'a', objetivo: 'attr', igual: 'x' }
            ]
        }]
    });
    assert.ok(invalidos.some(p => p.includes('linguagem:')));
    assert.ok(invalidos.some(p => p.includes('js:')));
    assert.ok(invalidos.some(p => p.includes('"propriedade"')));
    assert.ok(invalidos.some(p => p.includes('"atributo"')));
});

test('erros comuns são explicados em português', function() {
    assert.match(explicarErro({ mensagem: 'Uncaught ReferenceError: ponto is not defined', linha: 3 }), /Linha 3.*`ponto`/);
    assert.match(explicarErro({ mensagem: "ReferenceError: Can't find variable: total" }), /`total`/);
    assert.match(explicarErro({ mensagem: "Cannot set properties of null (setting 'textContent')" }), /querySelector/);
    assert.match(explicarErro({ mensagem: "Cannot read properties of undefined (reading 'length')" }), /`length`.*`undefined`/);
    assert.match(explicarErro({ mensagem: "ReferenceError: Cannot access 'contador' before initialization" }), /`contador`.*antes/);
    assert.match(explicarErro({ mensagem: 'SyntaxError: Missing initializer in const declaration' }), /`const`/);
    assert.match(explicarErro({ mensagem: 'SyntaxError: Illegal return statement' }), /`return` fora/);
    assert.match(explicarErro({ mensagem: 'SyntaxError: Invalid left-hand side in assignment' }), /lado esquerdo/);
    assert.match(explicarErro({ mensagem: "SyntaxError: Failed to execute 'querySelector': '123#' is not a valid selector." }), /seletor CSS/);
    assert.match(explicarErro({ mensagem: 'RangeError: Maximum call stack size exceeded' }), /chamando a si mesma/);
    assert.match(explicarErro({ mensagem: 'TypeError: numero is not iterable' }), /`numero`.*`for\.\.\.of`/);
    assert.match(explicarErro({ mensagem: "SyntaxError: Unexpected token 'export'" }), /`import` ou `export`/);
    assert.match(explicarErro({ mensagem: 'SyntaxError: Cannot use import statement outside a module' }), /`import` ou `export`/);
    assert.match(explicarErro({ mensagem: "SyntaxError: Unexpected identifier 'nome'" }), /`nome`/);
    assert.match(explicarErro({ mensagem: 'Erro totalmente novo' }), /O navegador disse: `Erro totalmente novo`/);
});
