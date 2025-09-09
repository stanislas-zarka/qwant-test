import fs from 'fs';
import path from 'path';
import {Dir} from './types.js';

interface MowerInput {
  x: number;
  y: number;
  dir: Dir;
  commands: string[];
}

export default function parseInput(filePath: string): {
  width: number;
  height: number;
  mowers: MowerInput[];
} {
  // Read and split input file
  const content = fs.readFileSync(path.resolve(filePath), 'utf-8');
  const lines = content.trim().split('\n');

  if (!lines[0]) {
    throw new Error('Input file is empty or invalid');
  }

  // Parse grid size
  const [width, height] = lines[0].split(' ').map(Number);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('Invalid grid size');
  }

  const mowers: MowerInput[] = [];
  const validDirs = new Set(['N', 'E', 'S', 'W']);

  // Parse each mower's initial position, direction, and commands
  for (let i = 1; i < lines.length; i += 2) {
    const [x, y, dir] = lines[i].split(' ');
    if (!x || !y || !dir) throw new Error('Malformed mower line');
    if (!validDirs.has(dir)) throw new Error('Invalid mower direction');
    // Transform y so that (0,0) is always bottom-left
    const parsedX = Number(x);
    const parsedY = Number(y);
    if (!Number.isFinite(parsedX) || !Number.isFinite(parsedY) || parsedX < 0 || parsedY < 0 || parsedX >= width || parsedY >= height) {
      throw new Error('Mower coordinates out of bounds');
    }
    const transformedY = height - 1 - parsedY;
    if (i + 1 >= lines.length) throw new Error('Missing commands line for mower');
    const commands = lines[i + 1].split('');
    mowers.push({ x: parsedX, y: transformedY, dir: dir as Dir, commands });
  }

  return { width, height, mowers };
}
