import test from 'node:test';
import assert from 'node:assert/strict';
import { Editor } from '../js/editor.js';

class Elemento {
    constructor(tag) {
        this.tagName = tag;
        this.children = [];
        this.atributos = {};
        this.eventos = {};
        this.classList = { add() {}, remove() {} };
        this.value = '';
        this.selectionStart = 0;
        this.selectionEnd = 0;
    }

    append(...filhos) {
        this.children.push(...filhos);
    }

    replaceChildren(...filhos) {
        this.children = filhos;
    }

    setAttribute(nome, valor) {
        this.atributos[nome] = valor;
    }

    addEventListener(tipo, funcao) {
        this.eventos[tipo] = funcao;
    }

    dispatchEvent(evento) {
        this.eventos[evento.type]?.(evento);
    }

    focus() {}

    setRangeText(texto, inicio, fim) {
        this.value = this.value.slice(0, inicio) + texto + this.value.slice(fim);
        this.selectionStart = this.selectionEnd = inicio + texto.length;
    }
}

test('editor alternativo protege o exemplo e volta a permitir edição na prática', function(t) {
    const documentoAnterior = globalThis.document;
    t.after(() => {
        if (documentoAnterior === undefined) delete globalThis.document;
        else globalThis.document = documentoAnterior;
    });
    globalThis.document = {
        createElement: tag => new Elemento(tag),
        execCommand: () => false
    };
    const lugar = new Elemento('div');
    let alteracoes = 0;
    const editor = new Editor(lugar, { aoMudar: () => alteracoes++, aoExecutar() {}, aoCursor() {} });
    const campo = lugar.children[0].children.find(filho => filho.tagName === 'textarea');
    editor.codigo = 'let pontos = 3;';

    editor.definirSomenteLeitura(true);
    assert.equal(campo.readOnly, true);
    assert.match(campo.atributos['aria-label'], /somente leitura/);
    editor.inserir('não deve entrar');
    assert.equal(editor.codigo, 'let pontos = 3;');
    assert.equal(alteracoes, 0);

    editor.definirSomenteLeitura(false);
    assert.equal(campo.readOnly, false);
    campo.selectionStart = campo.selectionEnd = editor.codigo.length;
    editor.inserir('\npontos++;');
    assert.equal(editor.codigo, 'let pontos = 3;\npontos++;');
    assert.equal(alteracoes, 1);
});
