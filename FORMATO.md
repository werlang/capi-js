# Formato do `tutor.json`

O CapiJs aceita o `tutor.json` de duas formas:

- **Autônomo (recomendado):** com o HTML em `"html"` e o CSS em `"css"`. Funciona por **upload**, **área de transferência**, **URL externa (`?json=`)** e **iframe**.
- **Em pasta:** ao lado do `index.html` (usa `"pagina"`, padrão `index.html`). Funciona com `?exercicio=`.

Nos textos, `` `código` `` vira código e `**palavra**` vira destaque. HTML não é interpretado.

## Parâmetros de endereço

| Parâmetro | O que faz |
|---|---|
| `?json=<url>` ou `?url=<url>` | Carrega um `tutor.json` externo. Links `github.com/.../blob/...` são convertidos para `raw.githubusercontent.com`. |
| `?exercicio=<pasta ou url>` | Carrega `<pasta>/tutor.json` relativo à raiz do tutor ou de uma URL externa. |
| `?embed=1` | Modo embutido (Moodle/iframe). |
| `?conferir` | Modo do professor: executa a solução de cada etapa e aponta falhas. |

## Raiz

| Campo | Obrigatório | O que é |
|---|---|---|
| `versao` | sim | Sempre `1`. |
| `linguagem` | não | `"js"` (padrão), `"html"` ou `"css"`. Em `"html"` e `"css"`, a página atualiza ao vivo enquanto o aluno digita e o depurador/variáveis ficam ocultos. |
| `titulo` | sim | Nome do exercício. |
| `tutor.nome` | não | Nome do personagem. O padrão é Capi. |
| `html` | no modo autônomo (exceto `linguagem: "html"`) | HTML completo da página do exercício. Scripts originais são ignorados pelo motor. |
| `css` | não | CSS da página do exercício (injetado em `<style>`). Em `linguagem: "css"`, o código do aluno é anexado depois dele. |
| `js` | não | JavaScript fixo de apoio para exercícios de `linguagem: "html"` ou `"css"`. |
| `base` | não | URL base usada em `<base href="...">` para imagens/ativos relativos. |
| `pagina` | não | Caminho do HTML no modo em pasta. O padrão é `index.html`. |
| `alturaPagina` | não | Altura, em pixels, da amostra na abertura. |
| `abertura` | sim | Boas-vindas do tutor. Aparece junto do exercício pronto. |
| `etapas` | sim | Lista de etapas, em ordem. |
| `final.fala` | sim | Despedida. |
| `final.desafios` | não | Ideias para ir além. |

## Etapa

| Campo | Obrigatório | O que é |
|---|---|---|
| `id` | sim | Único no arquivo. Não mude depois de publicar: o progresso do aluno depende dele. |
| `titulo`, `aprende` | sim | Nome da etapa e habilidade ganha. `aprende` aparece no diploma. |
| `fala` | sim | A lição, em até 3 frases. |
| `blocos` | não | Atividades, na ordem em que aparecem. |
| `inicio` | na primeira com código | Código de partida. Sem ele, o aluno continua do próprio código. |
| `observacao` | não | Em lição de JavaScript, `{ "codigo": "..." }` mostra um exemplo completo somente para leitura, executável com **Passo a passo**. Não use junto com `objetivos`, `inicio` ou `solucao`. |
| `objetivos` | não | O que fazer no código. Sem objetivos e sem `observacao`, a etapa não mostra o editor. |
| `entradas` | não | Respostas pré-definidas para `prompt()` e `confirm()` durante o teste automático (ex.: `["Ana", "10"]`; `null` simula Cancelar). |
| `roteiro` | não | O que o cursor faz e confere na página. |
| `paradas` | não | Trechos de código que já chegam com ponto de parada. Ex.: `["pontos = pontos + 1"]`. Devem existir no código de partida ou no exemplo de observação. |
| `ajudas` | não | Respostas para enganos previsíveis. |
| `dicas` | com objetivos | Da mais leve à mais direta. Depois delas, aparece a solução. |
| `solucao` | com objetivos | Código completo ao fim da etapa. |
| `vitoria` | sim | O que o aluno acabou de aprender. |

- **Etapa sem `objetivos` (lição standalone):** **precisa** ter ao menos um bloco `quiz` ou `ordenar`, porque é ele que conclui a etapa. Sem `observacao`, aparece sem editor; com `observacao`, exibe o exemplo somente para leitura e o depurador real.
- **Etapa com `objetivos` (prática no código):** só aceita blocos de apoio (`info` e `aposta`). Blocos de lição (`animacao`, `ordenar`, `quiz`, `experimento`) devem sempre ficar em etapas próprias sem `objetivos`.

O código de `observacao` deve funcionar com o HTML da raiz, sem depender do código salvo do aluno. Ele não altera o progresso do aluno nem é usado como ponto de partida da prática seguinte. A aposta é opcional, não bloqueia a observação e é revelada ao concluir a etapa. Para separar os momentos de aprendizagem, prefira previsão e observação antes de uma etapa de implementação.

## Blocos

| `tipo` | Campos | Conclui a etapa? |
|---|---|---|
| `info` | `titulo`, `texto`, `codigo`? | não |
| `quiz` | `pergunta`, `codigo`?, `opcoes: [{ texto, retorno }]`, `correta` | sim, ao acertar |
| `aposta` | `pergunta`, `codigo`?, `opcoes: ["..."]`, `correta`, `porque` | não; é revelada ao cumprir a etapa |
| `animacao` | `titulo`?, `codigo`, `quadros: [{ linha, nota, memoria?, tela? }]` (simulação preparada, sem executar o código) | não |
| `ordenar` | `pedido`, `linhas` (na ordem certa), `retorno` | sim, ao montar |
| `experimento` | `convite`, `html`, `css`?, `js`?, `altura`? ou `pagina: true` | não |

`correta` conta a partir do 0. `linha` conta a partir do 1. `memoria` é um objeto com as variáveis daquele momento; o que mudou desde o quadro anterior ganha destaque. Para representar um elemento da página, use a tag, como `"<h1>"`: ela aparece sem aspas.

## Objetivos

```json
{ "id": "tres", "texto": "Três cliques mostram `3`", "erro": "Apareceu `{recebido}`.", "extra": false }
```

Cada objetivo é conferido de **um** jeito:

- **No código, enquanto o aluno digita:** `padrao`, uma expressão regular. Comentários são ignorados.
- **Na página, ao executar:** uma ou mais verificações do `roteiro` com o `id` dele. Precisa de `erro`, em que `{recebido}` vira o valor encontrado.

`extra: true` marca um desafio opcional.

## Roteiro

Ações:

| `acao` | Campos |
|---|---|
| `clicar` | `alvo`, `vezes`? |
| `digitar` | `alvo`, `texto` |
| `escolher` | `alvo`, `valor` (para `select`) |
| `tecla` | `alvo`, `tecla` (ex.: `"Enter"`) |
| `esperar` | `ms` (até 3000) |
| `responder` | `valor` ou `valores` (enfileira respostas para `prompt()`/`confirm()` antes de uma ação) |

Verificações, sempre com `objetivo` e com `igual` ou `contem`:

| `verifica` | O que olha |
|---|---|
| `texto` | Texto do elemento, sem espaços sobrando |
| `valor` | Valor de um campo |
| `quantidade` | Quantos elementos combinam com `alvo` |
| `existe`, `visivel` | Se o elemento está lá; `"igual": false` inverte |
| `classe` | Se o elemento tem a classe |
| `expressao` | Resultado de um JavaScript, em `expressao`. Ex.: `"somar(2, 3)"` com `"igual": 5` |
| `alerta` | Texto exibido por `alert()`. Sem `indice`, olha o último alerta; com `indice` (0-based), olha um alerta específico |
| `console` | Texto enviado por `console.log`/`info`/`warn`/`error`. Sem `indice`, junta todas as mensagens com `\n`; com `indice` (0-based), olha uma mensagem específica |
| `estilo` | Valor computado (`getComputedStyle`) da propriedade CSS indicada em `propriedade` (ex.: `"display"` com `"igual": "flex"`; cores retornam em `rgb(...)`) |
| `atributo` | Valor do atributo HTML indicado em `atributo` (ex.: `"href"` com `"igual": "https://exemplo.com"`) |

`alvo` é um seletor CSS. Quando ele acha vários elementos, `indice` escolhe qual, a partir do 0.

## Ajudas

```json
{ "seCodigo": "if\\s*\\(\\s*pontos\\s*=\\s*\\d", "fala": "Para comparar, use `===`." }
```

| Condição | Vale quando |
|---|---|
| `seCodigo` | O código combina com o padrão |
| `seFalta` | O código **não** combina com o padrão |
| `seErro` | A mensagem de erro do navegador combina com o padrão |

Com mais de uma condição, todas precisam valer. A primeira ajuda que servir é usada. As que têm `seCodigo` também aparecem quando o aluno para de digitar.

## Passo a passo e variáveis

O editor já traz isso em toda etapa com código, sem configurar nada:

- **Variáveis:** valores atualizados a cada execução e a cada clique na página. As que só existem no bloco atual ficam separadas.
- **Ponto de parada:** clique no número da linha ou aperte F9.
- **Passo a passo:** sem pontos, para em cada trecho que rodar. Com pontos, só neles. Dá para voltar.
- **Executar:** testa a etapa sem parar. Depois do teste, os pontos valem quando o aluno mexe na página.

O código roda de uma vez e é gravado; o aluno anda pela gravação. Por isso, temporizadores continuam correndo enquanto ele olha um passo. A gravação guarda até 1500 passos por vez. Funções de uma linha sem chaves, como `x => x * 2`, contam como um passo só.

Em etapas com `observacao`, use **Passo a passo** para executar o exemplo somente para leitura. A conferência do professor verifica a preparação, as paradas e a inicialização do exemplo; interações posteriores devem ser testadas manualmente.

## Limites desta versão

- Só JavaScript de navegador num único arquivo, sem `import`.
- `fetch`, PHP e banco de dados não funcionam no ambiente isolado.
- `localStorage` funciona, mas começa vazio a cada execução.
- `alert`, `confirm` e `prompt` funcionam: durante o teste automático usam `entradas` / `responder` e podem ser conferidos com `verifica: "alerta"`; quando o aluno interage livremente (ou no *Passo a passo*), abrem normalmente no navegador (com limite de 20 diálogos por execução).

## Lista de exercícios (`tipo: "lista"`)

Para entregar vários exercícios em um único arquivo `.json` (sem precisar de GitHub ou links separados), use um objeto de lista:

```json
{
    "versao": 1,
    "tipo": "lista",
    "titulo": "Lista 01 — DOM e Eventos",
    "descricao": "Resolva os exercícios na ordem.",
    "exercicios": [
        { "versao": 1, "titulo": "Exercício 1", "html": "...", "...": "..." },
        { "versao": 1, "titulo": "Exercício 2", "html": "...", "...": "..." }
    ]
}
```

| Campo | Obrigatório | O que é |
|---|---|---|
| `versao` | sim | Sempre `1`. |
| `tipo` | sim | Sempre `"lista"`. |
| `titulo` | sim | Nome da lista de exercícios. |
| `descricao` | não | Texto exibido pelo tutor na tela inicial da lista. |
| `exercicios` | sim | Array não vazio de objetos `tutor.json` completos (com `"html"` embutido; não aceita lista dentro de lista). |

O professor pode montar esse arquivo direto na tela inicial do CapiJs (*Passo 4 → Montar lista com vários arquivos tutor.json*). O aluno envia o arquivo único (ou abre via `?json=<url-da-lista>`) e acompanha o progresso de toda a lista no navegador.
