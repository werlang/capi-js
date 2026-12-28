/**
 * Carregador assíncrono do CodeMirror 6 via ES modules (esm.sh).
 * Os imports ficam dentro da função para manter o editor leve como fallback offline
 * e evitar carregar dependências de rede em testes no Node.
 */

const MODULOS_CM = {
    state: 'https://esm.sh/@codemirror/state@6',
    view: 'https://esm.sh/@codemirror/view@6?deps=@codemirror/state@6',
    commands: 'https://esm.sh/@codemirror/commands@6?deps=@codemirror/state@6,@codemirror/view@6',
    language: 'https://esm.sh/@codemirror/language@6?deps=@codemirror/state@6,@codemirror/view@6',
    autocomplete: 'https://esm.sh/@codemirror/autocomplete@6?deps=@codemirror/state@6,@codemirror/view@6,@codemirror/language@6',
    js: 'https://esm.sh/@codemirror/lang-javascript@6?deps=@codemirror/state@6,@codemirror/view@6,@codemirror/language@6,@codemirror/autocomplete@6',
    html: 'https://esm.sh/@codemirror/lang-html@6?deps=@codemirror/state@6,@codemirror/view@6,@codemirror/language@6,@codemirror/autocomplete@6',
    css: 'https://esm.sh/@codemirror/lang-css@6?deps=@codemirror/state@6,@codemirror/view@6,@codemirror/language@6,@codemirror/autocomplete@6',
    highlight: 'https://esm.sh/@lezer/highlight@1'
};

let carregamento = null;

function carregarCodeMirror() {
    if (!carregamento) {
        carregamento = Promise.all([
            import(MODULOS_CM.state),
            import(MODULOS_CM.view),
            import(MODULOS_CM.commands),
            import(MODULOS_CM.language),
            import(MODULOS_CM.autocomplete),
            import(MODULOS_CM.js),
            import(MODULOS_CM.html),
            import(MODULOS_CM.css),
            import(MODULOS_CM.highlight)
        ]);
    }
    return carregamento;
}

/**
 * Cria uma instância do CodeMirror 6 configurada com o tema do CapiJs,
 * suporte a JS/HTML/CSS, autocomplete, pontos de parada e linha acesa no passo a passo.
 */
export async function criarEditorCodeMirror(lugar, {
    codigo = '',
    linguagem = 'js',
    pontos = new Set(),
    parada = null,
    acesas = [],
    aoMudar,
    aoExecutar,
    aoAlternarPonto,
    aoCursor
}) {
    const [
        { Compartment, EditorState, RangeSet, RangeSetBuilder, StateEffect, StateField },
        { Decoration, EditorView, GutterMarker, drawSelection, highlightActiveLine, keymap, lineNumberMarkers, lineNumbers },
        { defaultKeymap, history, historyKeymap, indentWithTab },
        { HighlightStyle, bracketMatching, indentOnInput, syntaxHighlighting },
        { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap },
        { javascript },
        { html },
        { css },
        { tags }
    ] = await carregarCodeMirror();

    let linguagemAtual = linguagem;
    let silenciar = false;

    const extensaoLinguagem = ling => {
        if (ling === 'html') return html();
        if (ling === 'css') return css();
        return javascript();
    };

    const compartimentoLinguagem = new Compartment();
    const compartimentoLeitura = new Compartment();
    const leitura = somenteLeitura => [
        EditorState.readOnly.of(somenteLeitura),
        EditorView.editable.of(!somenteLeitura),
        ...(somenteLeitura ? [EditorView.contentAttributes.of({
            tabindex: '0',
            'aria-readonly': 'true',
            'aria-label': 'Código de exemplo, somente leitura. F9 marca um ponto de parada na linha.'
        })] : [])
    ];
    const definirMarcas = StateEffect.define();

    const marcadorPonto = new (class extends GutterMarker {
        elementClass = 'cm-com-ponto';
    })();

    const campoDecoracoes = StateField.define({
        create() {
            return Decoration.none;
        },
        update(valor, transacao) {
            for (const efeito of transacao.effects) {
                if (efeito.is(definirMarcas)) {
                    const { parada: linhaParada, acesas: linhasAcesas } = efeito.value;
                    const construtor = new RangeSetBuilder();
                    const total = transacao.state.doc.lines;
                    const marcacoes = new Map();
                    (linhasAcesas ?? []).forEach(num => {
                        if (num >= 1 && num <= total) marcacoes.set(num, 'cm-acesa');
                    });
                    if (linhaParada >= 1 && linhaParada <= total) {
                        marcacoes.set(linhaParada, marcacoes.has(linhaParada) ? 'cm-acesa cm-parada' : 'cm-parada');
                    }
                    [...marcacoes.entries()]
                        .sort(([a], [b]) => a - b)
                        .forEach(([num, classe]) => {
                            const linha = transacao.state.doc.line(num);
                            construtor.add(linha.from, linha.from, Decoration.line({ class: classe }));
                        });
                    return construtor.finish();
                }
            }
            return valor.map(transacao.changes);
        },
        provide: campo => EditorView.decorations.from(campo)
    });

    const campoPontos = StateField.define({
        create() {
            return RangeSet.empty;
        },
        update(valor, transacao) {
            for (const efeito of transacao.effects) {
                if (efeito.is(definirMarcas)) {
                    const total = transacao.state.doc.lines;
                    const numeros = linguagemAtual === 'js'
                        ? [...(efeito.value.pontos ?? [])].filter(num => num >= 1 && num <= total).sort((a, b) => a - b)
                        : [];
                    const entradas = numeros.map(num => marcadorPonto.range(transacao.state.doc.line(num).from));
                    return RangeSet.of(entradas);
                }
            }
            return valor.map(transacao.changes);
        },
        provide: campo => lineNumberMarkers.from(campo)
    });

    const temaTutor = EditorView.theme({
        '&': {
            height: '100%',
            backgroundColor: '#12241f',
            color: '#e4efeb',
            font: '15px/1.6 ui-monospace, "Cascadia Code", Menlo, Consolas, monospace'
        },
        '.cm-scroller': {
            overflow: 'auto',
            fontFamily: 'inherit'
        },
        '.cm-content': {
            padding: '8px 0 24px',
            caretColor: '#ffffff'
        },
        '.cm-line': {
            padding: '0 20px 0 10px'
        },
        '.cm-gutters': {
            backgroundColor: '#12241f',
            color: '#8fa8a0',
            border: '0',
            minWidth: '50px'
        },
        '.cm-lineNumbers .cm-gutterElement': {
            padding: '0 10px 0 8px',
            minWidth: '46px',
            cursor: 'pointer'
        },
        '.cm-lineNumbers .cm-gutterElement.cm-com-ponto': {
            background: 'linear-gradient(90deg, transparent 6px, #e4572e 0)',
            borderRadius: '0 9px 9px 0',
            color: '#ffffff',
            fontWeight: '700'
        },
        '.cm-activeLine': {
            backgroundColor: 'rgba(255, 255, 255, 0.04)'
        },
        '.cm-activeLineGutter': {
            backgroundColor: 'rgba(255, 255, 255, 0.06)'
        },
        '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
            backgroundColor: 'rgba(127, 214, 255, 0.25)'
        },
        '.cm-line.cm-acesa': {
            backgroundColor: 'rgba(255, 176, 32, 0.28)',
            boxShadow: 'inset 4px 0 #ffb020'
        },
        '.cm-line.cm-parada': {
            backgroundColor: 'rgba(127, 214, 255, 0.25)',
            boxShadow: 'inset 0 0 0 1px #7fd6ff'
        },
        '.cm-tooltip': {
            backgroundColor: '#18302b',
            border: '1px solid #2d4a42',
            color: '#e4efeb'
        },
        '.cm-tooltip-autocomplete ul li[aria-selected]': {
            backgroundColor: '#14784a',
            color: '#ffffff'
        }
    }, { dark: true });

    const coresTutor = HighlightStyle.define([
        { tag: tags.comment, color: '#8fa8a0' },
        { tag: [tags.string, tags.special(tags.string)], color: '#ffd07a' },
        { tag: [tags.keyword, tags.tagName, tags.propertyName, tags.definitionKeyword], color: '#7fd6ff' },
        { tag: [tags.number, tags.bool, tags.color, tags.unit], color: '#ffab91' },
        { tag: [tags.function(tags.variableName), tags.attributeName, tags.className], color: '#a5e8a0' }
    ]);

    const view = new EditorView({
        doc: codigo,
        parent: lugar,
        extensions: [
            lineNumbers({
                domEventHandlers: {
                    mousedown(edView, line) {
                        if (linguagemAtual !== 'js') return false;
                        const numero = edView.state.doc.lineAt(line.from).number;
                        aoAlternarPonto?.(numero);
                        return true;
                    }
                }
            }),
            history(),
            drawSelection(),
            indentOnInput(),
            bracketMatching(),
            closeBrackets(),
            autocompletion(),
            highlightActiveLine(),
            EditorView.lineWrapping,
            syntaxHighlighting(coresTutor),
            temaTutor,
            compartimentoLinguagem.of(extensaoLinguagem(linguagem)),
            compartimentoLeitura.of(leitura(false)),
            campoDecoracoes,
            campoPontos,
            keymap.of([
                {
                    key: 'Mod-Enter',
                    run: () => {
                        aoExecutar?.();
                        return true;
                    }
                },
                {
                    key: 'F9',
                    run: edView => {
                        if (linguagemAtual !== 'js') return false;
                        const numero = edView.state.doc.lineAt(edView.state.selection.main.head).number;
                        aoAlternarPonto?.(numero);
                        return true;
                    }
                },
                indentWithTab,
                ...closeBracketsKeymap,
                ...defaultKeymap,
                ...historyKeymap,
                ...completionKeymap
            ]),
            EditorView.updateListener.of(update => {
                if (!silenciar && update.docChanged) {
                    aoMudar?.(update.state.doc.toString());
                }
                if (!silenciar && aoCursor && (update.selectionSet || update.docChanged)) {
                    const { from, to } = update.state.selection.main;
                    const selecao = from !== to ? update.state.sliceDoc(from, to) : '';
                    const linha = update.state.doc.lineAt(from).text;
                    aoCursor({ selecao, linha });
                }
            }),
            EditorView.contentAttributes.of({
                spellcheck: 'false',
                autocapitalize: 'off',
                'aria-label': 'Editor de código. Use Tab para recuar, Esc e Tab para sair, Ctrl+Enter para executar e F9 para ponto de parada em JS.'
            })
        ]
    });

    const atualizarMarcas = ({ pontos: novosPontos, parada: novaParada, acesas: novasAcesas }) => {
        const effects = [definirMarcas.of({ pontos: novosPontos, parada: novaParada, acesas: novasAcesas })];
        if (novaParada >= 1 && novaParada <= view.state.doc.lines) {
            effects.push(EditorView.scrollIntoView(view.state.doc.line(novaParada).from, { y: 'nearest' }));
        }
        view.dispatch({ effects });
    };

    atualizarMarcas({ pontos, parada, acesas });

    return {
        lerCodigo: () => view.state.doc.toString(),
        definirCodigo(valor) {
            const atual = view.state.doc.toString();
            if (valor === atual) return;
            silenciar = true;
            try {
                view.dispatch({ changes: { from: 0, to: atual.length, insert: valor } });
            } finally {
                silenciar = false;
            }
        },
        definirLinguagem(novaLinguagem) {
            linguagemAtual = novaLinguagem;
            view.dispatch({ effects: compartimentoLinguagem.reconfigure(extensaoLinguagem(novaLinguagem)) });
        },
        definirSomenteLeitura(somenteLeitura) {
            view.dispatch({ effects: compartimentoLeitura.reconfigure(leitura(somenteLeitura)) });
        },
        inserir(texto) {
            const { from, to } = view.state.selection.main;
            view.dispatch({
                changes: { from, to, insert: texto },
                selection: { anchor: from + texto.length }
            });
            view.focus();
        },
        atualizarMarcas,
        destruir: () => view.destroy()
    };
}
