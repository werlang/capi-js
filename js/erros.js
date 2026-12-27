/** Mensagens comuns do navegador (Chrome, Firefox e Safari) e o que elas querem dizer para quem está começando. */
const TRADUCOES = [
    [/REPETICAO_SEM_FIM/, () => 'O código ficou repetindo sem parar, então eu interrompi. Confira se a condição da repetição deixa de valer em algum momento.'],
    [/Maximum call stack size exceeded|too much recursion/i, () => 'Uma função ficou chamando a si mesma sem parar até esgotar a memória. Se estiver usando recursão, confira a condição de parada (caso base).'],
    [/Cannot access '([^']+)' before initialization/, nome => `Você tentou usar \`${nome}\` antes da linha onde ela foi criada com \`let\` ou \`const\`. Mova a declaração para cima.`],
    [/(\S+) is not defined/, nome => `O navegador não conhece \`${nome}\`. Confira se o nome está escrito igual em todos os lugares, com as mesmas maiúsculas, e se textos estão entre aspas.`],
    [/Can't find variable:\s*(\S+)/, nome => `O navegador não conhece \`${nome}\`. Confira se o nome está escrito igual em todos os lugares, com as mesmas maiúsculas, e se textos estão entre aspas.`],
    [/(?:of|properties of) null|null is not an object|\bis null\b/i, () => 'Um `querySelector` não achou nada e devolveu `null`. Compare o seletor com o HTML: id começa com `#`, classe começa com `.`.'],
    [/(?:reading|setting) '([^']+)'[\s\S]*undefined|undefined[\s\S]*(?:reading|setting) '([^']+)'/i, (m1, m2) => `Você tentou acessar \`${m1 || m2}\` em algo que está \`undefined\` (sem valor). Confira se a variável foi preenchida, se o índice do array existe ou se a função tem \`return\`.`],
    [/(?:of|properties of) undefined|undefined is not an object|\bis undefined\b/i, () => 'Você tentou ler ou mudar uma propriedade de algo que está `undefined` (sem valor). Confira se a variável foi inicializada, se o índice do array existe ou se a função tem `return`.'],
    [/(\S+) is not a function/, nome => `\`${nome}\` não é uma função. Costuma ser uma letra trocada no nome ou um par de parênteses \`()\` em algo que é só um valor.`],
    [/(\S+) is not iterable/, nome => `\`${nome}\` não pode ser percorrido com \`for...of\` ou \`...\`. Confira se ela é mesmo um array ou um texto (e não um número ou \`null\`).`],
    [/Assignment to constant|invalid assignment to const/i, () => 'Uma variável criada com `const` não pode receber outro valor. Se ela precisa mudar, crie com `let`.'],
    [/Missing initializer in const/i, () => 'Uma variável criada com `const` precisa já nascer com um valor (ex.: `const x = 0`). Se for atribuir depois, use `let`.'],
    [/Identifier '([^']+)' has already/, nome => `A variável \`${nome}\` foi criada duas vezes no mesmo lugar. Use \`let\` ou \`const\` só na primeira.`],
    [/Invalid left-hand side in assignment/i, () => 'O lado esquerdo do `=` não pode receber um valor. Confira se você não esqueceu uma propriedade (como `.textContent` ou `.value`) ou se não usou `=` no lugar de `===`.'],
    [/Illegal return statement/i, () => 'Existe um `return` fora de uma função. Confira se alguma chave `}` foi fechada antes da hora.'],
    [/Illegal (break|continue) statement/i, palavra => `Você usou \`${palavra}\` fora de um laço (\`for\`/\`while\`). Confira se a chave \`}\` não fechou antes da hora.`],
    [/is not a valid selector/i, () => 'O seletor CSS passado para `querySelector` está inválido. Confira aspas, `#` para id, `.` para classe e parênteses.'],
    [/Cannot use import statement|Unexpected token 'export'/i, () => 'No navegador aqui do tutor, o código roda em arquivo único e não aceita `import` ou `export`. Escreva tudo no mesmo arquivo.'],
    [/Failed to execute '(addEventListener|appendChild|insertBefore|removeChild)'/i, metodo => `Os dados passados para \`${metodo}\` estão inválidos. Em \`addEventListener\`, passe o nome da função sem \`()\` no final; nos outros, confira se o elemento existe.`],
    [/Invalid array length/i, () => 'O tamanho informado para o array é inválido (negativo ou grande demais). Confira o valor usado.'],
    [/is not valid JSON|JSON\.parse/i, () => 'O texto passado para `JSON.parse()` não é um JSON válido. Confira aspas duplas e vírgulas.'],
    [/missing \) after argument/i, () => 'Falta fechar um parêntese `)` ou separar valores com vírgula.'],
    [/Unexpected end of input/i, () => 'O código acabou antes da hora: falta fechar uma chave `}` ou um parêntese `)`.'],
    [/Invalid or unexpected token|unterminated string/i, () => 'Há um símbolo solto ou uma aspa que abriu e não fechou.'],
    [/Unexpected identifier '([^']+)'/, nome => `O navegador não esperava a palavra \`${nome}\` ali. Confira se faltou uma vírgula, um sinal (\`=\` ou \`+\`), fechar aspas na linha anterior ou se há espaço no nome da variável.`],
    [/Unexpected (string|number)/i, tipo => `Há um ${tipo === 'number' ? 'número' : 'texto'} solto onde o navegador não esperava. Confira se faltou \`+\`, vírgula \`,\` ou fechar parênteses/chaves.`],
    [/Unexpected token '([^']+)'/, simbolo => `O navegador não esperava \`${simbolo}\` ali. Confira se cada chave e parêntese que abre também fecha.`]
];

/** Explica um erro em português, com a linha quando ela é conhecida. */
export function explicarErro({ mensagem = '', linha } = {}) {
    const texto = String(mensagem ?? '');
    const achada = TRADUCOES.find(([padrao]) => padrao.test(texto));
    const grupos = achada ? (texto.match(achada[0]) ?? []).slice(1) : [];
    const explicacao = achada
        ? achada[1](...grupos)
        : `O navegador disse: \`${texto.replaceAll('`', "'")}\`.`;
    return linha ? `**Linha ${linha}.** ${explicacao}` : explicacao;
}
