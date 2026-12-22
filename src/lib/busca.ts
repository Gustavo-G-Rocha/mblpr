export const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

// As mais populosas no Censo 2022 (IBGE), em ordem. No empate elas vêm antes: sem isto, "mar" mostra cinco cidades e nenhuma é Maringá.
const GRANDES = ['Curitiba', 'Londrina', 'Maringá', 'Ponta Grossa', 'Cascavel', 'São José dos Pinhais', 'Foz do Iguaçu', 'Colombo', 'Guarapuava', 'Araucária', 'Toledo', 'Fazenda Rio Grande', 'Paranaguá', 'Campo Largo', 'Apucarana', 'Pinhais', 'Almirante Tamandaré', 'Arapongas', 'Piraquara', 'Sarandi', 'Umuarama', 'Cambé', 'Campo Mourão', 'Francisco Beltrão', 'Paranavaí', 'Pato Branco', 'Cianorte', 'Telêmaco Borba'];
const lugar = (nome: string) => GRANDES.indexOf(nome) + 1 || 99;

/** Cidades que começam com o termo primeiro; depois as que têm uma palavra começando com ele; por fim, as que só contêm. */
export function filtrarCidades<T extends { n: string }>(lista: T[], termo: string, limite = 6): T[] {
  const t = normalizar(termo);
  if (!t) return [];
  const notas: [number, T][] = [];
  for (const cidade of lista) {
    const nome = normalizar(cidade.n);
    const nota = nome === t ? 0 : nome.startsWith(t) ? 1 : nome.includes(` ${t}`) ? 2 : nome.includes(t) ? 3 : 9;
    if (nota < 9) notas.push([nota, cidade]);
  }
  return notas.sort((a, b) => a[0] - b[0] || lugar(a[1].n) - lugar(b[1].n) || a[1].n.localeCompare(b[1].n, 'pt-BR')).slice(0, limite).map(([, c]) => c);
}
