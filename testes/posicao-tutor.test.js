import test from 'node:test';
import assert from 'node:assert/strict';
import { posicionarTutor } from '../js/posicao-tutor.js';

test('no editor livre estreito, a Capi acompanha o editor e volta ao painel nos demais casos', function() {
    const tutor = { parentElement: null };
    const atributos = new Map();
    const fala = {
        setAttribute: (nome, valor) => atributos.set(nome, valor),
        removeAttribute: nome => atributos.delete(nome)
    };
    const rolagem = { prepend: elemento => { elemento.parentElement = rolagem; } };
    const areaCodigo = { prepend: elemento => { elemento.parentElement = areaCodigo; } };
    const contexto = { tutor, fala, rolagem, areaCodigo, modoLivre: true, telaEstreita: true };

    posicionarTutor(contexto);
    assert.equal(tutor.parentElement, areaCodigo);
    assert.equal(atributos.get('tabindex'), '0');

    posicionarTutor({ ...contexto, telaEstreita: false });
    assert.equal(tutor.parentElement, rolagem);
    assert.equal(atributos.has('tabindex'), false);

    posicionarTutor(contexto);
    posicionarTutor({ ...contexto, modoLivre: false });
    assert.equal(tutor.parentElement, rolagem);
    assert.equal(atributos.has('tabindex'), false);
});
