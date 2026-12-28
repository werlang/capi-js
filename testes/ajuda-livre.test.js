import test from 'node:test';
import assert from 'node:assert/strict';
import { criarAjudaLivre, INSTRUCAO_AJUDA_LIVRE } from '../js/ajuda-livre.js';

function prepararAjuda() {
    let proximo = 0;
    const pendentes = new Map();
    const falas = [];
    let ajuda;
    const falar = texto => {
        ajuda.interromper();
        falas.push(texto);
    };
    ajuda = criarAjudaLivre({
        falar,
        agendar(acao, espera) {
            assert.equal(espera, 200);
            const id = ++proximo;
            pendentes.set(id, acao);
            return id;
        },
        cancelar(id) {
            pendentes.delete(id);
        }
    });
    const aguardar = () => {
        const acoes = [...pendentes.values()];
        pendentes.clear();
        acoes.forEach(acao => acao());
    };
    return { ajuda, falar, falas, aguardar };
}

test('a Capi fala a dica da seleção ou da linha, sem repetir a mesma fala', function() {
    const { ajuda, falas, aguardar } = prepararAjuda();
    ajuda.atualizar({ linha: 'const x = 1;' }, 'js');
    ajuda.atualizar({ selecao: 'console.log', linha: 'const x = 1;' }, 'js');
    aguardar();
    assert.equal(falas.length, 1);
    assert.match(falas[0], /^Console: .*console\.log/);

    ajuda.atualizar({ selecao: 'console.log', linha: 'const x = 1;' }, 'js');
    aguardar();
    assert.equal(falas.length, 1);

    ajuda.atualizar({ linha: 'display: flex;' }, 'css');
    aguardar();
    assert.match(falas[1], /^Flexbox:/);
});

test('linha sem dica e limpeza removem apenas uma fala contextual anterior', function() {
    const { ajuda, falar, falas, aguardar } = prepararAjuda();
    ajuda.atualizar({ linha: 'let x = 1;' }, 'js');
    aguardar();
    ajuda.atualizar({ linha: '' }, 'js');
    aguardar();
    assert.equal(falas.at(-1), INSTRUCAO_AJUDA_LIVRE);

    ajuda.atualizar({ linha: '<a href="/">Oi</a>' }, 'html');
    aguardar();
    ajuda.atualizar({ linha: 'console.log(1)' }, 'js');
    ajuda.limpar();
    aguardar();
    assert.equal(falas.at(-1), INSTRUCAO_AJUDA_LIVRE);

    falar('Ops, aconteceu um erro.');
    ajuda.atualizar({ linha: '   ' }, 'js');
    aguardar();
    ajuda.limpar();
    assert.equal(falas.at(-1), 'Ops, aconteceu um erro.');
});

test('outras falas e interrupções cancelam dicas pendentes', function() {
    const { ajuda, falar, falas, aguardar } = prepararAjuda();
    ajuda.atualizar({ linha: 'let x = 1;' }, 'js');
    falar('Rodou sem erros!');
    aguardar();
    assert.deepEqual(falas, ['Rodou sem erros!']);

    ajuda.atualizar({ linha: 'let x = 1;' }, 'js');
    ajuda.interromper();
    aguardar();
    assert.deepEqual(falas, ['Rodou sem erros!']);

    ajuda.atualizar({ linha: 'let x = 1;' }, 'js');
    aguardar();
    falar('Exemplo carregado!');
    ajuda.atualizar({ linha: 'let x = 1;' }, 'js');
    aguardar();
    assert.match(falas.at(-1), /^Variável com `let`:/);
});
