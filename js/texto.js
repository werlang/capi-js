/**
 * Preenche um elemento com texto simples, `código` entre crases e **destaque**.
 * Usa nós de texto: nada que venha do JSON é interpretado como HTML.
 */
export function escrever(elemento, texto) {
    elemento.textContent = '';
    String(texto ?? '').split(/(`[^`]+`|\*\*[^*]+\*\*)/).forEach(function(parte) {
        if (/^`[^`]+`$/.test(parte)) {
            elemento.append(criar('code', '', parte.slice(1, -1)));
        } else if (/^\*\*[^*]+\*\*$/.test(parte)) {
            elemento.append(criar('strong', '', parte.slice(2, -2)));
        } else {
            elemento.append(parte);
        }
    });
    return elemento;
}

/** Cria um elemento já com classe e texto puro. */
export function criar(tag, classe = '', texto = '') {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto !== '') elemento.textContent = texto;
    return elemento;
}

/** Cria um botão já ligado à sua ação. */
export function criarBotao(texto, classe, aoClicar) {
    const botao = criar('button', classe, texto);
    botao.type = 'button';
    botao.addEventListener('click', aoClicar);
    return botao;
}
