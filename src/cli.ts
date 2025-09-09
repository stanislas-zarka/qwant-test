import parseInput from './input.js';
import main from './main.js';
import type { Cmd } from './types.js';

const fileUrl = `file://${process.argv[1]}`;
if (import.meta.url === fileUrl) {
  const inputFile = process.argv[2] || 'input.txt';
  const { width, height, mowers: mowerInputs } = parseInput(inputFile);
  const mowers = mowerInputs.map(
    (m, i) => new main.Mower(i + 1, m.x, m.y, m.dir, m.commands as Cmd[]),
  );

  main.simulate(width, height, mowers).then((res) => {
    res.forEach((m) => console.log(`${m.x} ${m.y} ${m.dir}`));
  });
}
