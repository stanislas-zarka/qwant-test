import { parentPort } from 'node:worker_threads';
import { Cmd, Dir, Position } from './types.js';

const leftTurn: Record<Dir, Dir> = { N: 'W', W: 'S', S: 'E', E: 'N' };
const rightTurn: Record<Dir, Dir> = { N: 'E', E: 'S', S: 'W', W: 'N' };
const forward: Record<Dir, [number, number]> = { N: [0, 1], E: [1, 0], S: [0, -1], W: [-1, 0] };

function gridIndex(x: number, y: number, width: number): number {
  return y * width + x;
}

parentPort?.on(
  'message',
  (data: {
    id: number;
    pos: Position;
    dir: Dir;
    cmd: Cmd | null;
    width: number;
    height: number;
    grid: Int32Array;
  }) => {
    if (!data.cmd) {
      parentPort?.postMessage({ id: data.id, intended: null, moved: false });
      return;
    }

    let newDir = data.dir;
    let intended: Position | null = null;
    let moved = false;

    if (data.cmd === 'L') newDir = leftTurn[data.dir];
    else if (data.cmd === 'R') newDir = rightTurn[data.dir];
    else if (data.cmd === 'F') {
      const [dx, dy] = forward[data.dir];
      const x = data.pos.x + dx;
      const y = data.pos.y + dy;
      // Check grid boundaries
      if (x >= 0 && x < data.width && y >= 0 && y < data.height) {
        const idx = gridIndex(x, y, data.width);
        // Try to atomically claim the cell
        if (Atomics.compareExchange(data.grid, idx, -1, data.id) === -1) {
          intended = { x, y };
          moved = true;
        }
      }
    }

    parentPort?.postMessage({ id: data.id, intended, newDir, moved });
  },
);
