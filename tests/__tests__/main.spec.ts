// @ts-ignore: TypeScript cannot resolve .js imports in ESM projects, but this is correct for Node.js ESM
import type {Cmd, Dir, Position} from '../src/types.js';
// @ts-ignore: TypeScript cannot resolve .js imports in ESM projects, but this is correct for Node.js ESM
import main from '../src/main.js';

// Simulate a shared grid for the mock (like the real implementation)
function createMockGrid(width: number, height: number): number[] {
  return Array(width * height).fill(-1);
}
function gridIndex(x: number, y: number, width: number): number {
  return y * width + x;
}

interface MockWorkerResult {
  id: number;
  intended: Position | null;
  newDir: Dir;
  moved: boolean;
}

class MockWorker {
  static grid: number[];
  static width: number;
  onMessage: ((data: MockWorkerResult) => void) | null = null;

  constructor() {}

  on(event: string, cb: (result: MockWorkerResult) => void) {
    this.onMessage = cb;
  }
  postMessage(data: {
    id: number;
    pos: Position;
    dir: Dir;
    cmd: Cmd | null;
    width: number;
    height: number;
    grid: number[];
  }) {
    let newDir: Dir = data.dir;
    let intended: Position | null = null;
    let moved = false;
    if (data.cmd === 'L')
      newDir = ({ N: 'W', W: 'S', S: 'E', E: 'N' } as Record<Dir, Dir>)[data.dir];
    else if (data.cmd === 'R')
      newDir = ({ N: 'E', E: 'S', S: 'W', W: 'N' } as Record<Dir, Dir>)[data.dir];
    else if (data.cmd === 'F') {
      const forward: Record<Dir, [number, number]> = {
        N: [0, 1],
        E: [1, 0],
        S: [0, -1],
        W: [-1, 0],
      };
      const [dx, dy] = forward[data.dir];
      const x = data.pos.x + dx;
      const y = data.pos.y + dy;
      if (x >= 0 && x < data.width && y >= 0 && y < data.height) {
        const idx = gridIndex(x, y, data.width);
        // Simulate atomic claim
        if (MockWorker.grid[idx] === -1) {
          MockWorker.grid[idx] = data.id;
          intended = { x, y };
          moved = true;
        }
      }
    }
    this.onMessage && this.onMessage({ id: data.id, intended, newDir, moved });
  }
  terminate() {
    Promise.resolve(0);
  }
}

describe('Mower simulation', () => {
  beforeEach(() => {
    // Reset the mock grid before each test
    MockWorker.grid = createMockGrid(5, 5);
    MockWorker.width = 5;
  });
  it('should move mowers correctly according to commands', async () => {
    const mowers = [
      new main.Mower(1, 1, 2, 'N' as Dir, ['L', 'F', 'L', 'F', 'L', 'F', 'L', 'F', 'F'] as Cmd[]),
      new main.Mower(
        2,
        3,
        3,
        'E' as Dir,
        ['F', 'F', 'R', 'F', 'F', 'R', 'F', 'R', 'R', 'F'] as Cmd[],
      ),
    ];
    // Place mowers at their starting positions
    MockWorker.grid[gridIndex(1, 2, 5)] = 1;
    MockWorker.grid[gridIndex(3, 3, 5)] = 2;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await main.simulate(5, 5, mowers, MockWorker as any);
    expect(result[0]).toEqual({ id: 1, x: 1, y: 1, dir: 'N' });
    expect(result[1]).toEqual({ id: 2, x: 3, y: 1, dir: 'E' });
  });

  it('should not move mower out of grid boundaries', async () => {
    const mowers = [
      new main.Mower(1, 2, 4, 'N' as Dir, ['F'] as Cmd[]), // grid is 5x5, so y=4 is the top edge
    ];
    MockWorker.grid[gridIndex(2, 4, 5)] = 1;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await main.simulate(5, 5, mowers, MockWorker as any);
    expect(result[0]).toEqual({ id: 1, x: 2, y: 4, dir: 'N' }); // y=4 is top edge in new system
  });

  it('should only execute valid moves and ignore out-of-bounds', async () => {
    const mowers = [
      new main.Mower(1, 0, 0, 'S' as Dir, ['F', 'F', 'R', 'F'] as Cmd[]), // grid is 5x5, so y=0 is the bottom edge
    ];
    MockWorker.grid[gridIndex(0, 0, 5)] = 1;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await main.simulate(5, 5, mowers, MockWorker as any);
    // Should stay at (0,0) after first two commands, then turn right and try to move west (out of bounds)
    expect(result[0]).toEqual({ id: 1, x: 0, y: 0, dir: 'W' }); // Final position and direction
  });

  it('should prevent two mowers from occupying the same cell (collision)', async () => {
    const mowers = [
      new main.Mower(1, 1, 1, 'E' as Dir, ['F'] as Cmd[]),
      new main.Mower(2, 2, 1, 'W' as Dir, ['F'] as Cmd[]),
    ];
    MockWorker.grid[gridIndex(1, 1, 5)] = 1;
    MockWorker.grid[gridIndex(2, 1, 5)] = 2;
    // Both try to move to (2,1) and (1,1) respectively, but only one should succeed
    const result = await main.simulate(5, 5, mowers, MockWorker as any);
    // Only one mower should move, the other should stay
    const positions = result.map((r: { x: number; y: number }) => `${r.x},${r.y}`);
    expect(new Set(positions).size).toBe(2); // No overlap
  });

  it('should handle mowers with no commands', async () => {
    const mowers = [
      new main.Mower(1, 0, 0, 'N' as Dir, [] as Cmd[]),
    ];
    MockWorker.grid[gridIndex(0, 0, 5)] = 1;
    const result = await main.simulate(5, 5, mowers, MockWorker as any);
    expect(result[0]).toEqual({ id: 1, x: 0, y: 0, dir: 'N' });
  });

  it('should handle all commands out of bounds', async () => {
    const mowers = [
      new main.Mower(1, 0, 0, 'S' as Dir, ['F', 'F', 'F'] as Cmd[]),
    ];
    MockWorker.grid[gridIndex(0, 0, 5)] = 1;
    const result = await main.simulate(5, 5, mowers, MockWorker as any);
    expect(result[0]).toEqual({ id: 1, x: 0, y: 0, dir: 'S' });
  });

  it('should handle invalid commands gracefully', async () => {
    const mowers = [
      new main.Mower(1, 1, 1, 'N' as Dir, ['X', 'F', 'L'] as Cmd[]),
    ];
    MockWorker.grid[gridIndex(1, 1, 5)] = 1;
    // Should ignore 'X' and process the rest
    const result = await main.simulate(5, 5, mowers, MockWorker as any);
    expect(result[0].x).toBeGreaterThanOrEqual(0);
    expect(result[0].y).toBeGreaterThanOrEqual(0);
  });
});
