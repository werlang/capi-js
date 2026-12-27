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
    assert.match(dicaContextual({ linha: 'if (pontos === 5) {}' }, 'js').titulo, /Comparação estrita/);
    assert.match(dicaContextual({ linha: 'if (a != b) {}' }, 'js').titulo, /Condição `if \/ else`/);

    // Seleção tem prioridade sobre o resto da linha.
    assert.match(
        dicaContextual({ selecao: 'console.log', linha: "const x = document.querySelector('#a'); console.log(x);" }, 'js').titulo,
        /Console/
    );
    assert.match(dicaContextual({ linha: "document.querySelectorAll('.item')" }, 'js').titulo, /vários elementos/);
    assert.match(dicaContextual({ linha: "card.classList.toggle('ativo');" }, 'js').titulo, /classes CSS/);
    assert.match(dicaContextual({ linha: 'Math.floor(Math.random() * 6)' }, 'js').titulo, /Math/);
    assert.match(dicaContextual({ linha: 'setTimeout(aviso, 1000);' }, 'js').titulo, /Temporizadores/);
    assert.match(dicaContextual({ linha: "localStorage.setItem('a', '1');" }, 'js').titulo, /Salvando/);
    assert.match(dicaContextual({ linha: 'JSON.parse(texto)' }, 'js').titulo, /JSON/);
    assert.match(dicaContextual({ linha: "nome.split(' ')" }, 'js').titulo, /texto \(string\)/);
    assert.match(dicaContextual({ linha: 'lista.map(dobrar)' }, 'js').titulo, /arrays/);
    assert.match(dicaContextual({ linha: 'for (const item of lista) {}' }, 'js').titulo, /for\.\.\.of/);
    assert.match(dicaContextual({ linha: 'const dobro = n => n * 2;' }, 'js').titulo, /seta/);
    assert.match(dicaContextual({ linha: 'const msg = `Oi, ${nome}!`;' }, 'js').titulo, /Template string/);
    assert.match(dicaContextual({ linha: 'switch (opcao) {' }, 'js').titulo, /switch/);
    assert.match(dicaContextual({ linha: 'try { ler(); } catch (e) {}' }, 'js').titulo, /try \/ catch/);
    assert.match(dicaContextual({ linha: 'var antigo = 1;' }, 'js').titulo, /Prefira `let` ou `const`/);
    assert.match(dicaContextual({ linha: '<a href="https://x.com">Oi</a>' }, 'html').titulo, /Links/);
    assert.match(dicaContextual({ linha: '<!-- anotação -->' }, 'html').titulo, /Comentário/);
    assert.match(dicaContextual({ linha: '<main>' }, 'html').titulo, /semântico/);
    assert.match(dicaContextual({ linha: '<div>' }, 'html').titulo, /`div` vs `span`/);
    assert.match(dicaContextual({ linha: '<table><tr><td>1</td></tr></table>' }, 'html').titulo, /Tabelas/);
    assert.match(dicaContextual({ linha: 'class="card"' }, 'html').titulo, /`id` vs `class`/);

    assert.match(dicaContextual({ linha: 'display: flex;' }, 'css').titulo, /Flexbox/);
    assert.match(dicaContextual({ linha: '@media (max-width: 600px) {' }, 'css').titulo, /Responsividade/);
    assert.match(dicaContextual({ linha: 'color: var(--verde);' }, 'css').titulo, /Variáveis CSS/);
    assert.match(dicaContextual({ linha: 'color: #14784a;' }, 'css').titulo, /Cores/);
    assert.match(dicaContextual({ linha: 'gap: 12px;' }, 'css').titulo, /gap/);
    assert.match(dicaContextual({ linha: 'position: sticky;' }, 'css').titulo, /position/);
    assert.match(dicaContextual({ linha: 'box-sizing: border-box;' }, 'css').titulo, /box-sizing/);
    assert.match(dicaContextual({ linha: 'border-radius: 12px;' }, 'css').titulo, /Bordas/);
    assert.match(dicaContextual({ linha: 'transition: transform 0.2s;' }, 'css').titulo, /Transições/);
    assert.match(dicaContextual({ linha: '#titulo {' }, 'css').titulo, /#id/);
    assert.match(dicaContextual({ linha: '.cartao {' }, 'css').titulo, /\.classe/);

    assert.equal(dicaContextual({ linha: 'const a = 1;' }, 'js').titulo, '`const` não muda');
    assert.equal(dicaContextual({ selecao: '', linha: '   ' }, 'js'), null);
});

test('EXEMPLOS_LIVRE traz projetos integrados e COLA_RAPIDA cobre js, html e css', function() {
    assert.ok(Array.isArray(EXEMPLOS_LIVRE) && EXEMPLOS_LIVRE.length >= 6);
    EXEMPLOS_LIVRE.forEach(ex => {
        assert.ok(ex.id && ex.titulo && ['js', 'html', 'css'].includes(ex.aba));
        assert.equal(typeof ex.html, 'string');
        assert.equal(typeof ex.css, 'string');
        assert.equal(typeof ex.js, 'string');
    });
    for (const ling of ['js', 'html', 'css']) {
        assert.ok(COLA_RAPIDA[ling].length >= 4, ling);
        COLA_RAPIDA[ling].forEach(item => assert.ok(item.titulo && item.codigo));
    }
});
