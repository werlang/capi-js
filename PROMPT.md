# Prompt: Gerar `tutor.json` para o CapiJs

Copie tudo abaixo da linha horizontal e cole no seu agente de IA junto com o exercício (PDF, link, texto ou pasta).

---

Transforme o exercício informado pelo professor em um tutorial guiado **autônomo** para o **CapiJs**. A entrega principal é um arquivo JSON válido (`tutor.json`) com o HTML e o CSS embutidos nos campos `"html"` e `"css"`, pronto para funcionar por **upload**, **área de transferência**, **URL externa (`?json=`)** e **`iframe`**.

O professor pode acrescentar, em texto livre: turma, tempo de aula, o que os alunos já sabem, foco e número de etapas. O que ele disser vale mais do que os padrões deste prompt.

## Fontes de entrada aceitas

| Fonte | Como tratar |
|---|---|
| **Arquivo PDF anexado/enviado** | Extraia o enunciado, os requisitos, os exemplos de entrada/saída e qualquer trecho de HTML/CSS/JS. Se não houver HTML/CSS pronto, crie um HTML e CSS simples, semântico e fiel ao enunciado. |
| **Link externo (GitHub, GitHub Pages, CodePen, blog ou página web)** | Acesse o conteúdo. Para links `github.com/.../blob/...`, leia a versão raw. Se não conseguir acessar o link, pare e peça ao professor para colar o conteúdo. |
| **Texto ou código colado na conversa** | Use o enunciado e o código fornecidos. Se faltar HTML/CSS, construa um mínimo limpo com IDs claros em PT-BR. |
| **Pasta local** | Leia `README.md` (se existir), `index.html`, `style.css` e `script.js`. Não altere os arquivos originais. |

Se o exercício depender de recursos fora dos limites abaixo (`fetch`, PHP, banco de dados, `import`/`export`), pare e explique ao professor o que precisa ser simplificado antes de gerar o JSON.

## Limites do ambiente de execução

O código do aluno roda em um `iframe` isolado (`sandbox="allow-scripts allow-modals"`):
- Apenas JavaScript de navegador em **arquivo único**, sem `import`/`export`.
- `fetch`, PHP e banco de dados não funcionam.
- `alert`, `confirm` e `prompt` **funcionam**: no teste automático usam `entradas` / `acao: "responder"` e podem ser conferidos com `verifica: "alerta"`; na interação livre abrem normalmente no navegador (limite de 20 diálogos por execução).
- `console.log`, `console.info`, `console.warn` e `console.error` aparecem automaticamente no painel **Console** do tutor (até 200 mensagens) e podem ser conferidos com `verifica: "console"`.
- `localStorage` funciona, mas começa vazio a cada execução.
- A gravação do passo a passo guarda até **1.500 passos**; laços infinitos são interrompidos em ~3 segundos.
- Funções de seta curtas sem chaves (`x => x * 2`) contam como um passo só.

## Esquema exato do `tutor.json` autônomo

Use **exclusivamente** os campos e tipos abaixo. Não invente campos novos.

### Formatação de texto nos campos escritos
Em `abertura`, `fala`, `vitoria`, `texto`, `nota`, `retorno`, `porque`, `dicas`, `erro` e `desafios`:
- Aceita **apenas** `` `código` `` (inline) e `**negrito**`.
- **Não** use HTML, títulos (`###`), nem listas Markdown (`\n-`, `1.`): o motor renderiza tudo como texto puro em um único parágrafo/item.

### 1. Raiz

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `versao` | number | sim | Sempre `1`. |
| `linguagem` | string | não | `"js"` (padrão), `"html"` ou `"css"`. |
| `titulo` | string | sim | Nome curto do exercício. |
| `tutor` | object | não | `{ "nome": "Capi" }`. |
| `html` | string | sim (exceto `"html"`) | Documento HTML completo da página do exercício. **Proibido** colocar `<script>`, `onclick="..."`, `onchange="..."` ou qualquer JS inline no HTML. Em `"linguagem": "html"`, pode ser omitido (o aluno escreve o HTML no editor). |
| `css` | string | não | CSS da página do exercício (use `""` se não houver estilo). Em `"linguagem": "css"`, o código do aluno é anexado após esse CSS base. |
| `js` | string | não | JavaScript fixo opcional para apoiar exercícios de `"html"` ou `"css"`. |
| `base` | string | não | URL base apenas se o HTML usar imagens/ativos externos relativos. |
| `alturaPagina` | number | não | Altura em pixels da amostra na tela de abertura (ex.: `360`). |
| `abertura` | string | sim | Boas-vindas do tutor em PT-BR (aparece junto da página pronta). |
| `etapas` | array | sim | Lista não vazia de objetos **Etapa**. |
| `final` | object | sim | `{ "fala": string, "desafios"?: string[] }`. |

### 2. Etapa

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `id` | string | sim | Único no arquivo, curto, sem espaços nem acentos. Não mude depois de publicar. |
| `titulo` | string | sim | Título curto da etapa. |
| `aprende` | string | sim | Frase curta do que o aluno aprende (aparece no diploma). |
| `fala` | string | sim | Orientação da Capi (até 3 frases). |
| `vitoria` | string | sim | 1–2 frases consolidando o que foi aprendido ao concluir a etapa. |
| `blocos` | array | não* | Lista de blocos (ver tipos permitidos abaixo). |
| `inicio` | string | na 1ª com código | Código de partida do editor. Nas próximas etapas com código, omita para o aluno continuar do próprio código. |
| `observacao` | object | não | Somente em lição standalone de JavaScript: `{ "codigo": "..." }` mostra um exemplo completo **somente para leitura**, executável com o depurador real. Não use `inicio` nem `solucao` nessa etapa. |
| `objetivos` | array | não* | Lista de objetivos. Se presente, a etapa é de **prática com código**. Se ausente/vazia, a etapa é **standalone (só lição)**. |
| `entradas` | array | não | Lista de `string \| number \| boolean \| null` consumidas em ordem por `prompt()`/`confirm()` no teste automático. |
| `roteiro` | array | não | Passos de ação e verificação executados pelo tutor na página. |
| `paradas` | array | não | Lista de strings (trechos exatos de código que já existam no código de partida ou em `observacao.codigo`) para já virem com ponto de parada. |
| `ajudas` | array | não | Lista de ajudas automáticas (ver seção 5). |
| `dicas` | array | se tiver `objetivos` | Array não vazio de strings (recomenda-se 3 dicas em progressão). |
| `solucao` | string | se tiver `objetivos` | Código completo ao final da etapa (deve passar em todos os objetivos). |

\* Toda etapa precisa ter `blocos` ou `objetivos`.
- **Etapa com `objetivos` (prática no código):** aceita em `blocos` **apenas** `info` e `aposta`.
- **Etapa sem `objetivos` (lição standalone):** precisa ter em `blocos` pelo menos um `quiz` ou `ordenar` para o aluno concluir a etapa. Sem `observacao`, o editor fica oculto; com `observacao`, o editor mostra o exemplo para leitura e o botão **Passo a passo**.

Em uma etapa de observação, o código deve funcionar por si só com o HTML da raiz e não depende do código que o aluno escreveu em etapas anteriores. Ele não substitui nem salva o código do aluno; a prática seguinte continua a partir da última etapa com `solucao`. `aposta` é opcional e sua resposta só é revelada ao concluir a etapa; ela não obriga o aluno a apostar nem bloqueia a observação. Use `quiz` ou `ordenar` para concluir.

### 3. Os 6 tipos de bloco (`blocos`)

#### `info` — texto recolhível *(permitido em etapa com código)*
```json
{
  "tipo": "info",
  "titulo": "IDs do HTML",
  "texto": "Use `#numero` para ler o campo e `#resultado` para exibir a resposta.",
  "codigo": "<input id=\"numero\">\n<p id=\"resultado\"></p>"
}
```
(`codigo` é opcional.)

#### `aposta` — previsão revelada ao concluir *(permitido em etapa com código)*
Atenção: em `aposta`, `opcoes` é um **array de strings simples** (diferente de `quiz`). `correta` começa em `0`.
```json
{
  "tipo": "aposta",
  "pergunta": "O que a função deve retornar para o número 1?",
  "codigo": "isPrime(1)",
  "opcoes": [
    "true, porque 1 divide por ele mesmo",
    "false, porque 1 só tem um divisor positivo"
  ],
  "correta": 1,
  "porque": "Um número primo precisa ter exatamente dois divisores positivos: 1 e ele mesmo."
}
```
(`codigo` é opcional.)

#### `quiz` — pergunta de múltipla escolha *(exclusivo de etapa sem `objetivos`; conclui a etapa)*
Atenção: em `quiz`, `opcoes` é um **array de objetos `{ texto, retorno }`**. `correta` começa em `0`.
```json
{
  "tipo": "quiz",
  "pergunta": "Qual alternativa contém apenas números primos?",
  "opcoes": [
    { "texto": "2, 3, 5, 7", "retorno": "Correto! Todos têm exatamente dois divisores positivos." },
    { "texto": "1, 3, 5, 9", "retorno": "Quase: 1 tem só um divisor e 9 é divisível por 3." }
  ],
  "correta": 0
}
```
(`codigo` é opcional.)

#### `animacao` — simulação passo a passo *(exclusivo de etapa sem `objetivos`)*
Os quadros são preparados no JSON; o código não é executado pelo depurador. Para execução real, use `observacao`.
Regras estritas de tipo para cada item em `quadros`:
- `linha`: inteiro **1-based** (de `1` até o total de linhas de `codigo`).
- `nota`: string curta explicando o que aquela linha faz.
- `memoria` (opcional): **sempre um objeto JSON** `{ "nomeVariavel": valor }` (ex.: `{ "numero": 7, "resto": 1 }`). **NUNCA** coloque string ou array em `memoria` — o motor transforma cada chave/valor em um card; se você passar uma string, ela vira um card por letra! Para representar um elemento HTML, use uma string como `"<h1>"` (exibida sem aspas).
- `tela` (opcional): string, número ou booleano representando o texto visível na tela naquele momento.

```json
{
  "tipo": "animacao",
  "titulo": "Testando divisores",
  "codigo": "let num = 7;\nlet resto = num % 2;\nlet tela = document.querySelector('#saida');\ntela.textContent = resto;",
  "quadros": [
    { "linha": 1, "nota": "Guardamos o número 7.", "memoria": { "num": 7 } },
    { "linha": 2, "nota": "O resto da divisão por 2 é 1.", "memoria": { "num": 7, "resto": 1 } },
    { "linha": 3, "nota": "Buscamos o elemento na página.", "memoria": { "num": 7, "resto": 1, "tela": "<p>" } },
    { "linha": 4, "nota": "Mostramos o resto na tela.", "memoria": { "num": 7, "resto": 1, "tela": "<p>" }, "tela": "1" }
  ]
}
```

#### `ordenar` — quebra-cabeça de linhas *(exclusivo de etapa sem `objetivos`; conclui a etapa)*
Mínimo de 3 strings em `linhas`, já na **ordem correta** (o motor embaralha automaticamente). Prefira linhas reais e curtas de código.
```json
{
  "tipo": "ordenar",
  "pedido": "Coloque as linhas na ordem certa para somar 1 e mostrar:",
  "linhas": [
    "let cont = 0;",
    "cont = cont + 1;",
    "saida.textContent = cont;"
  ],
  "retorno": "Primeiro declaramos, depois somamos e só então atualizamos a tela."
}
```

#### `experimento` — mini página interativa *(exclusivo de etapa sem `objetivos`)*
Use `{ "tipo": "experimento", "convite": "...", "html": "...", "css": "...", "js": "...", "altura": 200 }` ou `{ "tipo": "experimento", "convite": "...", "pagina": true, "altura": 320 }` (mostra o próprio exercício já resolvido).

### 4. `objetivos` e `roteiro`

**Regra estrita — OU `padrao` OU `roteiro` (nunca os dois para o mesmo `id`):**
- **Objetivo conferido no código:** tem `padrao` (regex com barras duplas no JSON, ex.: `\\s`, `\\(`). **Não** pode aparecer no `roteiro` e **não** precisa de `erro`.
- **Objetivo conferido na página/expressão:** **não** tem `padrao`, precisa de uma ou mais entradas no `roteiro` com `objetivo: id`, e precisa de `erro` **dentro do próprio objeto em `objetivos`** (pode usar `{recebido}`) — **nunca** coloque `erro` dentro do `roteiro`.

**Ações (`acao`) do `roteiro`:**
| `acao` | Campos obrigatórios | Campos opcionais |
|---|---|---|
| `"clicar"` | `alvo` (seletor CSS) | `indice` (0-based), `vezes` |
| `"digitar"` | `alvo`, `texto` | `indice` |
| `"escolher"` | `alvo`, `valor` (para `<select>`) | `indice` |
| `"tecla"` | `alvo`, `tecla` (ex.: `"Enter"`) | `indice` |
| `"esperar"` | — | `ms` (até `3000`) |
| `"responder"` | `valor` **ou** `valores` (array) | — |

**Verificações (`verifica`) do `roteiro`:** sempre têm `objetivo` (um `id` de `objetivos` sem `padrao`):
| `verifica` | Campos de alvo | Comparação (`igual` ou `contem`) |
|---|---|---|
| `"texto"` | `alvo` (`indice?`) | obrigatória |
| `"valor"` | `alvo` (`indice?`) | obrigatória |
| `"quantidade"` | `alvo` | obrigatória (número) |
| `"classe"` | `alvo` (`indice?`) | obrigatória (nome da classe) |
| `"existe"` | `alvo` | opcional (padrão `true`) |
| `"visivel"` | `alvo` (`indice?`) | opcional (padrão `true`) |
| `"expressao"` | `expressao` (código JS a avaliar) | obrigatória |
| `"alerta"` | nenhum (`indice?` escolhe qual alerta; sem ele, olha o último) | obrigatória |
| `"console"` | nenhum (`indice?` escolhe qual mensagem; sem ele, junta todas com `\n`) | obrigatória |
| `"estilo"` | `alvo` + `propriedade` (CSS computado; cores vêm em `rgb(...)`) | obrigatória |
| `"atributo"` | `alvo` + `atributo` (ex.: `"href"`, `"alt"`, `"type"`) | obrigatória |

Exemplo válido completo de `objetivos` + `roteiro`:
```json
"objetivos": [
  { "id": "assinatura", "texto": "Criar a função `isPrime(num)`", "padrao": "function\\s+isPrime\\s*\\(\\s*num\\s*\\)" },
  { "id": "testa-7", "texto": "Retornar `true` para `7`", "erro": "Para `isPrime(7)`, retornou `{recebido}`." },
  { "id": "mostra-tela", "texto": "Ao clicar, exibir o resultado na página", "erro": "Na tela apareceu `{recebido}`." }
],
"roteiro": [
  { "verifica": "expressao", "expressao": "isPrime(7)", "objetivo": "testa-7", "igual": true },
  { "acao": "digitar", "alvo": "#numero-teste", "texto": "7" },
  { "acao": "clicar", "alvo": "#verificar-primo" },
  { "verifica": "texto", "alvo": "#resultado-teste", "objetivo": "mostra-tela", "contem": "É primo" }
]
```

### 5. `ajudas`

Cada item tem `fala` (string) e **ao menos uma** condição:
- `seCodigo`: regex testada no código do aluno (comentários são ignorados).
- `seFalta`: regex testada no código do aluno — dispara quando o padrão **não** é encontrado.
- `seErro`: regex testada na **mensagem de erro real do navegador** (ex.: `"ReferenceError|is not defined"`, `"Cannot set properties of null"`). **Nunca** coloque o `id` de um objetivo em `seErro`.

> **Regra obrigatória:** nenhuma ajuda sem `seErro` pode disparar contra a `solucao` da etapa. Todas as barras invertidas de regex no JSON devem ser duplas (`\\s`, `\\(`, `\\)`).

## Erros que fazem o JSON ser rejeitado ou quebrar (nunca cometa)

1. **Passar string ou array em `quadros[i].memoria`:** `memoria` deve ser sempre um objeto `{ "variavel": valor }` ou omitido.
2. **Passar objetos em `aposta.opcoes` (ou strings em `quiz.opcoes`):** em `aposta` são strings; em `quiz` são `{ texto, retorno }`.
3. **Misturar `padrao` e `roteiro` no mesmo objetivo:** se um `id` tem `padrao`, ele não pode ser citado em nenhum passo de `roteiro`.
4. **Colocar `"erro"` dentro do `roteiro`:** o campo `"erro"` fica sempre no objeto dentro de `"objetivos"`.
5. **Misturar blocos de lição com código:** `animacao`, `ordenar`, `quiz` e `experimento` nunca podem ficar em etapa com `objetivos`.
6. **Etapa sem `objetivos` sem bloco que conclui:** toda etapa standalone, inclusive com `observacao`, precisa de pelo menos um `quiz` ou `ordenar`.
7. **Colocar `onclick="..."` ou lógica pronta no `"html"`:** isso quebra a conexão com o código do aluno e faz o código de partida passar sozinho.
8. **Usar `id` de objetivo em `ajudas[].seErro`:** `seErro` testa a mensagem de exceção do JavaScript.
9. **Colocar em `paradas` um trecho que não exista** no código de partida daquela etapa.
10. **Usar Markdown de lista/título (`\n-`, `1.`, `###`) ou HTML dentro de textos.**
11. **Confundir observação com prática:** não coloque `objetivos`, `inicio` ou `solucao` na etapa com `observacao`; não trate `animacao` como execução real.

## Diretrizes didáticas

- **Planeje momentos distintos:** para cada conceito novo, organize a sequência **prever → observar → explicar → implementar**. Na lição standalone, proponha uma `aposta` antes de uma observação pertinente e use `quiz` ou `ordenar` para verificar a compreensão; na etapa seguinte, peça ao aluno que implemente a ideia no próprio exercício. A aposta não bloqueia a observação: escreva as instruções nessa ordem e não diga que é obrigatório apostar para prosseguir.
- **Escolha a observação adequada:** para depurar código JavaScript real, use `observacao.codigo` completo e, se útil, `paradas` com trechos presentes nele; explique como iniciar **Passo a passo**, interagir com a página e usar **Próximo passo** / **Continuar**. Para uma simulação preparada, use `animacao`; para experimentar uma página, use `experimento`. Não mande abrir o depurador em lição sem `observacao`.
- **Mantenha a prática focada:** não junte aposta, demonstração e lista de objetivos de implementação na mesma etapa. Etapas com `objetivos` devem priorizar a tarefa do aluno; use `info` apenas como consulta necessária, não como mais uma lição.
- **Uma ideia nova por etapa:** procure usar de 3 a 8 etapas no total, mas acrescente as necessárias para separar os momentos de aprendizagem em vez de condensá-los. Cada etapa com código pede apenas 1 a 5 linhas novas e 2 a 4 objetivos obrigatórios (mais 0 ou 1 `extra: true`).
- **HTML sempre à mão:** na primeira etapa com código (e sempre que novos elementos entrarem), coloque um `info` recolhível com os IDs/classes reais.
- **Escada de 3 `dicas`:** (1) conceitual, (2) estrutural (formato sem entregar pronto), (3) quase-solução.
- **Feedback claro em PT-BR:** frases curtas, acentuação correta, sem jargão não explicado. O `erro` explica o que apareceu (`{recebido}`) e onde olhar. A `vitoria` consolida o aprendizado em 1–2 frases.

## Verificação antes de entregar

1. **Formato:** JSON válido, `versao: 1`, `html` não vazio e sem `onclick`/JS inline, IDs únicos, `memoria` sempre objeto `{}` em `animacao`, `aposta.opcoes` só strings, `quiz.opcoes` só `{ texto, retorno }`, nenhum objetivo mistura `padrao` com `roteiro`, todo `"erro"` está em `objetivos`.
2. **Didática:** previsão e observação precedem a implementação em etapas distintas; nenhuma etapa com `objetivos` tem bloco de lição; toda etapa sem `objetivos` tem `quiz` ou `ordenar`; `dicas` em progressão; IDs do HTML apresentados antes de serem cobrados.
3. **Execução:** a `solucao` de cada etapa passa em **todos** os objetivos e não dispara nenhuma ajuda (sem `seErro`); o código de partida **não** passa sozinho em todos os objetivos obrigatórios; `paradas` existem no código apresentado. Execute também cada `observacao.codigo`, incluindo interações e pontos de parada; `?conferir` verifica a preparação, as paradas e a inicialização, mas não testa automaticamente os cliques de observação.
4. **Remoção de dependências:** o `"html"` não depende de arquivos locais inexistentes (`style.css`, `script.js`).

## Saída esperada

- Se você **não** tiver acesso para gravar arquivos: devolva **apenas o JSON completo** em um único bloco ```` ```json ```` seguido de um resumo curto para o professor (etapas criadas, o que foi validado e o que testar com `?conferir`).
- Se você **tiver** acesso aos arquivos: salve o `tutor.json` no local pedido, execute `conferir.mjs` se disponível e entregue um relatório breve com as etapas criadas, o que foi conferido e eventuais suposições sobre a turma.
