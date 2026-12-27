import test from 'node:test';
import assert from 'node:assert/strict';
import { COLA_RAPIDA, EXEMPLOS_LIVRE, dicaContextual, extrairIdsHtml } from '../js/livre.js';

test('extrairIdsHtml encontra IDs únicos em ordem', function() {
    const html = '<h1 id="titulo">Oi</h1><p id=\'saida\'></p><span id="titulo">dup</span><button id="botao">Ir</button>';
    assert.deepEqual(extrairIdsHtml(html), ['#titulo', '#saida', '#botao']);
    assert.deepEqual(extrairIdsHtml('<p>sem id</p>'), []);
});

test('dicaContextual prioriza seleção, evita falso positivo de = em if === e cobre JS/HTML/CSS', function() {
    assert.match(dicaContextual({ linha: 'if (pontos = 5) {}' }, 'js').titulo, /Atenção no `if`/);
    assert.equal(dicaContextual({ linha: 'if (pontos === 5) {}' }, 'js'), null);
    assert.equal(dicaContextual({ linha: 'if (a != b) {}' }, 'js'), null);

    // Seleção tem prioridade sobre o resto da linha.
    assert.match(
        dicaContextual({ selecao: 'console.log', linha: "const x = document.querySelector('#a'); console.log(x);" }, 'js').titulo,
        /Console/
    );
    assert.match(dicaContextual({ linha: '<a href="https://x.com">Oi</a>' }, 'html').titulo, /Links/);
    assert.match(dicaContextual({ linha: 'display: flex;' }, 'css').titulo, /Flexbox/);
    assert.equal(dicaContextual({ linha: 'const a = 1;' }, 'js').titulo, '`const` não muda');
    assert.equal(dicaContextual({ selecao: '', linha: '   ' }, 'js'), null);
});

test('EXEMPLOS_LIVRE e COLA_RAPIDA cobrem js, html e css', function() {
    for (const ling of ['js', 'html', 'css']) {
        assert.ok(EXEMPLOS_LIVRE[ling].length >= 3, ling);
        assert.ok(COLA_RAPIDA[ling].length >= 4, ling);
        EXEMPLOS_LIVRE[ling].forEach(ex => assert.ok(ex.id && ex.titulo && ex.codigo));
        COLA_RAPIDA[ling].forEach(item => assert.ok(item.titulo && item.codigo));
    }
});
