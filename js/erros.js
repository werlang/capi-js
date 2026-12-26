/** Mensagens comuns do navegador e o que elas querem dizer para quem está começando. */
const TRADUCOES = [
    [/REPETICAO_SEM_FIM/, () => 'O código ficou repetindo sem parar, então eu interrompi. Confira se a condição da repetição deixa de valer em algum momento.'],
    [/(\S+) is not defined/, nome => `O navegador não conhece \`${nome}\`. Confira se o nome está escrito igual em todos os lugares, com as mesmas maiúsculas, e se textos estão entre aspas.`],
    [/(?:of|properties of) null/, () => 'Um `querySelector` não achou nada e devolveu `null`. Compare o seletor com o HTML: id começa com `#`, classe começa com `.`.'],
    [/(\S+) is not a function/, nome => `\`${nome}\` não é uma função. Costuma ser uma letra trocada no nome.`],
    [/Assignment to constant/, () => 'Uma variável criada com `const` não pode receber outro valor. Se ela precisa mudar, crie com `let`.'],
    [/Identifier '(.+)' has already/, nome => `A variável \`${nome}\` foi criada duas vezes. Use \`let\` ou \`const\` só na primeira.`],
    [/missing \) after argument/, () => 'Falta fechar um parêntese `)` ou separar valores com vírgula.'],
    [/Unexpected end of input/, () => 'O código acabou antes da hora: falta fechar uma chave `}` ou um parêntese `)`.'],
    [/Invalid or unexpected token/, () => 'Há um símbolo solto. Muitas vezes é uma aspa que abriu e não fechou.'],
    [/Unexpected token '(.+)'/, simbolo => `O navegador não esperava \`${simbolo}\` ali. Confira se cada chave e parêntese que abre também fecha.`]
];

/** Explica um erro em português, com a linha quando ela é conhecida. */
export function explicarErro({ mensagem, linha }) {
    const achada = TRADUCOES.find(([padrao]) => padrao.test(mensagem));
    const explicacao = achada
        ? achada[1](mensagem.match(achada[0])[1])
        : `O navegador disse: \`${mensagem.replaceAll('`', "'")}\`.`;
    return linha ? `**Linha ${linha}.** ${explicacao}` : explicacao;
}
