/** Pixel letters shared by the flat and 3D credits. */
const GLYPHS: Record<string, string> = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 11110 10001 10001 10001 11110', C: '01111 10000 10000 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', I: '111 010 010 010 010 010 111',
  M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 11001 11001 10101 10011 10011 10001', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110',
  T: '11111 00100 00100 00100 00100 00100 00100', V: '10001 10001 10001 10001 01010 01010 00100', Y: '10001 10001 01010 00100 00100 00100 00100', ' ': '000 000 000 000 000 000 000',
};
/** Lit cells of a line of text, with x centred on zero and y counting down from the top. */
export function cells(text: string): { x: number; y: number }[] {
  const glyphs = [...text.toUpperCase()].map((c) => (GLYPHS[c] ?? GLYPHS[' ']!).split(' '));
  const width = glyphs.reduce((n, g) => n + g[0]!.length + 1, -1), out: { x: number; y: number }[] = [];
  let left = -width / 2;
  for (const g of glyphs) {
    g.forEach((row, y) => [...row].forEach((on, i) => { if (on === '1') out.push({ x: left + i, y }); }));
    left += g[0]!.length + 1;
  }
  return out;
}
