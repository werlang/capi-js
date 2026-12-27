import test from 'node:test';
import assert from 'node:assert/strict';
import {
    chaveProgresso,
    chaveProgressoLista,
    ehModoLivre,
    ehModoProfessor,
    extrairJsonDeTexto,
    extrairPrompt,
    montarLinksCompartilhamento,
    montarListaJson,
    montarPaginaDoConfig,
    montarPedidoPalco,
    normalizarUrl,
    parecePrompt,
    resolverModoInicio,
    resolverOrigemUrl,
    slugArquivo
} from '../js/carregador.js';

test('normalizarUrl converte links blob do GitHub para raw', function() {
    const url = normalizarUrl('https://github.com/ifsul/pw1/blob/main/01-eventos/clique/tutor.json');
    assert.equal(url, 'https://raw.githubusercontent.com/ifsul/pw1/main/01-eventos/clique/tutor.json');
});

test('normalizarUrl mantém http/https e rejeita protocolos perigosos', function() {
    assert.equal(normalizarUrl('https://exemplo.edu.br/a/tutor.json'), 'https://exemplo.edu.br/a/tutor.json');
    assert.throws(() => normalizarUrl('javascript:alert(1)'), /Protocolo/);
    assert.throws(() => normalizarUrl('data:application/json,{}'), /Protocolo/);
});

test('resolverOrigemUrl trata ?json, ?url, ?exercicio e query vazia', function() {
    const baseApp = 'https://prof.github.io/tutor-js/';

    assert.equal(resolverOrigemUrl('', baseApp), null);

    const porJson = resolverOrigemUrl('?json=https://exemplo.edu.br/aula1/tutor.json', baseApp);
    assert.equal(porJson.modo, 'json');
    assert.equal(porJson.urlJson, 'https://exemplo.edu.br/aula1/tutor.json');
    assert.equal(porJson.base, 'https://exemplo.edu.br/aula1/');

    const porUrl = resolverOrigemUrl('?url=https://github.com/u/r/blob/main/ex/tutor.json', baseApp);
    assert.equal(porUrl.urlJson, 'https://raw.githubusercontent.com/u/r/main/ex/tutor.json');

    const local = resolverOrigemUrl('?exercicio=exemplos/placar', baseApp);
    assert.equal(local.modo, 'exercicio');
    assert.equal(local.urlJson, 'https://prof.github.io/tutor-js/exemplos/placar/tutor.json');
    assert.equal(local.base, 'https://prof.github.io/tutor-js/exemplos/placar/');

    const remoto = resolverOrigemUrl('?exercicio=https://exemplo.edu.br/pw1/clique', baseApp);
    assert.equal(remoto.urlJson, 'https://exemplo.edu.br/pw1/clique/tutor.json');
    assert.equal(remoto.base, 'https://exemplo.edu.br/pw1/clique/');

    assert.throws(() => resolverOrigemUrl('?exercicio=../segredo', baseApp), /não é válido/);
});

test('montarPaginaDoConfig prioriza html inline e exige quando pedido', async function() {
    const inline = await montarPaginaDoConfig(
        { html: '<h1>Oi</h1>', css: 'h1{color:red}' },
        { base: 'https://x.test/', exigirHtmlInline: true }
    );
    assert.deepEqual(inline, { html: '<h1>Oi</h1>', css: 'h1{color:red}', base: 'https://x.test/' });

    await assert.rejects(
        () => montarPaginaDoConfig({ pagina: 'index.html' }, { exigirHtmlInline: true }),
        /"html"/
    );

    const buscada = await montarPaginaDoConfig(
        { pagina: 'app.html', css: 'body{}' },
        {
            base: 'https://x.test/ex/',
            exigirHtmlInline: false,
            buscarTexto: async url => {
                assert.equal(url, 'https://x.test/ex/app.html');
                return '<main>OK</main>';
            }
        }
    );
    assert.deepEqual(buscada, { html: '<main>OK</main>', css: 'body{}', base: 'https://x.test/ex/' });
});

test('chaveProgresso gera chave por origem ou slug local estável', function() {
    assert.equal(chaveProgresso('exemplos/placar', { titulo: 'X' }), 'tutor:exemplos/placar');
    assert.equal(chaveProgresso('', { titulo: 'Placar da Gincana!' }), 'tutor:local:placar-da-gincana');
});

test('extrairPrompt devolve apenas o texto abaixo do primeiro separador ---', function() {
    const md = '# Título\n\nInstrução.\n\n---\n\nCorpo do prompt\n\n---\n\nParte final\n';
    assert.equal(extrairPrompt(md), 'Corpo do prompt\n\n---\n\nParte final');
    assert.equal(extrairPrompt('  Texto sem separador  '), 'Texto sem separador');
    assert.equal(extrairPrompt(''), '');
});

test('montarLinksCompartilhamento gera links de aluno, conferência e iframe', function() {
    const links = montarLinksCompartilhamento(
        'https://github.com/ifsul/pw1/blob/main/01/tutor.json',
        'https://prof.github.io/tutor-js/?exercicio=exemplos/placar#topo'
    );
    assert.equal(links.urlNormalizada, 'https://raw.githubusercontent.com/ifsul/pw1/main/01/tutor.json');
    assert.equal(
        links.linkAluno,
        'https://prof.github.io/tutor-js/?json=https%3A%2F%2Fraw.githubusercontent.com%2Fifsul%2Fpw1%2Fmain%2F01%2Ftutor.json'
    );
    assert.equal(links.linkConferir, `${links.linkAluno}&conferir`);
    assert.match(links.codigoIframe, /^<iframe[\s\S]*embed=1"[\s\S]*<\/iframe>$/);
    assert.throws(() => montarLinksCompartilhamento('javascript:alert(1)', 'https://prof.github.io/tutor-js/'), /Protocolo/);
});

test('slugArquivo, chaveProgressoLista e montarListaJson funcionam corretamente', function() {
    assert.equal(slugArquivo('Lista 01 — DOM & Eventos!'), 'lista-01-dom-eventos');
    assert.equal(slugArquivo('   ', 'padrao'), 'padrao');

    const lista = { titulo: 'Lista 01' };
    const ex = { titulo: 'Placar da Gincana' };
    assert.equal(
        chaveProgressoLista('', lista, 0, ex),
        'tutor:local:lista-01:ex-1:placar-da-gincana'
    );
    assert.equal(
        chaveProgressoLista('https://exemplo.edu/l1.json', lista, 1, { id: 'calc', titulo: 'Calc' }),
        'tutor:https://exemplo.edu/l1.json:ex-2:calc'
    );

    const pacote = montarListaJson({
        titulo: 'Lista 01 — Eventos',
        descricao: '  Resolva em ordem.  ',
        exercicios: [ex]
    });
    assert.equal(pacote.nomeArquivo, 'lista-01-eventos.json');
    assert.deepEqual(pacote.lista, {
        versao: 1,
        tipo: 'lista',
        titulo: 'Lista 01 — Eventos',
        descricao: 'Resolva em ordem.',
        exercicios: [ex]
    });

    assert.throws(() => montarListaJson({ titulo: '   ', exercicios: [ex] }), /título/);
    assert.throws(() => montarListaJson({ titulo: 'Lista', exercicios: [] }), /pelo menos um/);
});

test('montarPaginaDoConfig aceita linguagem html sem html inline e montarPedidoPalco adapta por linguagem', async function() {
    const semHtml = await montarPaginaDoConfig(
        { linguagem: 'html', css: 'h1{color:green}', js: 'console.log(1)' },
        { base: 'https://x.test/', exigirHtmlInline: true }
    );
    assert.deepEqual(semHtml, { html: '', css: 'h1{color:green}', js: 'console.log(1)', base: 'https://x.test/' });

    assert.deepEqual(
        montarPedidoPalco(semHtml, '<h1>Oi</h1>', 'html'),
        { html: '<h1>Oi</h1>', css: 'h1{color:green}', js: 'console.log(1)', base: 'https://x.test/', codigo: 'console.log(1)' }
    );
    assert.deepEqual(
        montarPedidoPalco({ html: '<p>A</p>', css: 'p{margin:0}', js: 'const x = 1;' }, 'p{color:red}', 'css'),
        { html: '<p>A</p>', css: 'p{margin:0}\np{color:red}', js: 'const x = 1;', codigo: 'const x = 1;' }
    );
    assert.deepEqual(
        montarPedidoPalco({ html: '<p>A</p>', css: '' }, 'console.log(2)', 'js'),
        { html: '<p>A</p>', css: '', codigo: 'console.log(2)' }
    );
});

test('ehModoProfessor reconhece ?professor e ?modo=professor', function() {
    assert.equal(ehModoProfessor(''), false);
    assert.equal(ehModoProfessor('?modo=aluno'), false);
    assert.equal(ehModoProfessor('?professor'), true);
    assert.equal(ehModoProfessor('?professor=1'), true);
    assert.equal(ehModoProfessor('?modo=professor'), true);
});

test('resolverModoInicio resolve inicio, aluno e professor', function() {
    assert.equal(resolverModoInicio(''), 'inicio');
    assert.equal(resolverModoInicio('?outro=1'), 'inicio');
    assert.equal(resolverModoInicio('?aluno'), 'aluno');
    assert.equal(resolverModoInicio('?modo=aluno'), 'aluno');
    assert.equal(resolverModoInicio('?professor'), 'professor');
    assert.equal(resolverModoInicio('?modo=professor'), 'professor');
});

test('ehModoLivre reconhece ?livre, ?editor e ?modo=livre', function() {
    assert.equal(ehModoLivre(''), false);
    assert.equal(ehModoLivre('?aluno'), false);
    assert.equal(ehModoLivre('?livre'), true);
    assert.equal(ehModoLivre('?editor'), true);
    assert.equal(ehModoLivre('?modo=livre'), true);
});

test('extrairJsonDeTexto extrai bloco markdown e preserva JSON puro; parecePrompt detecta o prompt', function() {
    const puro = '{"versao": 1, "codigo": "```js```"}';
    assert.equal(extrairJsonDeTexto(`  ${puro}  `), puro);

    const respostaIa = 'Aqui está o tutorial:\n\n```json\n{"versao": 1, "titulo": "Oi"}\n```\n\nEspero que ajude!';
    assert.equal(extrairJsonDeTexto(respostaIa), '{"versao": 1, "titulo": "Oi"}');

    const semLang = '```\n{"versao": 1}\n```';
    assert.equal(extrairJsonDeTexto(semLang), '{"versao": 1}');

    assert.equal(parecePrompt('# Prompt: Gerar tutor.json'), true);
    assert.equal(parecePrompt('Transforme o exercício informado pelo professor em um tutorial'), true);
    assert.equal(parecePrompt('{"versao": 1}'), false);
});
