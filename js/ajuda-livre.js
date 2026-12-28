import { dicaContextual } from './livre.js';

export const INSTRUCAO_AJUDA_LIVRE = 'Selecione um trecho ou clique numa linha do editor para eu explicar o que ela faz.';

export function criarAjudaLivre({ falar, agendar = setTimeout, cancelar = clearTimeout }) {
    let relogio;
    let dicaAtual = '';

    function interromper() {
        cancelar(relogio);
        relogio = undefined;
        dicaAtual = '';
    }

    function limpar() {
        const haviaDica = Boolean(dicaAtual);
        interromper();
        if (haviaDica) falar(INSTRUCAO_AJUDA_LIVRE);
    }

    function atualizar(contexto, linguagem) {
        cancelar(relogio);
        relogio = agendar(() => {
            relogio = undefined;
            const dica = dicaContextual(contexto, linguagem);
            if (!dica) {
                limpar();
                return;
            }
            const texto = `${dica.titulo}: ${dica.texto}`;
            if (texto === dicaAtual) return;
            falar(texto);
            dicaAtual = texto;
        }, 200);
    }

    return { atualizar, interromper, limpar };
}
