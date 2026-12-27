import { criar, criarBotao, escrever } from './texto.js';
import { extrairPrompt, montarLinksCompartilhamento, montarListaJson } from './carregador.js';
import { ehLista, validarEntrada } from './regras.js';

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
        criarPasso4({ falar, abrirDeTexto })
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
        '**O que funciona no tutor:** JavaScript (incluindo `alert`, `prompt`, `confirm` e `console.log`), **HTML** e **CSS** com prévia ao vivo no navegador.',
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
        'Envie ou cole um `tutor.json` único ou uma **lista de exercícios** (`tipo: "lista"`) para abrir como aluno ou conferir todas as soluções.',
        carregador
    );
}

/** Passo 4: compartilhar com os alunos via arquivo único da lista, link direto ou Moodle. */
function criarPasso4({ falar, abrirDeTexto }) {
    const opcoes = criarListaTexto([
        '**Arquivo único da lista (sem GitHub):** junte vários `tutor.json` em um único arquivo `.json` e anexe no Moodle ou Google Classroom para os alunos abrirem no Passo 3.',
        '**Link direto (`?json=`):** hospede o `tutor.json` (ou a lista) no GitHub / GitHub Pages e passe a URL no endereço. Links `github.com/.../blob/...` são convertidos automaticamente.',
        '**Moodle ou AVA (`iframe`):** acrescente `&embed=1` para ativar o modo embutido.'
    ]);

    const montador = criarMontadorLista({ falar, abrirDeTexto });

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
        'Depois de conferir que todas as etapas passam, empacote uma lista de exercícios ou gere o link de acesso.',
        opcoes,
        montador,
        gerador
    );
}

/** Constrói o montador interativo que empacota vários `tutor.json` em um único arquivo de lista. */
function criarMontadorLista({ falar, abrirDeTexto }) {
    const detalhes = criar('details', 'detalhe-passo');
    detalhes.append(criar('summary', '', 'Montar lista com vários arquivos tutor.json'));

    const container = criar('div', 'montador-lista');
    const exercicios = [];

    const campos = criar('div', 'campos-montador');
    const rotuloTitulo = criar('label', '', 'Título da lista');
    rotuloTitulo.htmlFor = 'titulo-lista';
    const campoTitulo = criar('input');
    campoTitulo.type = 'text';
    campoTitulo.id = 'titulo-lista';
    campoTitulo.placeholder = 'Lista 01 — DOM e Eventos';

    const rotuloDesc = criar('label', '', 'Descrição para os alunos (opcional)');
    rotuloDesc.htmlFor = 'descricao-lista';
    const campoDescricao = criar('input');
    campoDescricao.type = 'text';
    campoDescricao.id = 'descricao-lista';
    campoDescricao.placeholder = 'Resolva os exercícios na ordem.';

    campos.append(rotuloTitulo, campoTitulo, rotuloDesc, campoDescricao);

    const entradaMulti = criar('input');
    entradaMulti.type = 'file';
    entradaMulti.multiple = true;
    entradaMulti.accept = '.json,application/json';
    entradaMulti.className = 'so-leitor';
    entradaMulti.id = 'arquivos-lista';

    const acoesAdd = criar('div', 'acoes-passo');
    const botaoAdd = criarBotao('Adicionar arquivos .json', 'botao pequeno', () => entradaMulti.click());
    acoesAdd.append(entradaMulti, botaoAdd);

    const listaVisual = criar('ol', 'itens-montador');
    const feedback = criar('div', 'feedback-carregador');
    feedback.setAttribute('role', 'status');

    const acoesLista = criar('div', 'acoes-passo');
    const botaoBaixar = criarBotao('Baixar lista (.json)', 'botao principal pequeno', () => {
        executarAcaoLista(({ lista, nomeArquivo }) => {
            const blob = new Blob([JSON.stringify(lista, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = criar('a');
            link.href = url;
            link.download = nomeArquivo;
            document.body.append(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);
            feedback.replaceChildren(criar('p', 'retorno-passo', `Arquivo "${nomeArquivo}" baixado com ${lista.exercicios.length} exercício(s).`));
            falar(`Lista "${lista.titulo}" pronta! Agora é só enviar o arquivo ${nomeArquivo} para os alunos.`, 'feliz');
        });
    });
    const botaoTestar = criarBotao('Testar lista agora', 'botao pequeno', () => {
        executarAcaoLista(({ lista }) => abrirDeTexto(JSON.stringify(lista), { mostrarErro }));
    });
    const botaoConferir = criarBotao('Conferir soluções da lista', 'botao pequeno', () => {
        executarAcaoLista(({ lista }) => abrirDeTexto(JSON.stringify(lista), { conferir: true, mostrarErro }));
    });
    acoesLista.append(botaoBaixar, botaoTestar, botaoConferir);

    const mostrarErro = (mensagens, aviso = 'Confira os arquivos da lista:') => {
        feedback.replaceChildren(criar('p', 'erro-titulo', aviso));
        if (mensagens?.length) {
            const ul = criar('ul', 'problemas');
            mensagens.forEach(msg => ul.append(criar('li', '', msg)));
            feedback.append(ul);
        }
        falar(aviso, 'pensando');
    };

    const executarAcaoLista = callback => {
        feedback.replaceChildren();
        try {
            const pacote = montarListaJson({
                titulo: campoTitulo.value,
                descricao: campoDescricao.value,
                exercicios
            });
            callback(pacote);
        } catch (erro) {
            mostrarErro([], erro.message);
        }
    };

    const renderizarItens = () => {
        listaVisual.replaceChildren();
        const temItens = exercicios.length > 0;
        botaoBaixar.disabled = !temItens;
        botaoTestar.disabled = !temItens;
        botaoConferir.disabled = !temItens;

        if (!temItens) {
            listaVisual.append(criar('li', 'nota-passo', 'Nenhum exercício adicionado ainda.'));
            return;
        }

        exercicios.forEach((ex, i) => {
            const li = criar('li', 'item-montador');
            const info = criar('span', 'item-montador-info');
            info.append(
                criar('strong', '', `${i + 1}. ${ex.titulo}`),
                criar('span', 'nota-passo', ` (${ex.etapas.length} ${ex.etapas.length === 1 ? 'etapa' : 'etapas'})`)
            );
            const acoesItem = criar('div', 'item-montador-acoes');
            const subir = criarBotao('↑', 'botao pequeno discreto', () => {
                if (i === 0) return;
                [exercicios[i - 1], exercicios[i]] = [exercicios[i], exercicios[i - 1]];
                renderizarItens();
            });
            subir.disabled = i === 0;
            subir.setAttribute('aria-label', `Mover ${ex.titulo} para cima`);

            const descer = criarBotao('↓', 'botao pequeno discreto', () => {
                if (i === exercicios.length - 1) return;
                [exercicios[i], exercicios[i + 1]] = [exercicios[i + 1], exercicios[i]];
                renderizarItens();
            });
            descer.disabled = i === exercicios.length - 1;
            descer.setAttribute('aria-label', `Mover ${ex.titulo} para baixo`);

            const remover = criarBotao('Remover', 'botao pequeno discreto', () => {
                exercicios.splice(i, 1);
                renderizarItens();
            });
            acoesItem.append(subir, descer, remover);
            li.append(info, acoesItem);
            listaVisual.append(li);
        });
    };

    entradaMulti.addEventListener('change', async () => {
        const arquivos = [...(entradaMulti.files ?? [])];
        entradaMulti.value = '';
        if (!arquivos.length) return;
        feedback.replaceChildren();
        const erros = [];
        let adicionados = 0;

        for (const arquivo of arquivos) {
            try {
                const lido = JSON.parse(await arquivo.text());
                const problemas = validarEntrada(lido);
                if (problemas.length) {
                    erros.push(`${arquivo.name}: ${problemas[0]}`);
                    continue;
                }
                if (ehLista(lido)) {
                    const semHtml = lido.exercicios.find(ex => ex.linguagem !== 'html' && !(typeof ex.html === 'string' && ex.html.trim()));
                    if (semHtml) {
                        erros.push(`${arquivo.name}: o exercício "${semHtml.titulo}" precisa do campo "html" embutido.`);
                        continue;
                    }
                    exercicios.push(...lido.exercicios);
                    adicionados += lido.exercicios.length;
                } else {
                    if (lido.linguagem !== 'html' && !(typeof lido.html === 'string' && lido.html.trim())) {
                        erros.push(`${arquivo.name}: precisa do campo "html" embutido para funcionar dentro da lista.`);
                        continue;
                    }
                    exercicios.push(lido);
                    adicionados++;
                }
            } catch (erro) {
                erros.push(`${arquivo.name}: JSON inválido (${erro.message}).`);
            }
        }

        renderizarItens();
        if (erros.length) {
            mostrarErro(erros, adicionados ? `${adicionados} adicionado(s), mas alguns arquivos precisam de ajuste:` : 'Não consegui adicionar os arquivos:');
        } else if (adicionados) {
            feedback.append(criar('p', 'retorno-passo', `${adicionados} exercício(s) adicionado(s) à lista.`));
        }
    });

    renderizarItens();
    container.append(campos, acoesAdd, listaVisual, acoesLista, feedback);
    detalhes.append(container);
    return detalhes;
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
