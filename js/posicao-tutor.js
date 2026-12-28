export function posicionarTutor({ tutor, fala, rolagem, areaCodigo, modoLivre, telaEstreita }) {
    const juntoAoEditor = modoLivre && telaEstreita;
    const destino = juntoAoEditor ? areaCodigo : rolagem;
    if (tutor.parentElement !== destino) destino.prepend(tutor);
    if (juntoAoEditor) fala.setAttribute('tabindex', '0');
    else fala.removeAttribute('tabindex');
}
