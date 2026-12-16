// Descrição da grade em texto, para leitores de tela.
// Função pura (não mexe no DOM), por isso pode ser testada com Vitest.

/**
 * Ex.: "Linha 1: 2, vazio, vazio, 4. Linha 2: ..."
 * @param {number[][]} grid
 */
export function describeGrid(grid) {
  return grid
    .map((row, index) => {
      const cells = row.map((value) => (value === 0 ? 'vazio' : String(value)));
      return `Linha ${index + 1}: ${cells.join(', ')}.`;
    })
    .join(' ');
}
