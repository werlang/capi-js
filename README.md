# CapiJs

O **CapiJs** transforma um exercício de **JavaScript, HTML ou CSS** em um tutorial guiado no navegador. O aluno constrói a solução em etapas curtas, com explicações, quizzes, animações, feedback automático, prévia ao vivo (em HTML/CSS), console integrado, painel de variáveis, pontos de parada e execução passo a passo (em JS).

O sistema é 100% estático (HTML, CSS e JavaScript puro). Ele não precisa de servidor, banco de dados ou instalação no computador do laboratório — funciona direto no **GitHub Pages**.

---

## Como funciona

O motor é sempre o mesmo. Todo o conteúdo de um exercício fica em um único arquivo **`tutor.json`**, que traz:

- o `html` e o `css` da página do exercício;
- as `etapas`, com textos, blocos interativos (`info`, `quiz`, `aposta`, `animacao`, `ordenar`, `experimento`), exemplos de observação no depurador, dicas e soluções;
- os `objetivos` e o `roteiro` que o tutor executa para testar o código do aluno na página isolada.

Quando o aluno abre o tutorial:
1. O HTML e o CSS rodam em um `iframe` isolado (`sandbox="allow-scripts allow-modals"`).
2. O JavaScript original do exercício é ignorado — quem escreve o código é o aluno.
3. O progresso fica salvo no `localStorage` do navegador.

---

## Como gerar um `tutor.json`

A própria página inicial do CapiJs é dividida em três abas: **Conhecer** (apresentação didática do projeto), **Sou aluno** (`?aluno`: interface limpa para abrir exercícios/listas, exemplos prontos e guia para gerar o próprio `tutor.json` a partir de um exercício publicado pelo professor) e **Sou professor** (`?professor`: assistente guiado em 4 passos, botão para copiar o prompt, conferência direta por arquivo, montador de listas e gerador de link/`iframe` para a turma). O fluxo completo é:

1. Clique em **Copiar prompt para o agente** na página inicial (ou abra [`PROMPT.md`](PROMPT.md) e copie tudo abaixo da linha horizontal).
2. Cole em um agente de IA (ChatGPT, Claude, Gemini, Copilot etc.).
3. Envie o exercício de qualquer uma destas formas:
   - **Arquivo PDF** anexado na conversa;
   - **Link** para o exercício (repositório/arquivo no GitHub, página web, CodePen etc.);
   - **Texto ou código** colado direto no chat;
   - **Pasta local**, se o agente tiver acesso aos arquivos.
4. Peça ajustes se precisar (turma, nível, foco, número de etapas) e salve o arquivo gerado como `tutor.json`.

> Dica: o formato completo de todos os campos está em [`FORMATO.md`](FORMATO.md).

---

## Como abrir um tutorial ou lista de exercícios na página

Na tela inicial do CapiJs há quatro maneiras (todas funcionam tanto com um `tutor.json` único quanto com uma **lista de exercícios** `tipo: "lista"`):

> **Dica para professores (sem GitHub):** no *Passo 4* da página inicial há um **Montar lista com vários arquivos tutor.json**. Adicione os arquivos da aula, defina o título, confira todas as soluções e baixe um único arquivo `.json` para anexar no Moodle ou Google Classroom.

### 1. Enviar arquivo `.json`
Clique em **Enviar arquivo .json** (ou arraste o arquivo para a área pontilhada). O tutorial abre na hora.

### 2. Colar da área de transferência
Copie o conteúdo do `tutor.json` e clique em **Colar da área de transferência**.  
Se o navegador bloquear a leitura automática, o campo **Colar JSON manualmente** abre sozinho para você colar com `Ctrl+V` e clicar em **Abrir tutorial**.

### 3. Abrir por link externo (`?json=`)
Hospede o `tutor.json` em qualquer endereço público com CORS liberado (por exemplo, um repositório no GitHub ou GitHub Pages) e passe a URL na query string:

```text
https://SEU-USUARIO.github.io/capi-js/?json=https://SEU-USUARIO.github.io/meu-repo/exercicios/placar/tutor.json
```

Links de arquivo do GitHub (`https://github.com/.../blob/.../tutor.json`) são convertidos automaticamente para `raw.githubusercontent.com`.

> Também funciona com `?url=<url>` e, para pastas com `index.html` + `tutor.json` separados, com `?exercicio=<pasta-ou-url>`.

### 4. Usar os exemplos prontos
A tela inicial lista os exemplos já incluídos em `catalogo.json` (como o **Placar da gincana**).

---

## Como incorporar no Moodle (ou outro site) com `iframe`

Use `?json=<url-do-json>&embed=1`. O parâmetro `embed=1` ativa o modo embutido para deixar o aluno focado apenas no exercício:

```html
<iframe
  src="https://SEU-USUARIO.github.io/capi-js/?json=https://URL-DO-SEU-TUTOR-JSON&embed=1"
  width="100%"
  height="720"
  style="border: 0; border-radius: 12px;"
  title="CapiJs"
  loading="lazy">
</iframe>
```

> Dica: ao incorporar em um domínio diferente, alguns navegadores restringem o `localStorage` dentro do `iframe`. O tutor continua funcionando normalmente — apenas o progresso pode não ficar salvo entre recargas.

---

## Como conferir antes de levar para a aula

1. **Pelo navegador (recomendado):**
   - Com JSON colado: use o botão **Conferir soluções (professor)** em *Colar JSON manualmente*.
   - Com URL externa: acrescente `&conferir` ao endereço:
     ```text
     ?json=https://URL-DO-SEU-TUTOR-JSON&conferir
     ```
   O tutor roda a solução de cada etapa e avisa se alguma verificação falhar ou se o código inicial já resolver tudo sozinho.
2. **Pelo terminal (com Docker):**
   ```bash
   docker run --rm -v "$PWD:/app" -w /app node:24-alpine node conferir.mjs exemplos/placar/tutor.json
   ```

---

## Como rodar localmente (Docker)

Suba um servidor estático local com Docker Compose:

```bash
docker compose up
```

Depois abra `http://localhost:8080` (ou `http://localhost:8080/?exercicio=exemplos/placar`).
Para usar outra porta: `PORT=3000 docker compose up`.

---

## Como publicar no GitHub Pages

1. Suba este repositório para o GitHub.
2. Vá em **Settings → Pages**.
3. Em **Build and deployment**, escolha **Deploy from a branch**.
4. Selecione a branch principal (`main`) e a pasta `/ (root)`, depois clique em **Save**.

O arquivo `.nojekyll` já está incluído na raiz para que o GitHub Pages sirva todos os arquivos exatamente como estão.

---

## Limites e segurança

- O código do aluno é JavaScript de navegador em arquivo único, sem `import`/`export`.
- `fetch`, PHP e banco de dados não rodam no ambiente isolado.
- `alert`, `confirm` e `prompt` funcionam (simulados no teste automático com `entradas`/`responder`/`verifica: "alerta"` e nativos na interação livre, com limite de chamadas).
- `localStorage` dentro do exercício começa vazio a cada execução.
- As soluções ficam no `tutor.json` — use o CapiJs para aprender e praticar, não para provas formais.

## Testes (via Docker)

```bash
docker run --rm -v "$PWD:/app" -w /app node:24-alpine node --test testes/*.test.js
```

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE) para mais detalhes.
