import os from 'os';
import { Worker } from 'node:worker_threads';
import { Cmd, Dir, Position } from './types.js';

interface WorkerResult {
  id: number;
  intended: { x: number; y: number } | null;
  newDir?: Dir;
  moved?: boolean; // true if move succeeded
}

interface WorkerMessage {
  id: number;
  pos: Position;
  dir: Dir;
  cmd: Cmd | null;
  width: number;
  height: number;
  grid: Int32Array;
}

interface WorkerJob {
  data: WorkerMessage;
  resolve: (result: WorkerResult) => void;
}

// WorkerPool manages a fixed number of worker threads and distributes jobs among them.
class WorkerPool {
  private workers: Worker[] = [];
  private available: Worker[] = [];
  private queue: WorkerJob[] = [];
  private readonly worker: typeof Worker;

  constructor(size: number, worker: typeof Worker = Worker) {
    this.worker = worker;
    for (let i = 0; i < size; i++) {
      // Each worker runs the compiled worker.js file
      const worker = new this.worker('./dist/worker.js');
      worker.on('message', (result: WorkerResult) => {
        const job = this.queue.shift();
        if (job) job.resolve(result);
        this.available.push(worker);
        this.processQueue();
      });
      this.workers.push(worker);
      this.available.push(worker);
    }
  }

  processQueue() {
    while (this.available.length && this.queue.length) {
      const worker = this.available.pop()!;
      const job = this.queue[0];
      worker.postMessage(job.data);
    }
  }

  run(data: WorkerMessage): Promise<WorkerResult> {
    return new Promise((resolve) => {
      this.queue.push({ data, resolve });
      this.processQueue();
    });
  }

  terminate() {
    this.workers.forEach((w) => w.terminate());
  }
}

export class Mower {
  id: number;
  pos: Position;
  dir: Dir;
  commands: Cmd[];
  pointer = 0;

  constructor(id: number, x: number, y: number, dir: Dir, commands: Cmd[]) {
    this.id = id;
    this.pos = { x, y };
    this.dir = dir;
    this.commands = commands;
  }

  nextCommand(): Cmd | null {
    return this.pointer < this.commands.length ? this.commands[this.pointer++] : null;
  }
}

// --- SHARED GRID VERSION ---
// Each cell holds the mower ID or -1 if empty
function createSharedGrid(width: number, height: number): Int32Array {
  const buf = new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT * width * height);
  const grid = new Int32Array(buf);
  grid.fill(-1);
  return grid;
}

function gridIndex(x: number, y: number, width: number): number {
  return y * width + x;
}

export async function simulate(
  width: number,
  height: number,
  mowers: Mower[],
  worker?: typeof Worker,
) {
  // Create shared grid
  const grid = createSharedGrid(width, height);

  // Place mowers at their starting positions atomically
  for (const m of mowers) {
    const idx = gridIndex(m.pos.x, m.pos.y, width);
    if (Atomics.compareExchange(grid, idx, -1, m.id) !== -1) {
      throw new Error(`Cell (${m.pos.x},${m.pos.y}) already occupied at start!`);
    }
  }

  // Create a worker pool sized to CPU count or mower count
  const pool = new WorkerPool(Math.min(mowers.length, os.cpus().length), worker);

  let active = true;

  while (active) {
    active = false;
    // Queue the next command for each mower in parallel
    const results = await Promise.all(
      mowers.map((m) => {
        const cmd = m.nextCommand();
        if (cmd) active = true;
        // Submit job to worker pool, passing the shared grid and width
        return pool.run({
          id: m.id,
          pos: m.pos,
          dir: m.dir,
          cmd,
          width,
          height,
          grid,
        });
      }),
    );

    // Update mower states based on worker results
    for (const res of results) {
      const mower = mowers.find((m) => m.id === res.id)!;
      if (res.newDir) mower.dir = res.newDir;
      if (res.moved && res.intended) {
        // Release old cell, update position
        const oldIdx = gridIndex(mower.pos.x, mower.pos.y, width);
        Atomics.store(grid, oldIdx, -1);
        mower.pos = res.intended;
      }
    }
  }

  pool.terminate();
  return mowers.map((m) => ({ id: m.id, ...m.pos, dir: m.dir }));
}

const MowerExport = Mower;
const simulateExport = simulate;

export default {
  Mower: MowerExport,
  simulate: simulateExport,
};
