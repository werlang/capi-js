/**
 * Metadados de busca de cada tela. Funções **puras** (sem DOM): quem aplica no `<head>` é o `js/tutor.js`.
 *
 * O endereço canônico sai do próprio `href`, então cópias (forks) do CapiJs apontam para si mesmas.
 */

/** Título, descrição e query string canônica das telas fixas. */
export const TELAS = {
    inicio: {
        titulo: 'CapiJs: aprenda JavaScript, HTML e CSS passo a passo',
        descricao: 'Exercícios de JavaScript, HTML e CSS viram aulas guiadas no navegador, com dicas, quizzes e prévia ao vivo. Grátis, sem instalar nada e sem criar conta.',
        query: ''
    },
    aluno: {
        titulo: 'Exercícios guiados de programação para alunos | CapiJs',
        descricao: 'Abra o exercício do seu professor ou teste um exemplo pronto. Pratique JavaScript, HTML e CSS em etapas curtas, com dicas aos poucos.',
        query: '?aluno'
    },
    professor: {
        titulo: 'Crie tutoriais de programação com IA para suas aulas | CapiJs',
        descricao: 'Transforme exercícios de JavaScript, HTML e CSS em tutoriais guiados com ajuda de IA, confira as soluções e compartilhe com a turma por link ou no Moodle.',
        query: '?professor'
    },
    livre: {
        titulo: 'Editor online de HTML, CSS e JavaScript | CapiJs',
        descricao: 'Escreva HTML, CSS e JavaScript no navegador, com console, painel de variáveis, execução passo a passo e erros explicados em português.',
        query: '?livre'
    }
};

/**
 * Metadados de uma tela fixa.
 *
 * @param {'inicio' | 'aluno' | 'professor' | 'livre'} tela Nome da tela; valores desconhecidos viram `inicio`.
 * @param {string} href Endereço atual (ex.: `location.href`).
 * @returns {{ titulo: string, descricao: string, canonica: string }}
 */
export function seoDaTela(tela, href) {
    const { titulo, descricao, query } = Object.hasOwn(TELAS, tela) ? TELAS[tela] : TELAS.inicio;
    return { titulo, descricao, canonica: new URL(`./${query}`, href).href };
}

/**
 * Metadados de um tutorial ou lista. Só pastas deste site (`?exercicio=<pasta>`) podem ser indexadas:
 * conteúdo de terceiros, arquivos enviados e o modo `?conferir` ficam com `canonica` nula (`noindex`).
 *
 * @param {{ titulo: string, abertura?: string }} conteudo Tutorial ou lista já validados.
 * @param {string} href Endereço atual (ex.: `location.href`).
 * @returns {{ titulo: string, descricao: string, canonica: string | null }}
 */
export function seoDoConteudo({ titulo, abertura }, href) {
    const parametros = new URL(href).searchParams;
    const pasta = parametros.get('exercicio') ?? '';
    const local = /^[\w.-]+(\/[\w.-]+)*$/.test(pasta)
        && !['json', 'url', 'conferir'].some(nome => parametros.has(nome));
    return {
        titulo: `${titulo} | CapiJs`,
        // A abertura aceita `código` e **destaque**, que não fazem sentido na descrição.
        descricao: abertura?.replace(/`|\*\*/g, '') || TELAS.inicio.descricao,
        canonica: local ? new URL(`./?exercicio=${pasta}`, href).href : null
    };
}
