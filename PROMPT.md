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
- `html`: **obrigatório no modo autônomo** — documento HTML completo da página do exercício (pode omitir `<script>` e `<link>` de CSS local, pois o CSS vai no campo `css` e os scripts originais são ignorados pelo motor). **Nunca coloque `onclick="..."` nem JS inline nos elementos do HTML.** Para testar funções puras, use `verifica: "expressao"` no `roteiro`; para eventos de botão/formulário, deixe o aluno conectar com `addEventListener`.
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
- `objetivos`: lista de `{ id, texto, padrao?, erro?, extra? }`. **Regra estrita — OU um OU outro (nunca os dois):**
  - **Conferido no código:** tem `padrao` (regex com barras duplas no JSON, ex.: `\\s`, `\\(`). **Não** pode aparecer no `roteiro` e **não** precisa de `erro`.
  - **Conferido na página/expressão:** **não** tem `padrao`, precisa de uma ou mais entradas no `roteiro` com `objetivo: id`, e precisa de `erro` **dentro do próprio objeto em `objetivos`** (pode usar `{recebido}`) — **nunca** coloque `erro` dentro do `roteiro`.
- `entradas`: opcional — lista de respostas (textos, números, booleanos ou `null`) consumidas em ordem por `prompt()` e `confirm()` durante o teste automático (ex.: `["Ana", "8"]`)
- `roteiro`:
  - Ações (`acao`): `clicar` (`alvo`, `vezes?`), `digitar` (`alvo`, `texto`), `escolher` (`alvo`, `valor`), `tecla` (`alvo`, `tecla`), `esperar` (`ms` até 3000), `responder` (`valor` ou `valores` para enfileirar respostas de `prompt`/`confirm` antes de clicar)
  - Verificações (`verifica`, sempre com `objetivo` e `igual` ou `contem`, exceto `existe`/`visivel` em que `igual` é opcional): `texto`, `valor`, `quantidade`, `existe`, `visivel`, `classe`, `expressao`, `alerta` (verifica o texto enviado para `alert()`; `indice` opcional, sem `indice` olha o último alerta)

Exemplo válido de `objetivos` + `roteiro` (observe: quem tem `padrao` não aparece no `roteiro`, e `erro` fica apenas em `objetivos`):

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
- `paradas`: opcional — lista de trechos de código existentes em `inicio`/código atual para já virem com ponto de parada
- `ajudas`: lista de `{ seCodigo?, seFalta?, seErro?, fala }` (pelo menos uma condição)
- `dicas`: obrigatório em etapas com objetivos (da mais leve à mais direta)
- `solucao`: obrigatório em etapas com objetivos (código completo ao fim da etapa)

> **Atenção:**
> - `correta` começa em `0`. `linha` e `indice` (de linha) em animações começam em `1`.
> - Em textos (`fala`, `texto`, `dicas`, `vitoria`, `erro`), `` `código` `` vira código inline e `**palavra**` vira destaque. HTML não é interpretado nesses textos.
> - No JSON, toda barra invertida de regex precisa ser dupla (`\\s`, `\\b`, `\\(`, `\\)`).

### Erros que fazem o JSON ser rejeitado (nunca cometa)

1. **Misturar `padrao` e `roteiro` no mesmo objetivo:** se um `id` tem `padrao`, ele **não** pode ser citado em nenhum passo de `roteiro`.
2. **Colocar `"erro"` dentro do `roteiro`:** o campo `"erro"` fica sempre no objeto dentro de `"objetivos"`.
3. **Misturar blocos de lição com código:** `animacao`, `ordenar`, `quiz` e `experimento` **nunca** podem estar em uma etapa que tem `objetivos`.
4. **Etapa sem `objetivos` sem bloco que conclui:** toda etapa standalone (sem código) precisa ter ao menos um `quiz` ou `ordenar`.
5. **Colocar `onclick="..."` ou lógica pronta no `"html"`:** isso quebra a conexão com o código do aluno e faz o código de partida passar sozinho.
6. **Colocar em `paradas` um trecho que não exista** no código de partida daquela etapa.

## Limites do ambiente de execução

O código do aluno roda em um `iframe` isolado (`sandbox="allow-scripts allow-modals"`):
- Apenas JavaScript de navegador em **arquivo único**, sem `import`/`export`.
- `fetch`, PHP e banco de dados não funcionam.
- `alert`, `confirm` e `prompt` **funcionam**: durante o teste automático são simulados com `entradas` / `acao: "responder"` e conferidos com `verifica: "alerta"`; quando o aluno testa livremente ou usa *Passo a passo*, abrem normalmente no navegador.
- `localStorage` começa vazio a cada execução.
- A gravação do passo a passo guarda até **1.500 passos** por vez; laços infinitos são interrompidos em ~3 segundos.
- Funções de seta curtas sem chaves (`x => x * 2`) contam como um passo só.

## Diretrizes didáticas (obrigatórias)

Um bom `tutor.json` não é apenas tecnicamente válido: ele conduz o aluno sem sobrecarga cognitiva, separando **entender o conceito** de **aplicar no exercício**.

### 1. Separe conceito de prática (regra principal)
- **Etapa de conceito (standalone, sem `objetivos`):** sempre que introduzir um conceito novo ou uma armadilha clássica (DOM, eventos, escopo de variável, `if`, laços, arrays), crie **uma etapa própria só com blocos** (sem editor ao lado).
  - Combine um bloco demonstrativo (`animacao` ou `experimento`) com um bloco que exige ação do aluno (`quiz` ou `ordenar`, que conclui a etapa) — ou use um `ordenar` direto quando o conceito for curto.
  - Aqui **é ótimo usar um exemplo análogo** (ex.: trocar um `#titulo`, clicar numa `#campainha`, um contador mínimo) para ensinar o padrão sem entregar a cola pronta do exercício.
- **Etapa de prática (com `objetivos`):** o editor e a página do exercício estão abertos — mantenha o painel lateral **limpo e 100% conectado ao exercício**.
  - **Nunca misture** `animacao`, `ordenar`, `quiz` ou `experimento` de outro exemplo dentro de uma etapa com código: dois códigos diferentes na mesma tela confundem o aluno e geram excesso de informação.
  - Em etapas com código, use no máximo um bloco leve de apoio **do próprio exercício**: um `info` recolhível (ex.: resumo do HTML/IDs ou convite ao *Passo a passo*) e/ou uma `aposta` curta sobre o comportamento que o aluno está prestes a construir.
- **Ritmo Conceito → Prática:** alterne *etapa curta de conceito (sem código)* → *etapa de prática no exercício (com código)*. Se a etapa seguinte apenas combina conceitos já vistos, vá direto para o código.

### 2. Controle a carga cognitiva
- **Uma ideia nova por etapa.** Se precisar dizer "e também", divida em duas etapas.
- De **3 a 8 etapas** no total (contando etapas de conceito e de prática); cada etapa com código pede apenas **1 a 5 linhas novas** e **2 a 4 objetivos obrigatórios** (mais 0 ou 1 `extra: true` opcional).
- **Vitória rápida no início:** a primeira etapa de prática deve dar resultado visível com pouquíssimas linhas. A última etapa junta tudo com menos orientação.
- **HTML sempre à mão:** na primeira etapa com código (e sempre que novos elementos entrarem em cena), inclua um bloco `info` recolhível com os IDs/classes reais que o aluno vai precisar, para ninguém ter que adivinhar seletores.
- **Progresso contínuo:** cada etapa com código continua o código da anterior; a `solucao` da última etapa equivale ao exercício completo.
- **Variedade sem excesso:** varie os tipos de bloco ao longo do tutorial e evite repetir o mesmo tipo em duas etapas seguidas sem motivo.
- **Passo a passo com propósito:** em etapas com estado que muda (`let`, `if`, laços), use `paradas` em um trecho que já exista no código de partida e convide o aluno (em um bloco `info` curto) a usar **Passo a passo** e observar o painel **Variáveis**.

### 3. Feedback diagnóstico e escada de dicas
- **PT-BR natural e direto:** acentuação correta, frases curtas, tom de colega mais experiente. Até **3 frases por `fala`**.
- **Sem jargão solto:** todo termo técnico novo precisa aparecer explicado/demonstrado antes de ser cobrado.
- **Nomes reais na prática:** nas etapas com código, `fala`, `objetivos`, `dicas`, `ajudas` e `erro` devem usar os nomes reais das variáveis, funções e IDs do exercício.
- **Erros úteis (`erro` e `ajudas`):** antecipe de 2 a 4 enganos típicos de iniciantes naquela etapa (ex.: esquecer `.textContent`, usar `=` no `if`, declarar `let` dentro do evento, errar maiúsculas/minúsculas). O `erro` deve dizer o que foi feito, o que apareceu (`{recebido}`) e onde olhar — sem culpar o aluno e sem ironia.
- **Escada de 3 `dicas`:**
  1. **Conceitual:** lembra a ideia ou onde mexer;
  2. **Estrutural:** mostra o formato/sintaxe sem entregar pronta;
  3. **Quase-solução:** indica praticamente a linha exata a escrever.
- **`vitoria` que consolida:** explique em 1–2 frases o que o aluno acabou de aprender, não apenas "parabéns".

## Verificação antes de entregar

1. **Verificação de formato:** garanta que o JSON é válido, tem `versao: 1`, `html` não vazio e **sem `onclick` ou JS inline**, IDs únicos, **nenhum objetivo mistura `padrao` com `roteiro`**, todo `"erro"` está dentro de `objetivos` (nunca em `roteiro`), `paradas` válidas (apenas trechos já presentes no código de partida da etapa) e todas as verificações com `objetivo` existente e `erro` preenchido.
2. **Verificação didática:** confira que:
   - nenhuma etapa com `objetivos` mistura `animacao`, `ordenar`, `quiz` ou `experimento` desconexo do exercício;
   - toda etapa sem `objetivos` tem um `quiz` ou `ordenar` para poder ser concluída;
   - cada etapa com código tem foco único (1 a 5 linhas novas) e `dicas` em progressão clara;
   - o aluno tem acesso aos IDs/classes do HTML antes de precisar digitá-los.
3. **Solução vs. código inicial:** simule mentalmente (ou rode com `conferir.mjs` / `?conferir` se tiver acesso ao repositório) para confirmar que:
   - a `solucao` de cada etapa passa em **todos** os objetivos da etapa;
   - o código de partida **não** passa sozinho em todos os objetivos obrigatórios;
   - nenhuma `ajuda` (sem `seErro`) dispara contra a `solucao`;
   - cada `ajuda` dispara com o erro típico que descreve.
4. **Verificação de comportamentos:** prefira conferir o comportamento na página (`roteiro`) em vez de travar o aluno com `padrao` rígido. Teste também casos negativos (ex.: clique antes da hora, campo vazio, valor limite) e mais de um valor quando possível.
5. **Remoção de dependências:** confirme que o `"html"` não depende de arquivos locais inexistentes (`style.css`, `script.js` locais) e que o JSON funciona sozinho ao ser colado ou enviado no Tutor JS.

## Saída esperada

- Se você **não** tiver acesso para gravar arquivos (ex.: chat comum): devolva **apenas o JSON completo** em um único bloco ```` ```json ```` seguido de um resumo curto para o professor (etapas criadas, o que foi validado e o que ainda deve ser testado no navegador com `?conferir`).
- Se você **tiver** acesso aos arquivos: salve o `tutor.json` no local pedido, execute `conferir.mjs` se disponível e entregue um relatório breve com:
  - etapas criadas e o que cada uma ensina;
  - o que foi conferido e o que ficou pendente;
  - suposições sobre o que a turma já sabe (principalmente se o exercício veio de PDF, link ou texto curto).
