import test from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rastrear } from '../js/rastreador.js';

/** Roda o código preparado e devolve [linha, variáveis] de cada passo. */
function gravar(codigo) {
    const passos = [];
    const __passo = function(linha, ler) {
        const variaveis = {};
        ler().forEach(function([nome, valor]) {
            try {
                const lido = valor();
                if (typeof lido !== 'function') variaveis[nome] = structuredClone(lido);
            } catch { /* ainda não existe */ }
        });
        passos.push([linha, variaveis]);
    };
    new Function('__passo', rastrear(codigo).codigo)(__passo);
    return passos;
}

test('mostra as variáveis antes de cada linha', function() {
    assert.deepEqual(gravar('let a = 1;\na = a + 1;\nlet b = a;\n;b++'), [[1, {}], [2, { a: 1 }], [3, { a: 2 }], [4, { a: 2, b: 2 }]]);
});

test('passa pelo cabeçalho do laço a cada volta, com ou sem chaves', function() {
    const linhas = codigo => gravar(codigo).map(([linha]) => linha);
    assert.deepEqual(linhas('let s = 0;\nfor (let i = 0; i < 2; i++) {\n    s += i;\n}\ns = 9;'), [1, 2, 2, 3, 2, 3, 5]);
    assert.deepEqual(linhas('let s = 0\nwhile (s < 2)\n    s++\ns = 9'), [1, 2, 2, 3, 2, 3, 4]);
});

test('segue if, else if e else sem chaves', function() {
    const passos = gravar("let r;\nconst n = 5;\nif (n > 8) r = 'a'\nelse if (n > 4) r = 'b'\nelse r = 'c'\nr");
    assert.deepEqual(passos.map(([linha]) => linha), [1, 2, 3, 4, 4, 6]);
    assert.equal(passos.at(-1)[1].r, 'b');
});

test('entra em funções e enxerga parâmetros', function() {
    const passos = gravar('function somar({ x, y: z = 2 }, ...resto) {\n    return x + z;\n}\nconst lista = [1].map(n => {\n    const d = n * 2;\n    return d;\n});\nsomar({ x: 1 });');
    assert.deepEqual(passos.find(([linha]) => linha === 2)[1], { lista: [2], x: 1, z: 2, resto: [] });
    assert.deepEqual(passos.find(([linha]) => linha === 6)[1], { n: 1, d: 2 });
});

test('aguenta expressão regular, crases, switch, try, classe e linhas quebradas', function() {
    const codigo = 'const t = `a${[1].map(function(x) { return `{${x}`; })}`\nconst r = /[/"]}/.test(\'"}\') || 4 / 2 / 1\nswitch (t) {\n    case "z": r()\n    default:\n        try { throw 1 } catch (e) { var pego = e }\n}\nclass C { m() { return 1 } }\nconst o = {\n    f() { return 2 }\n}\nconst v = [3, 1]\n    .sort()\n    .length\nfora: for (const a of [1, 2]) { continue fora }\ndo { var k = 1 } while (k < 1)\nk';
    const { t, r, pego, v, k } = gravar(codigo.replace('f() { return 2 }', 'dois: 2')).at(-1)[1];
    assert.deepEqual({ t, r, pego, v, k }, { t: 'a{1', r: true, pego: 1, v: 2, k: 1 });
    assert.ok(rastrear(codigo).linhas.includes(10));
});

test('código incompleto não é preparado', function() {
    assert.equal(rastrear('if (a) {'), null);
});

test('prepara os scripts e soluções dos exemplos sem quebrar a sintaxe', function() {
    const raiz = fileURLToPath(new URL('../', import.meta.url));
    const compila = codigo => {
        try {
            new Function('__passo', codigo);
            return true;
        } catch {
            return false;
        }
    };
    const arquivos = globSync('exemplos/**/*.js', { cwd: raiz });
    const tutoriais = globSync('exemplos/**/tutor.json', { cwd: raiz });
    let conferidos = 0;

    for (const arquivo of arquivos) {
        const original = readFileSync(raiz + arquivo, 'utf8');
        if (!compila(original)) continue;
        const preparado = rastrear(original);
        assert.ok(preparado && compila(preparado.codigo), arquivo);
        assert.equal(preparado.codigo.split('\n').length, original.split('\n').length, arquivo);
        conferidos++;
    }

    for (const tutorial of tutoriais) {
        const config = JSON.parse(readFileSync(raiz + tutorial, 'utf8'));
        for (const etapa of config.etapas) {
            const codigo = etapa.solucao ?? etapa.observacao?.codigo;
            if (!codigo) continue;
            const preparado = rastrear(codigo);
            assert.ok(preparado && compila(preparado.codigo), `${tutorial}#${etapa.id}`);
            assert.equal(preparado.codigo.split('\n').length, codigo.split('\n').length, `${tutorial}#${etapa.id}`);
            for (const trecho of etapa.observacao ? (etapa.paradas ?? []) : []) {
                assert.ok(codigo.split('\n').some((linha, i) => linha.includes(trecho) && preparado.linhas.includes(i + 1)), `${tutorial}#${etapa.id}: ${trecho}`);
            }
            conferidos++;
        }
    }

    assert.ok(conferidos >= 1, `nenhum script conferido`);
});
