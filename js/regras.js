/**
 * Regras do tutor que não dependem da página: conferem o JSON e o código escrito.
 * Por não usarem o DOM, também rodam no Node (ver tutor/conferir.mjs).
 */

export const LINGUAGENS = ['js', 'html', 'css'];
export const TIPOS_BLOCO = ['info', 'quiz', 'aposta', 'animacao', 'ordenar', 'experimento'];
export const BLOCOS_COM_CODIGO = ['info', 'aposta'];
export const BLOCOS_QUE_CONCLUEM = ['quiz', 'ordenar'];
export const ACOES = ['clicar', 'digitar', 'escolher', 'tecla', 'esperar', 'responder'];
export const VERIFICACOES = ['texto', 'valor', 'quantidade', 'existe', 'classe', 'visivel', 'expressao', 'alerta', 'console', 'estilo', 'atributo'];

/** Tira os comentários da linguagem escolhida, sem confundir com textos entre aspas. */
export function semComentarios(codigo, linguagem = 'js') {
    const texto = String(codigo ?? '');
    if (linguagem === 'html') return texto.replace(/<!--[\s\S]*?-->/g, '');
    if (linguagem === 'css') {
        return texto.replace(
            /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\/\*[\s\S]*?\*\//g,
            (trecho, literal) => literal ?? ''
        );
    }
    return texto.replace(
        /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
        function(trecho, literal) {
            return literal ?? '';
        }
    );
}

/** Diz se o código combina com o padrão (expressão regular) do JSON. */
export function codigoCombina(codigo, padrao, linguagem = 'js') {
    return new RegExp(padrao, 's').test(semComentarios(codigo, linguagem));
}

/** Ids dos objetivos de código que já estão cumpridos. */
export function objetivosNoCodigo(etapa, codigo, linguagem = 'js') {
    return (etapa.objetivos ?? [])
        .filter(objetivo => objetivo.padrao && codigoCombina(codigo, objetivo.padrao, linguagem))
        .map(objetivo => objetivo.id);
}

/** Primeira ajuda preparada pelo professor que serve para a situação atual. */
export function ajudaPara(etapa, codigo, erro = '', linguagem = 'js') {
    const ajuda = (etapa.ajudas ?? []).find(function({ seCodigo, seFalta, seErro }) {
        if (seErro && !new RegExp(seErro).test(erro)) return false;
        if (seCodigo && !codigoCombina(codigo, seCodigo, linguagem)) return false;
        if (seFalta && codigoCombina(codigo, seFalta, linguagem)) return false;
        return true;
    });
    return ajuda?.fala ?? '';
}

/** Código com que uma etapa começa quando o aluno ainda não escreveu nada nela. */
export function codigoDePartida(config, indice) {
    for (let i = indice; i >= 0; i--) {
        if (i < indice && config.etapas[i].solucao !== undefined) return config.etapas[i].solucao;
        if (config.etapas[i].inicio !== undefined) return config.etapas[i].inicio;
    }
    return '';
}

/** Números (a partir de 1) das linhas que não existiam no código anterior. */
export function linhasNovas(antes, depois) {
    const antigas = antes.split('\n').map(linha => linha.trim());
    const novas = [];
    depois.split('\n').forEach(function(linha, indice) {
        const posicao = antigas.indexOf(linha.trim());
        if (posicao >= 0) antigas.splice(posicao, 1);
        else if (linha.trim()) novas.push(indice + 1);
    });
    return novas;
}

/**
 * Procura problemas de formato no JSON.
 *
 * @returns {string[]} Uma frase por problema; vazio quando está tudo certo.
 */
export function validarConfig(config) {
    const problemas = [];
    const exigir = (condicao, frase) => {
        if (!condicao) problemas.push(frase);
    };
    const conferirPadrao = (padrao, lugar) => {
        try {
            new RegExp(padrao, 's');
        } catch {
            problemas.push(`${lugar}: a expressão regular "${padrao}" é inválida.`);
        }
    };

    if (!config || typeof config !== 'object') return ['O arquivo não contém um objeto JSON.'];
    exigir(config.versao === 1, 'versao: precisa ser 1.');
    exigir(config.titulo, 'titulo: está faltando.');
    exigir(config.abertura, 'abertura: falta a fala de boas-vindas do tutor.');
    exigir(config.final?.fala, 'final.fala: falta a despedida do tutor.');
    if (config.linguagem !== undefined) exigir(LINGUAGENS.includes(config.linguagem), 'linguagem: use "js", "html" ou "css".');
    if (config.html !== undefined) exigir(typeof config.html === 'string' && config.html.trim().length > 0, 'html: precisa ser um texto não vazio.');
    if (config.css !== undefined) exigir(typeof config.css === 'string', 'css: precisa ser um texto.');
    if (config.js !== undefined) exigir(typeof config.js === 'string', 'js: precisa ser um texto.');
    if (config.base !== undefined) exigir(typeof config.base === 'string', 'base: precisa ser um texto.');
    if (config.pagina !== undefined) exigir(typeof config.pagina === 'string' && config.pagina.trim().length > 0, 'pagina: precisa ser um texto não vazio.');
    if (!Array.isArray(config.etapas) || !config.etapas.length) {
        problemas.push('etapas: precisa ser uma lista com ao menos uma etapa.');
        return problemas;
    }

    const ids = new Set();
    config.etapas.forEach(function(etapa, indice) {
        const lugar = `Etapa ${indice + 1} (${etapa.id ?? 'sem id'})`;
        exigir(etapa.id && !ids.has(etapa.id), `${lugar}: precisa de um id que não se repita.`);
        ids.add(etapa.id);
        ['titulo', 'aprende', 'fala', 'vitoria'].forEach(campo => exigir(etapa[campo], `${lugar}: falta "${campo}".`));

        const blocos = etapa.blocos ?? [];
        const objetivos = etapa.objetivos ?? [];
        const roteiro = etapa.roteiro ?? [];
        const observacao = etapa.observacao;
        exigir(blocos.length || objetivos.length, `${lugar}: não tem blocos nem objetivos, então não há o que fazer.`);
        if (observacao !== undefined) {
            exigir(
                observacao && typeof observacao === 'object' && !Array.isArray(observacao)
                    && typeof observacao.codigo === 'string' && observacao.codigo.trim(),
                `${lugar}: "observacao" precisa de "codigo" não vazio.`
            );
            exigir(!objetivos.length && etapa.solucao === undefined && etapa.inicio === undefined, `${lugar}: "observacao" é uma lição sem objetivos, inicio ou solucao.`);
            exigir((config.linguagem ?? 'js') === 'js', `${lugar}: "observacao" só funciona com JavaScript.`);
        }

        blocos.forEach(function(bloco, i) {
            const onde = `${lugar}, bloco ${i + 1}`;
            validarBloco(bloco, onde, exigir);
            if (objetivos.length && TIPOS_BLOCO.includes(bloco.tipo)) {
                exigir(
                    BLOCOS_COM_CODIGO.includes(bloco.tipo),
                    `${onde}: "${bloco.tipo}" deve ficar em uma etapa própria (sem objetivos), separada da etapa de código.`
                );
            }
        });

        if (objetivos.length) {
            exigir(etapa.solucao, `${lugar}: tem objetivos, então precisa de "solucao".`);
            exigir(etapa.dicas?.length, `${lugar}: tem objetivos, então precisa de ao menos uma dica.`);
        } else if (blocos.length) {
            exigir(
                blocos.some(bloco => BLOCOS_QUE_CONCLUEM.includes(bloco.tipo)),
                `${lugar}: etapa sem objetivos precisa de ao menos um bloco "quiz" ou "ordenar" para poder ser concluída.`
            );
        }
        const idsObjetivos = objetivos.map(objetivo => objetivo.id);
        exigir(new Set(idsObjetivos).size === idsObjetivos.length, `${lugar}: há objetivos com o mesmo id.`);
        objetivos.forEach(function(objetivo) {
            const onde = `${lugar}, objetivo ${objetivo.id ?? 'sem id'}`;
            const verificado = roteiro.some(passo => passo.objetivo === objetivo.id);
            exigir(objetivo.id && objetivo.texto, `${onde}: precisa de "id" e "texto".`);
            exigir(Boolean(objetivo.padrao) !== verificado, `${onde}: use "padrao" (no código) ou uma verificação do roteiro (na página), um dos dois.`);
            if (verificado) exigir(objetivo.erro, `${onde}: falta "erro", a fala para quando ele não é cumprido.`);
            if (objetivo.padrao) conferirPadrao(objetivo.padrao, onde);
        });
        exigir(!etapa.paradas || ((objetivos.length || observacao) && etapa.paradas.every?.(trecho => trecho && typeof trecho === 'string')), `${lugar}: "paradas" é uma lista de trechos de código, numa etapa com objetivos ou observação.`);
        exigir(
            !etapa.entradas || (Array.isArray(etapa.entradas) && etapa.entradas.every(valor => valor === null || ['string', 'number', 'boolean'].includes(typeof valor))),
            `${lugar}: "entradas" precisa ser uma lista de textos, números, booleanos ou null.`
        );
        (etapa.ajudas ?? []).forEach(function(ajuda, i) {
            const onde = `${lugar}, ajuda ${i + 1}`;
            const condicoes = [ajuda.seCodigo, ajuda.seFalta, ajuda.seErro].filter(Boolean);
            exigir(ajuda.fala && condicoes.length, `${onde}: precisa de "fala" e de "seCodigo", "seFalta" ou "seErro".`);
            condicoes.forEach(padrao => conferirPadrao(padrao, onde));
        });
        roteiro.forEach(function(passo, i) {
            const onde = `${lugar}, passo ${i + 1} do roteiro`;
            exigir(Boolean(passo.acao) !== Boolean(passo.verifica), `${onde}: precisa de "acao" ou "verifica", um dos dois.`);
            if (passo.acao) {
                exigir(ACOES.includes(passo.acao), `${onde}: ação "${passo.acao}" não existe.`);
                exigir(passo.alvo || ['esperar', 'responder'].includes(passo.acao), `${onde}: falta "alvo".`);
                if (passo.acao === 'responder') {
                    exigir('valor' in passo || Array.isArray(passo.valores), `${onde}: "responder" precisa de "valor" ou "valores".`);
                }
            }
            if (passo.verifica) {
                exigir(VERIFICACOES.includes(passo.verifica), `${onde}: verificação "${passo.verifica}" não existe.`);
                exigir(idsObjetivos.includes(passo.objetivo), `${onde}: aponta para um objetivo que não existe.`);
                exigir(['alerta', 'console'].includes(passo.verifica) || (passo.verifica === 'expressao' ? passo.expressao : passo.alvo), `${onde}: falta "alvo" ou "expressao".`);
                if (passo.verifica === 'estilo') exigir(typeof passo.propriedade === 'string' && passo.propriedade.trim().length > 0, `${onde}: "estilo" precisa de "propriedade" (ex.: "display").`);
                if (passo.verifica === 'atributo') exigir(typeof passo.atributo === 'string' && passo.atributo.trim().length > 0, `${onde}: "atributo" precisa de "atributo" (ex.: "href").`);
                exigir(['existe', 'visivel'].includes(passo.verifica) || 'igual' in passo || 'contem' in passo, `${onde}: falta "igual" ou "contem".`);
            }
        });
    });
    return problemas;
}

/** Diz se um objeto JSON representa uma lista (caderno) de exercícios. */
export function ehLista(config) {
    return Boolean(config && typeof config === 'object' && config.tipo === 'lista');
}

/**
 * Procura problemas de formato em uma lista de exercícios (`tipo: "lista"`).
 *
 * @returns {string[]} Uma frase por problema; vazio quando está tudo certo.
 */
export function validarLista(lista) {
    const problemas = [];
    const exigir = (condicao, frase) => {
        if (!condicao) problemas.push(frase);
    };

    if (!lista || typeof lista !== 'object') return ['O arquivo não contém um objeto JSON.'];
    exigir(lista.versao === 1, 'versao: precisa ser 1.');
    exigir(lista.tipo === 'lista', 'tipo: precisa ser "lista".');
    exigir(typeof lista.titulo === 'string' && lista.titulo.trim().length > 0, 'titulo: está faltando.');
    if (lista.descricao !== undefined) exigir(typeof lista.descricao === 'string', 'descricao: precisa ser um texto.');
    if (!Array.isArray(lista.exercicios) || !lista.exercicios.length) {
        problemas.push('exercicios: precisa ser uma lista com ao menos um exercício.');
        return problemas;
    }

    lista.exercicios.forEach(function(exercicio, indice) {
        const rotulo = `Exercício ${indice + 1} (${exercicio?.titulo ?? 'sem título'})`;
        if (ehLista(exercicio)) {
            problemas.push(`${rotulo}: não pode haver uma lista dentro de outra lista.`);
            return;
        }
        validarConfig(exercicio).forEach(problema => problemas.push(`${rotulo}: ${problema}`));
    });
    return problemas;
}

/** Valida tanto um `tutor.json` único quanto uma lista de exercícios (`tipo: "lista"`). */
export function validarEntrada(dados) {
    return ehLista(dados) ? validarLista(dados) : validarConfig(dados);
}

function validarBloco(bloco, lugar, exigir) {
    exigir(TIPOS_BLOCO.includes(bloco.tipo), `${lugar}: tipo "${bloco.tipo}" não existe.`);
    if (bloco.tipo === 'info') exigir(bloco.titulo && bloco.texto, `${lugar}: precisa de "titulo" e "texto".`);
    if (bloco.tipo === 'quiz' || bloco.tipo === 'aposta') {
        const opcoes = bloco.opcoes ?? [];
        exigir(bloco.pergunta && opcoes.length >= 2, `${lugar}: precisa de "pergunta" e de duas ou mais "opcoes".`);
        exigir(Number.isInteger(bloco.correta) && opcoes[bloco.correta], `${lugar}: "correta" é a posição da opção certa, contando do 0.`);
        if (bloco.tipo === 'quiz') exigir(opcoes.every(opcao => opcao.texto && opcao.retorno), `${lugar}: cada opção precisa de "texto" e "retorno".`);
        else {
            exigir(opcoes.every(opcao => typeof opcao === 'string' && opcao.trim().length > 0), `${lugar}: cada opção de "aposta" precisa ser um texto simples (string).`);
            exigir(bloco.porque, `${lugar}: falta "porque".`);
        }
    }
    if (bloco.tipo === 'animacao') {
        const total = String(bloco.codigo ?? '').split('\n').length;
        exigir(bloco.codigo && bloco.quadros?.length >= 2, `${lugar}: precisa de "codigo" e de dois ou mais "quadros".`);
        (bloco.quadros ?? []).forEach((quadro, i) => {
            exigir(quadro.nota && quadro.linha >= 1 && quadro.linha <= total, `${lugar}, quadro ${i + 1}: precisa de "nota" e de uma "linha" que exista.`);
            exigir(
                quadro.memoria === undefined || (typeof quadro.memoria === 'object' && quadro.memoria !== null && !Array.isArray(quadro.memoria)),
                `${lugar}, quadro ${i + 1}: "memoria" precisa ser um objeto {"variavel": valor}, nunca texto ou lista.`
            );
            exigir(
                quadro.tela === undefined || ['string', 'number', 'boolean'].includes(typeof quadro.tela),
                `${lugar}, quadro ${i + 1}: "tela" precisa ser texto, número ou booleano.`
            );
        });
    }
    if (bloco.tipo === 'ordenar') exigir(bloco.pedido && bloco.linhas?.length >= 3 && bloco.retorno, `${lugar}: precisa de "pedido", "retorno" e de três ou mais "linhas".`);
    if (bloco.tipo === 'experimento') exigir(bloco.convite && (bloco.html || bloco.pagina), `${lugar}: precisa de "convite" e de "html" ou "pagina": true.`);
}
