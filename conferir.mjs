// Confere o formato de um tutor.json pelo terminal:
//   node conferir.mjs exemplos/placar/tutor.json
//   node conferir.mjs exemplos/placar
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { ehLista, validarEntrada } from './js/regras.js';

const alvo = process.argv[2];
if (!alvo) {
    console.error('Uso: node conferir.mjs <arquivo.json ou pasta-do-exercicio>');
    process.exit(1);
}

const ehArquivo = alvo.endsWith('.json');
const caminhoJson = ehArquivo ? alvo : join(alvo, 'tutor.json');
const pasta = ehArquivo ? dirname(alvo) : alvo;

const config = JSON.parse(await readFile(caminhoJson, 'utf8'));
const problemas = validarEntrada(config);

if (ehLista(config)) {
    (config.exercicios ?? []).forEach((exercicio, indice) => {
        if (exercicio?.linguagem !== 'html' && !(typeof exercicio?.html === 'string' && exercicio.html.trim())) {
            problemas.push(`Exercício ${indice + 1} (${exercicio?.titulo ?? 'sem título'}): precisa do campo "html" embutido para funcionar dentro da lista.`);
        }
    });
} else if (config.linguagem !== 'html' && !(typeof config.html === 'string' && config.html.trim())) {
    const arquivoPagina = join(pasta, config.pagina ?? 'index.html');
    if (!existsSync(arquivoPagina)) {
        problemas.push(`Não encontrei "html" no JSON nem o arquivo ${arquivoPagina}.`);
    }
}

problemas.forEach(problema => console.error(`- ${problema}`));
const dicaNavegador = ehArquivo
    ? 'Formato certo. Agora abra no navegador usando upload, área de transferência ou ?json=<URL>&conferir.'
    : `Formato certo. Agora abra ?exercicio=${alvo}&conferir para testar as soluções.`;
console.log(problemas.length ? `${problemas.length} problema(s) de formato.` : dicaNavegador);
process.exitCode = problemas.length ? 1 : 0;
