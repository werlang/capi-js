# Prompt: Gerar `tutor.json` para o Tutor JS

Copie tudo abaixo da linha horizontal e cole no seu agente de IA junto com o exercício (PDF, link, texto ou pasta).

---

Transforme o exercício informado pelo professor em um tutorial guiado **autônomo** para o **Tutor JS**. A entrega principal é um arquivo JSON válido (`tutor.json`) com o HTML e o CSS embutidos nos campos `"html"` e `"css"`, pronto para funcionar por **upload**, **área de transferência**, **URL externa (`?json=`)** e **`iframe`**.

O professor pode acrescentar, em texto livre: turma, tempo de aula, o que os alunos já sabem, foco e número de etapas. O que ele disser vale mais do que os padrões deste prompt.

## Fontes de entrada aceitas

O exercício pode chegar por qualquer uma destas fontes:

| Fonte | Como tratar |
|---|---|
| **Arquivo PDF anexado/enviado** | Extraia o enunciado, os requisitos, os exemplos de entrada/saída e qualquer trecho de HTML/CSS/JS presente no PDF. Se o PDF não trouxer HTML/CSS pronto, crie um HTML e CSS simples, semântico e fiel ao enunciado para embutir em `"html"` e `"css"`. |
| **Link externo (GitHub, GitHub Pages, CodePen, blog ou qualquer página web)** | Acesse o conteúdo do link. Para arquivos no GitHub (`blob`), leia a versão raw; para repositórios, leia o `README.md`, `index.html`, `style.css` e `script.js` da pasta do exercício. Se não conseguir acessar o link diretamente, pare e peça ao professor para colar o conteúdo. |
| **Texto ou código colado na conversa** | Use o enunciado e o código fornecidos. Se faltar HTML ou CSS, construa um mínimo limpo e funcional com IDs claros em PT-BR e inclua em `"html"` e `"css"`. |
| **Pasta local** | Leia `README.md` (se existir), `index.html`, `style.css` e `script.js`. Não altere os arquivos originais do exercício. |

Se o exercício depender de recursos fora dos limites abaixo (`fetch`, PHP, banco de dados, `import`/`export`), pare e explique ao professor o que precisaria ser adaptado ou simplificado antes de gerar o JSON.

## Formato obrigatório (JSON autônomo)

Use **exclusivamente** os campos aceitos pelo motor do Tutor JS (`FORMATO.md`). Não invente campos novos.

### Raiz
- `versao`: sempre `1`
- `titulo`: nome curto do exercício
- `tutor`: opcional (`{ "nome": "Capi" }`)
- `html`: **obrigatório no modo autônomo** — documento HTML completo da página do exercício (pode omitir `<script>` e `<link>` de CSS local, pois o CSS vai no campo `css` e os scripts originais são ignorados pelo motor)
- `css`: CSS da página do exercício (string; use `""` se não houver estilo)
- `base`: opcional — URL base apenas se o HTML precisar carregar imagens ou ativos externos relativos
- `alturaPagina`: opcional — altura em pixels da amostra na abertura
- `abertura`: boas-vindas do tutor em PT-BR (aparece junto da página pronta)
- `etapas`: lista ordenada de etapas
- `final`: `{ "fala": "...", "desafios": ["..."] }`

### Etapa
- `id`: único no arquivo, curto, sem espaços nem acentos (não mude depois de publicar)
- `titulo`, `aprende`, `fala`, `vitoria`: obrigatórios
- `blocos`: opcional — tipos permitidos:
  - `info`: `{ tipo, titulo, texto, codigo? }`
  - `quiz`: `{ tipo, pergunta, codigo?, opcoes: [{ texto, retorno }], correta }` (conclui a etapa)
  - `aposta`: `{ tipo, pergunta, codigo?, opcoes: ["..."], correta, porque }` (revelada ao concluir)
  - `animacao`: `{ tipo, titulo?, codigo, quadros: [{ linha, nota, memoria?, tela? }] }`
  - `ordenar`: `{ tipo, pedido, linhas, retorno }` (3 ou mais linhas; conclui a etapa)
  - `experimento`: `{ tipo, convite, html, css?, js?, altura? }` ou `{ tipo, convite, pagina: true, altura? }`
- `inicio`: obrigatório na primeira etapa com código; nas demais, o aluno continua do próprio código
- `objetivos`: lista de `{ id, texto, padrao?, erro?, extra? }`
  - Conferido **no código**: tem `padrao` (regex com barras duplas no JSON, ex.: `\\s`, `\\(`).
  - Conferido **na página**: tem uma ou mais entradas em `roteiro` apontando para `objetivo: id`, e precisa de `erro` (pode usar `{recebido}`).
- `roteiro`:
  - Ações (`acao`): `clicar` (`alvo`, `vezes?`), `digitar` (`alvo`, `texto`), `escolher` (`alvo`, `valor`), `tecla` (`alvo`, `tecla`), `esperar` (`ms` até 3000)
  - Verificações (`verifica`, sempre com `objetivo` e `igual` ou `contem`, exceto `existe`/`visivel` em que `igual` é opcional): `texto`, `valor`, `quantidade`, `existe`, `visivel`, `classe`, `expressao`
- `paradas`: opcional — lista de trechos de código existentes em `inicio`/código atual para já virem com ponto de parada
- `ajudas`: lista de `{ seCodigo?, seFalta?, seErro?, fala }` (pelo menos uma condição)
- `dicas`: obrigatório em etapas com objetivos (da mais leve à mais direta)
- `solucao`: obrigatório em etapas com objetivos (código completo ao fim da etapa)

> **Atenção:**
> - `correta` começa em `0`. `linha` e `indice` (de linha) em animações começam em `1`.
> - Em textos (`fala`, `texto`, `dicas`, `vitoria`, `erro`), `` `código` `` vira código inline e `**palavra**` vira destaque. HTML não é interpretado nesses textos.
> - No JSON, toda barra invertida de regex precisa ser dupla (`\\s`, `\\b`, `\\(`, `\\)`).

## Limites do ambiente de execução

O código do aluno roda em um `iframe` isolado (`sandbox="allow-scripts"`):
- Apenas JavaScript de navegador em **arquivo único**, sem `import`/`export`.
- `fetch`, PHP e banco de dados não funcionam.
- `alert`, `confirm` e `prompt` não abrem.
- `localStorage` começa vazio a cada execução.
- A gravação do passo a passo guarda até **1.500 passos** por vez; laços infinitos são interrompidos em ~3 segundos.
- Funções de seta curtas sem chaves (`x => x * 2`) contam como um passo só.

## Como dividir pedagogicamente

- **Uma ideia nova por etapa.** Se precisar dizer "e também", divida em duas etapas.
- De **3 a 8 etapas**, cada uma com 1 a 5 linhas novas de código.
- **Toda etapa termina com algo visível funcionando.**
- A primeira etapa é uma vitória rápida. A última junta tudo com menos orientação.
- Cada etapa continua o código da anterior; a `solucao` da última equivale ao exercício completo.
- Conceito novo ou difícil ganha uma etapa só de blocos (`quiz` ou `ordenar`, que concluem a etapa) antes de pedir código.
- Varie os blocos; não repita o mesmo tipo em duas etapas seguidas sem motivo.
- Em etapas com laço, condição ou variável que muda, convide o aluno a usar **Passo a passo** e o painel de variáveis (e use `paradas` quando ajudar).

## Como o tutor fala

- PT-BR correto e acentuado, frases curtas, tom de colega mais experiente. Até 3 frases por `fala`.
- Use os nomes reais das variáveis, funções e IDs do exercício.
- Sem elogio vazio, sem ironia e sem culpar o aluno.
- `vitoria` explica o que foi aprendido, não só "parabéns".
- `erro` diz o que foi feito, o que apareceu (`{recebido}`) e onde olhar.
- `dicas` vão da ideia ao código; a última quase entrega a linha.

## Verificação antes de entregar

1. **Verificação de formato:** garanta que o JSON é válido, tem `versao: 1`, `html` não vazio, IDs únicos, `paradas` válidas e todas as verificações com `objetivo` existente e `erro` preenchido.
2. **Solução vs. código inicial:** simule mentalmente (ou rode com `conferir.mjs` / `?conferir` se tiver acesso ao repositório) para confirmar que:
   - a `solucao` de cada etapa passa em **todos** os objetivos da etapa;
   - o código de partida **não** passa sozinho em todos os objetivos obrigatórios;
   - nenhuma `ajuda` (sem `seErro`) dispara contra a `solucao`;
   - cada `ajuda` dispara com o erro típico que descreve.
3. **Verificação de comportamentos:** prefira conferir o comportamento na página (`roteiro`) em vez de travar o aluno com `padrao` rígido. Teste também casos negativos (ex.: clique antes da hora, campo vazio, valor limite) e mais de um valor quando possível.
4. **Remoção de dependências:** confirme que o `"html"` não depende de arquivos locais inexistentes (`style.css`, `script.js` locais) e que o JSON funciona sozinho ao ser colado ou enviado no Tutor JS.

## Saída esperada

- Se você **não** tiver acesso para gravar arquivos (ex.: chat comum): devolva **apenas o JSON completo** em um único bloco ```` ```json ```` seguido de um resumo curto para o professor (etapas criadas, o que foi validado e o que ainda deve ser testado no navegador com `?conferir`).
- Se você **tiver** acesso aos arquivos: salve o `tutor.json` no local pedido, execute `conferir.mjs` se disponível e entregue um relatório breve com:
  - etapas criadas e o que cada uma ensina;
  - o que foi conferido e o que ficou pendente;
  - suposições sobre o que a turma já sabe (principalmente se o exercício veio de PDF, link ou texto curto).
