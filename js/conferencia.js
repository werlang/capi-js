import { codigoDePartida, objetivosNoCodigo } from './regras.js';
import { montarPaginaDoConfig, montarPedidoPalco } from './carregador.js';
import { criar } from './texto.js';
import { Palco } from './palco.js';
import { rastrear } from './rastreador.js';

/** Roda um código no roteiro da etapa e devolve o que ficou sem cumprir. */
async function testar(palco, pagina, etapa, codigo, linguagem = 'js') {
    const falhas = [];
    const passaram = new Set(objetivosNoCodigo(etapa, codigo, linguagem));
    const reprovados = new Set();
    const { fim, erro } = await palco.rodar({ ...montarPedidoPalco(pagina, codigo, linguagem), entradas: etapa.entradas ?? [], roteiro: etapa.roteiro ?? [], ritmo: 0 }, {
        aoConferir({ objetivo, passou, recebido }) {
            if (passou) passaram.add(objetivo);
            else {
                reprovados.add(objetivo);
                falhas.push(`objetivo "${objetivo}" recebeu: ${recebido}`);
            }
        }
    });
    if (fim !== 'fim') falhas.push(erro ? `erro na linha ${erro.linha}: ${erro.mensagem}` : 'a página travou');
    const pendentes = etapa.objetivos.filter(objetivo => !passaram.has(objetivo.id) || reprovados.has(objetivo.id));
    pendentes.filter(objetivo => objetivo.padrao).forEach(objetivo => falhas.push(`objetivo "${objetivo.id}": o padrão não combina com o código`));
    return { falhas, pendentes };
}

async function testarObservacao(palco, pagina, etapa) {
    const codigo = etapa.observacao.codigo;
    const preparado = rastrear(codigo);
    if (!preparado) return ['Não consegui preparar o código de observação para o passo a passo.'];
    const linhas = codigo.split('\n');
    const paradasInvalidas = (etapa.paradas ?? []).filter(trecho => !linhas.some(
        (linha, indice) => linha.includes(trecho) && preparado.linhas.includes(indice + 1)
    ));
    if (paradasInvalidas.length) return [`As paradas não coincidem com linhas executáveis: ${paradasInvalidas.join(', ')}.`];
    const { fim, erro } = await palco.rodar({
        ...montarPedidoPalco(pagina, codigo, 'js'),
        roteiro: [],
        ritmo: 0,
        gravar: true
    });
    if (fim === 'fim') return [];
    return [erro ? `Na observação, erro na linha ${erro.linha}: ${erro.mensagem}.` : 'A observação não terminou.'];
}

/**
 * Modo do professor (?conferir): testa soluções, código de partida e inicialização de exemplos.
 * Interações livres dos exemplos de observação precisam ser verificadas manualmente.
 */
export async function conferirTutorial({ config, pagina, falar, conteudo }) {
    document.querySelector('#titulo').textContent = 'Conferência do professor';
    falar('Estou rodando as soluções e os exemplos de observação. Um instante.');
    const lista = criar('ul', 'problemas');
    const lugar = criar('div', 'moldura');
    lugar.style.height = '260px';
    conteudo.append(lista, lugar);
    const palco = new Palco(lugar);
    let ruins = 0;

    const linguagem = config.linguagem ?? 'js';
    for (const [indice, etapa] of config.etapas.entries()) {
        const problemas = [];
        if (etapa.observacao) problemas.push(...await testarObservacao(palco, pagina, etapa));
        if (etapa.objetivos?.length) {
            const solucao = await testar(palco, pagina, etapa, etapa.solucao, linguagem);
            problemas.push(...solucao.falhas.map(falha => `Com a solução, ${falha}.`));
            const partida = await testar(palco, pagina, etapa, codigoDePartida(config, indice), linguagem);
            if (!partida.pendentes.some(objetivo => !objetivo.extra)) problemas.push('O código de partida já cumpre tudo: não sobra nada para o aluno fazer.');
        }
        ruins += problemas.length;
        const item = criar('li', problemas.length ? 'ruim' : 'bom', `${indice + 1}. ${etapa.titulo}: ${problemas.join(' ') || 'tudo certo'}`);
        lista.append(item);
    }
    document.querySelector('#contagem').textContent = ruins ? `${ruins} problema(s)` : 'Aprovado';
    falar(ruins ? 'Achei pontos para corrigir no tutor.json.' : 'Todas as etapas funcionam. Pode levar para a aula.', ruins ? 'pensando' : 'feliz');
}

/**
 * Modo do professor (?conferir) para listas (`tipo: "lista"`):
 * testa a solução e o código de partida de cada etapa de cada exercício.
 */
export async function conferirLista({ lista, base = '', exigirHtmlInline = false, buscarTexto, falar, conteudo }) {
    document.querySelector('#titulo').textContent = 'Conferência da lista';
    document.querySelector('#contagem').textContent = lista.titulo;
    falar('Estou rodando a solução de cada exercício da lista. Um instante.');
    const ul = criar('ul', 'problemas');
    const lugar = criar('div', 'moldura');
    lugar.style.height = '260px';
    conteudo.append(ul, lugar);
    const palco = new Palco(lugar);
    let ruins = 0;

    for (const [i, exercicio] of lista.exercicios.entries()) {
        let paginaEx;
        try {
            paginaEx = await montarPaginaDoConfig(exercicio, { base, exigirHtmlInline, buscarTexto });
        } catch (erro) {
            ruins++;
            ul.append(criar('li', 'ruim', `${i + 1}. ${exercicio.titulo}: erro ao montar a página — ${erro.message}`));
            continue;
        }

        const problemasEx = [];
        const linguagem = exercicio.linguagem ?? 'js';
        for (const [j, etapa] of exercicio.etapas.entries()) {
            if (etapa.observacao) {
                const falhas = await testarObservacao(palco, paginaEx, etapa);
                problemasEx.push(...falhas.map(falha => `[${j + 1}. ${etapa.titulo}] ${falha}`));
            }
            if (!etapa.objetivos?.length) continue;
            const solucao = await testar(palco, paginaEx, etapa, etapa.solucao, linguagem);
            problemasEx.push(...solucao.falhas.map(falha => `[${j + 1}. ${etapa.titulo}] Com a solução, ${falha}.`));
            const partida = await testar(palco, paginaEx, etapa, codigoDePartida(exercicio, j), linguagem);
            if (!partida.pendentes.some(objetivo => !objetivo.extra)) {
                problemasEx.push(`[${j + 1}. ${etapa.titulo}] O código de partida já cumpre tudo.`);
            }
        }
        ruins += problemasEx.length;
        const resumo = problemasEx.length
            ? problemasEx.join(' ')
            : `tudo certo (${exercicio.etapas.length} ${exercicio.etapas.length === 1 ? 'etapa' : 'etapas'})`;
        ul.append(criar('li', problemasEx.length ? 'ruim' : 'bom', `${i + 1}. ${exercicio.titulo}: ${resumo}`));
    }

    document.querySelector('#contagem').textContent = ruins ? `${ruins} problema(s)` : 'Aprovada';
    falar(
        ruins ? 'Achei pontos para corrigir na lista de exercícios.' : 'Todos os exercícios da lista funcionam. Pode enviar para a turma.',
        ruins ? 'pensando' : 'feliz'
    );
}
