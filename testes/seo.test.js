import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TELAS, seoDaTela, seoDoConteudo } from '../js/seo.js';

const SITE = 'https://exemplo.github.io/capi-js/';
const ler = caminho => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');

test('seoDaTela gera canônica limpa, sem index.html nem parâmetros extras', function() {
    assert.equal(seoDaTela('inicio', `${SITE}index.html?embed=1`).canonica, SITE);
    assert.equal(seoDaTela('livre', `${SITE}?editor`).canonica, `${SITE}?livre`);
    assert.equal(seoDaTela('desconhecida', SITE).titulo, TELAS.inicio.titulo);
});

test('seoDoConteudo só libera indexação de pastas do próprio site', function() {
    const conteudo = { titulo: 'Placar', abertura: 'Use `if` e **variáveis**.' };
    const local = seoDoConteudo(conteudo, `${SITE}?exercicio=exemplos/placar&embed=1`);
    assert.equal(local.canonica, `${SITE}?exercicio=exemplos/placar`);
    assert.equal(local.titulo, 'Placar | CapiJs');
    assert.equal(local.descricao, 'Use if e variáveis.');

    for (const query of ['', '?aluno', '?json=https://x.com/t.json', '?exercicio=https://x.com/t', '?exercicio=exemplos/placar&conferir']) {
        assert.equal(seoDoConteudo(conteudo, SITE + query).canonica, null, query);
    }
});

test('index.html e sitemap.xml acompanham as telas e o catálogo', function() {
    const html = ler('index.html');
    assert.ok(html.includes(`<title>${TELAS.inicio.titulo}</title>`));
    assert.ok(html.includes(`<meta name="description" content="${TELAS.inicio.descricao}">`));

    const urls = [...ler('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url).search);
    const esperadas = [
        ...Object.values(TELAS).map(tela => tela.query),
        ...JSON.parse(ler('catalogo.json')).map(({ pasta }) => `?exercicio=${pasta}`)
    ];
    assert.deepEqual(urls.sort(), esperadas.sort());
});
