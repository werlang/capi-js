const placar = document.querySelector('.placar');
const pontosNaTela = document.querySelector('#pontos');
const aviso = document.querySelector('#aviso');
const btnPonto = document.querySelector('#btn-ponto');

// Fica fora do evento para lembrar o valor entre um clique e outro.
let pontos = 0;

pontosNaTela.textContent = pontos;
aviso.textContent = 'Valendo!';

btnPonto.addEventListener('click', function() {
    pontos = pontos + 1;
    pontosNaTela.textContent = pontos;

    // Quem chega a 5 pontos vence a gincana.
    if (pontos === 5) {
        aviso.textContent = 'Fim de jogo!';
        placar.classList.add('vitoria');
        btnPonto.disabled = true;
    }
});
