import { criar, criarBotao, escrever } from './texto.js';
import { extrairPrompt, montarLinksCompartilhamento } from './carregador.js';

const MODELO_PEDIDO = 'Turma de 1º semestre, 1h30 de aula. Já viram querySelector e textContent; o foco hoje é eventos e if. Quero de 4 a 6 etapas curtas, separando explicação de prática. Segue o exercício:';

/**
 * Monta a tela inicial do Tutor JS voltada para o professor:
 * guia didático em 4 passos para preparar exercícios e gerar o `tutor.json` com IA,
 * área de teste/conferência de arquivos JSON e catálogo de exemplos prontos.
 *
 * @param {{
 *   conteudo: HTMLElement,
 *   falar: (texto: string, humor?: string) => void,
 *   abrirDeTexto: (texto: string, opcoes: { conferir?: boolean, mostrarErro: (lista: string[], aviso?: string) => void }) => Promise<void>,
 *   buscarTexto: (url: string) => Promise<string>
 * }} opcoes
 */
export async function montarInicio({ conteudo, falar, abrirDeTexto, buscarTexto }) {
    falar('Oi! Aqui você prepara seus exercícios para virar um tutorial guiado com IA — ou já abre um `tutor.json` pronto para testar.');

    const guia = criar('section', 'guia-professor');
    const passos = criar('ol', 'passos-professor');

    passos.append(
        criarPasso1(),
        criarPasso2({ falar, buscarTexto }),
        criarPasso3({ falar, abrirDeTexto }),
        criarPasso4({ falar })
    );

    guia.append(passos);
    conteudo.append(guia);

    await montarCatalogo(conteudo);
}

/** Cria a estrutura visual padrão de um passo numerado do guia. */
function criarPasso(numero, titulo, resumo, ...elementos) {
    const item = criar('li', 'passo-professor');
    const cabecalho = criar('div', 'passo-topo');
    cabecalho.append(
        criar('span', 'passo-numero', String(numero)),
        criar('h3', '', titulo)
    );
    const corpo = criar('div', 'passo-corpo');
    corpo.append(escrever(criar('p', 'passo-resumo'), resumo), ...elementos);
    item.append(cabecalho, corpo);
    return item;
}

/** Cria uma lista com itens formatados via `escrever()`. */
function criarListaTexto(itens) {
    const lista = criar('ul', 'lista-guia');
    itens.forEach(texto => lista.append(escrever(criar('li'), texto)));
    return lista;
}

/** Copia texto para a área de transferência; retorna `true` se conseguiu. */
async function copiarTexto(texto) {
    try {
        if (!navigator.clipboard?.writeText) return false;
        await navigator.clipboard.writeText(texto);
        return true;
    } catch {
        return false;
    }
}

/** Passo 1: como preparar o exercício antes de enviar ao agente. */
function criarPasso1() {
    const lista = criarListaTexto([
        '**O que você pode enviar:** PDF do enunciado, link (GitHub, CodePen ou página web), texto/código colado ou pasta com HTML, CSS e JS.',
        '**O que funciona no tutor:** JavaScript de navegador em arquivo único (DOM, eventos, condições, laços, arrays, formulários e também `alert`, `prompt` e `confirm`).',
        '**O que simplificar antes:** `fetch`, PHP, banco de dados e `import`/`export` não rodam no ambiente isolado.',
        '**Conte o contexto da turma:** semestre, tempo de aula, o que os alunos já sabem e o foco principal do exercício.'
    ]);
    return criarPasso(
        1,
        'Prepare o exercício',
        'Escolha uma atividade de JavaScript de navegador e separe o enunciado com o contexto da turma.',
        lista
    );
}

/** Passo 2: copiar o PROMPT.md e enviar ao agente de IA. */
function criarPasso2({ falar, buscarTexto }) {
    const acoes = criar('div', 'acoes-passo');
    const retorno = criar('p', 'retorno-passo');
    retorno.setAttribute('role', 'status');

    // Fallback caso a Clipboard API esteja bloqueada ou o professor queira revisar o texto antes de copiar.
    const detalhesPrompt = criar('details', 'detalhe-passo');
    detalhesPrompt.hidden = true;
    detalhesPrompt.append(criar('summary', '', 'Copiar prompt manualmente'));
    const campoPrompt = criar('textarea');
    campoPrompt.readOnly = true;
    campoPrompt.rows = 8;
    campoPrompt.setAttribute('aria-label', 'Texto completo do prompt para o agente');
    detalhesPrompt.append(campoPrompt);

    let promptCarregado = '';
    const botaoCopiar = criarBotao('Copiar prompt para o agente', 'botao principal', async () => {
        retorno.textContent = '';
        try {
            if (!promptCarregado) {
                const bruto = await buscarTexto('PROMPT.md');
                promptCarregado = extrairPrompt(bruto);
            }
            if (!promptCarregado) throw new Error('O arquivo PROMPT.md está vazio.');
            const copiou = await copiarTexto(promptCarregado);
            if (copiou) {
                retorno.textContent = 'Prompt copiado! Cole no seu agente de IA junto com o exercício.';
                falar('Prompt copiado! Agora cole no seu agente de IA junto com o exercício e o contexto da turma.', 'feliz');
            } else {
                campoPrompt.value = promptCarregado;
                detalhesPrompt.hidden = false;
                detalhesPrompt.open = true;
                campoPrompt.focus();
                campoPrompt.select();
                retorno.textContent = 'Selecione e copie com Ctrl+C (ou Cmd+C) no campo abaixo.';
                falar('Não consegui copiar direto. Deixei o prompt selecionado ali embaixo para você copiar.', 'pensando');
            }
        } catch (erro) {
            retorno.textContent = `Não consegui carregar PROMPT.md (${erro.message}).`;
            falar('Não consegui abrir o PROMPT.md agora. Você pode abrir o arquivo pelo link ao lado.', 'pensando');
        }
    });

    const linkPrompt = criar('a', 'botao pequeno', 'Ver PROMPT.md');
    linkPrompt.href = 'PROMPT.md';
    linkPrompt.target = '_blank';
    linkPrompt.rel = 'noopener';

    const linkFormato = criar('a', 'botao pequeno discreto', 'Ver FORMATO.md');
    linkFormato.href = 'FORMATO.md';
    linkFormato.target = '_blank';
    linkFormato.rel = 'noopener';

    acoes.append(botaoCopiar, linkPrompt, linkFormato);

    const exemploMensagem = criar('details', 'detalhe-passo');
    exemploMensagem.append(criar('summary', '', 'Exemplo de mensagem para enviar junto'));
    const textoModelo = escrever(criar('p', 'modelo-pedido'), MODELO_PEDIDO);
    const botaoCopiarModelo = criarBotao('Copiar exemplo', 'botao pequeno', async () => {
        const copiou = await copiarTexto(MODELO_PEDIDO);
        retorno.textContent = copiou ? 'Exemplo de mensagem copiado!' : 'Copie o texto selecionado acima.';
    });
    exemploMensagem.append(textoModelo, botaoCopiarModelo);

    return criarPasso(
        2,
        'Gere o tutor.json com um agente de IA',
        'Copie o prompt pronto do Tutor JS e cole no ChatGPT, Claude, Gemini ou Copilot junto com o exercício.',
        acoes,
        retorno,
        detalhesPrompt,
        exemploMensagem
    );
}

/** Passo 3: abrir, testar e conferir o tutor.json gerado. */
function criarPasso3({ falar, abrirDeTexto }) {
    const carregador = criar('div', 'carregador');
    const feedback = criar('div', 'feedback-carregador');
    feedback.setAttribute('role', 'status');

    const mostrarErro = (lista, aviso = 'Não consegui abrir esse JSON:') => {
        feedback.replaceChildren();
        feedback.append(criar('p', 'erro-titulo', aviso));
        if (lista?.length) {
            const ul = criar('ul', 'problemas');
            lista.forEach(item => ul.append(criar('li', '', item)));
            feedback.append(ul);
        }
        falar(aviso, 'pensando');
    };

    const entradaArquivo = criar('input');
    entradaArquivo.type = 'file';
    entradaArquivo.accept = '.json,application/json';
    entradaArquivo.className = 'so-leitor';
    entradaArquivo.id = 'arquivo-json';

    const zonaArquivo = criar('div', 'zona-arquivo');
    const textoZona = criar('p', '', 'Arraste um arquivo tutor.json aqui ou use os botões abaixo.');
    const botoesAcao = criar('div', 'acoes-carregador');
    const botaoUpload = criarBotao('Enviar arquivo .json', 'botao principal', () => entradaArquivo.click());
    const botaoColar = criarBotao('Colar da área de transferência', 'botao', async () => {
        feedback.replaceChildren();
        try {
            if (!navigator.clipboard?.readText) throw new Error('API indisponível');
            const texto = await navigator.clipboard.readText();
            if (!texto.trim()) {
                areaColar.open = true;
                campoJson.focus();
                mostrarErro([], 'A área de transferência está vazia. Cole o JSON no campo abaixo.');
                return;
            }
            campoJson.value = texto;
            await abrirDeTexto(texto, { mostrarErro });
        } catch {
            areaColar.open = true;
            campoJson.focus();
            mostrarErro([], 'Não foi possível ler a área de transferência automaticamente. Cole com Ctrl+V no campo abaixo.');
        }
    });

    botoesAcao.append(botaoUpload, botaoColar);
    zonaArquivo.append(entradaArquivo, textoZona, botoesAcao);

    const lerArquivo = async arquivo => {
        if (!arquivo) return;
        feedback.replaceChildren();
        try {
            const texto = await arquivo.text();
            await abrirDeTexto(texto, { mostrarErro });
        } catch {
            mostrarErro(['Não consegui ler o arquivo selecionado.']);
        }
    };

    entradaArquivo.addEventListener('change', () => {
        lerArquivo(entradaArquivo.files?.[0]);
        entradaArquivo.value = '';
    });
    zonaArquivo.addEventListener('dragover', evento => {
        evento.preventDefault();
        zonaArquivo.classList.add('arrastando');
    });
    zonaArquivo.addEventListener('dragleave', () => zonaArquivo.classList.remove('arrastando'));
    zonaArquivo.addEventListener('drop', evento => {
        evento.preventDefault();
        zonaArquivo.classList.remove('arrastando');
        lerArquivo(evento.dataTransfer?.files?.[0]);
    });

    const areaColar = criar('details', 'colar-json');
    areaColar.append(criar('summary', '', 'Colar JSON manualmente ou conferir soluções'));
    const campoJson = criar('textarea');
    campoJson.rows = 8;
    campoJson.placeholder = '{\n    "versao": 1,\n    "titulo": "Meu exercício",\n    "html": "...",\n    ...\n}';
    campoJson.setAttribute('aria-label', 'Conteúdo JSON do tutorial');
    const botoesColar = criar('div', 'acoes-carregador');
    const abrirManual = criarBotao('Abrir tutorial', 'botao principal', () => abrirDeTexto(campoJson.value, { mostrarErro }));
    const conferirManual = criarBotao('Conferir soluções (professor)', 'botao', () => abrirDeTexto(campoJson.value, { conferir: true, mostrarErro }));
    botoesColar.append(abrirManual, conferirManual);
    areaColar.append(campoJson, botoesColar);

    const notaConferencia = escrever(
        criar('p', 'nota-passo'),
        'Dica: use **Conferir soluções (professor)** para rodar automaticamente todas as etapas e validar o JSON antes da aula.'
    );

    carregador.append(zonaArquivo, areaColar, feedback, notaConferencia);

    return criarPasso(
        3,
        'Teste e confira o JSON aqui',
        'Assim que o agente devolver o `tutor.json`, envie o arquivo ou cole abaixo para abrir como aluno ou conferir todas as soluções.',
        carregador
    );
}

/** Passo 4: compartilhar com os alunos via link direto, Moodle (iframe) ou arquivo. */
function criarPasso4({ falar }) {
    const opcoes = criarListaTexto([
        '**Link direto (`?json=`):** hospede o `tutor.json` no GitHub (ou GitHub Pages) e passe a URL no endereço. Links `github.com/.../blob/...` são convertidos automaticamente.',
        '**Moodle ou AVA (`iframe`):** acrescente `&embed=1` para esconder o botão **Trocar JSON**.',
        '**Sem hospedar nada:** envie o arquivo `.json` para os alunos abrirem aqui no Passo 3.'
    ]);

    const gerador = criar('details', 'detalhe-passo');
    gerador.append(criar('summary', '', 'Montar link para a turma e código do Moodle'));

    const formulario = criar('form', 'gerador-link');
    const rotulo = criar('label', '', 'URL pública do seu tutor.json');
    rotulo.htmlFor = 'url-compartilhar';
    const linhaEntrada = criar('div', 'gerador-entrada');
    const entrada = criar('input');
    entrada.type = 'url';
    entrada.id = 'url-compartilhar';
    entrada.placeholder = 'https://github.com/usuario/repo/blob/main/tutor.json';
    const botaoGerar = criar('button', 'botao principal pequeno', 'Gerar links');
    botaoGerar.type = 'submit';
    linhaEntrada.append(entrada, botaoGerar);

    const saida = criar('div', 'gerador-saida');
    saida.setAttribute('role', 'status');

    formulario.addEventListener('submit', evento => {
        evento.preventDefault();
        saida.replaceChildren();
        try {
            const links = montarLinksCompartilhamento(entrada.value, location.href);
            saida.append(
                criarCaixaLink('Link para os alunos', links.linkAluno, { abrir: true }),
                criarCaixaLink('Link de conferência (professor)', links.linkConferir, { abrir: true }),
                criarCaixaLink('Código iframe para Moodle', links.codigoIframe, { bloco: true })
            );
            falar('Pronto! Copie o link para a turma ou o código do Moodle logo abaixo.', 'feliz');
        } catch (erro) {
            saida.append(criar('p', 'erro-titulo', erro.message));
            falar('Confira se a URL começa com https:// e aponta para o arquivo tutor.json.', 'pensando');
        }
    });

    formulario.append(rotulo, linhaEntrada, saida);
    gerador.append(formulario);

    return criarPasso(
        4,
        'Compartilhe com a turma',
        'Depois de conferir que todas as etapas passam, escolha como entregar o exercício aos alunos.',
        opcoes,
        gerador
    );
}

/** Cria um campo de saída pronto para copiar (link ou código iframe). */
function criarCaixaLink(titulo, valor, { abrir = false, bloco = false } = {}) {
    const caixa = criar('div', 'caixa-link');
    const topo = criar('div', 'caixa-link-topo');
    const acoes = criar('div', 'caixa-link-acoes');
    const aviso = criar('span', 'retorno-passo');

    const copiar = criarBotao('Copiar', 'botao pequeno', async () => {
        const ok = await copiarTexto(valor);
        aviso.textContent = ok ? 'Copiado!' : 'Selecione e copie.';
    });
    acoes.append(aviso, copiar);

    if (abrir) {
        const link = criar('a', 'botao pequeno discreto', 'Abrir');
        link.href = valor;
        link.target = '_blank';
        link.rel = 'noopener';
        acoes.append(link);
    }

    topo.append(criar('strong', '', titulo), acoes);
    const campo = criar(bloco ? 'textarea' : 'input');
    campo.readOnly = true;
    campo.value = valor;
    campo.setAttribute('aria-label', titulo);
    if (bloco) campo.rows = 5;
    campo.addEventListener('focus', () => campo.select());

    caixa.append(topo, campo);
    return caixa;
}

/** Carrega e exibe os exemplos prontos definidos em `catalogo.json`. */
async function montarCatalogo(conteudo) {
    try {
        const resposta = await fetch('catalogo.json', { cache: 'no-store' });
        if (!resposta.ok) return;
        const catalogo = await resposta.json();
        if (!Array.isArray(catalogo) || !catalogo.length) return;
        const secaoExemplos = criar('section', 'exemplos-prontos');
        const lista = criar('ol', 'lista-etapas');
        catalogo.forEach(function({ pasta, titulo, assunto }) {
            const item = criar('li');
            const link = criar('a', 'etapa');
            link.href = `?exercicio=${encodeURIComponent(pasta).replaceAll('%2F', '/')}`;
            link.append(criar('span', 'marca', '▸'), criar('strong', '', titulo), criar('span', 'aprende', assunto));
            item.append(link);
            lista.append(item);
        });
        secaoExemplos.append(
            criar('h3', '', 'Exemplos prontos'),
            criar('p', 'nota-passo', 'Quer ver como fica pronto antes de criar o seu? Abra um exemplo abaixo.'),
            lista
        );
        conteudo.append(secaoExemplos);
    } catch {
        // Sem catálogo disponível, o guia e o carregador continuam funcionando.
    }
}
