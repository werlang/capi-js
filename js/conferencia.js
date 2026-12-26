import { codigoDePartida, objetivosNoCodigo } from './regras.js';
import { criar } from './texto.js';
import { Palco } from './palco.js';

/** Roda um código no roteiro da etapa e devolve o que ficou sem cumprir. */
async function testar(palco, pagina, etapa, codigo) {
    const falhas = [];
    const passaram = new Set(objetivosNoCodigo(etapa, codigo));
    const reprovados = new Set();
    const { fim, erro } = await palco.rodar({ ...pagina, codigo, entradas: etapa.entradas ?? [], roteiro: etapa.roteiro ?? [], ritmo: 0 }, {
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

/**
 * Modo do professor (?conferir): prova que o JSON funciona de verdade.
 * A solução de cada etapa precisa passar, e o código de partida não pode passar sozinho.
 */
export async function conferirTutorial({ config, pagina, falar, conteudo }) {
    document.querySelector('#titulo').textContent = 'Conferência do professor';
    falar('Estou rodando a solução de cada etapa. Um instante.');
    const lista = criar('ul', 'problemas');
    const lugar = criar('div', 'moldura');
    lugar.style.height = '260px';
    conteudo.append(lista, lugar);
    const palco = new Palco(lugar);
    let ruins = 0;

    for (const [indice, etapa] of config.etapas.entries()) {
        const problemas = [];
        if (etapa.objetivos?.length) {
            const solucao = await testar(palco, pagina, etapa, etapa.solucao);
            problemas.push(...solucao.falhas.map(falha => `Com a solução, ${falha}.`));
            const partida = await testar(palco, pagina, etapa, codigoDePartida(config, indice));
            if (!partida.pendentes.some(objetivo => !objetivo.extra)) problemas.push('O código de partida já cumpre tudo: não sobra nada para o aluno fazer.');
        }
        ruins += problemas.length;
        const item = criar('li', problemas.length ? 'ruim' : 'bom', `${indice + 1}. ${etapa.titulo}: ${problemas.join(' ') || 'tudo certo'}`);
        lista.append(item);
    }
    document.querySelector('#contagem').textContent = ruins ? `${ruins} problema(s)` : 'Aprovado';
    falar(ruins ? 'Achei pontos para corrigir no tutor.json.' : 'Todas as etapas funcionam. Pode levar para a aula.', ruins ? 'pensando' : 'feliz');
}
