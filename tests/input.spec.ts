import parseInput from '../src/input.js';
import {Dir} from '../src/types.js';

import fs from 'fs';

describe('parseInput', () => {
  it('parses a valid input file', () => {
    const input = `5 5\n1 2 N\nLFLFLFLFF\n3 3 E\nFFRFFRFRRF`;
    // Mock fs.readFileSync
    jest.spyOn(fs, 'readFileSync').mockReturnValue(input);
    const result = parseInput('input.txt');
    expect(result.width).toBe(5);
    expect(result.height).toBe(5);
    expect(result.mowers.length).toBe(2);
    expect(result.mowers[0]).toEqual({
      x: 1,
      y: 2, // original y=2, transformedY=5-1-2=2
      dir: 'N' as Dir,
      commands: ['L', 'F', 'L', 'F', 'L', 'F', 'L', 'F', 'F'],
    });
    expect(result.mowers[1]).toEqual({
      x: 3,
      y: 1, // original y=3, transformedY=5-1-3=1
      dir: 'E' as Dir,
      commands: ['F', 'F', 'R', 'F', 'F', 'R', 'F', 'R', 'R', 'F'],
    });
  });

  it('handles empty input', () => {
    jest.spyOn(fs, 'readFileSync').mockReturnValue('');
    expect(() => parseInput('input.txt')).toThrow();
  });

  it('parses boundary positions correctly', () => {
    const input = `4 4\n0 0 N\nF\n3 3 S\nL`;
    jest.spyOn(fs, 'readFileSync').mockReturnValue(input);
    const result = parseInput('input.txt');
    expect(result.mowers[0]).toEqual({
      x: 0,
      y: 3, // original y=0, transformedY=4-1-0=3
      dir: 'N' as Dir,
      commands: ['F'],
    });
    expect(result.mowers[1]).toEqual({
      x: 3,
      y: 0, // original y=3, transformedY=4-1-3=0
      dir: 'S' as Dir,
      commands: ['L'],
    });
  });

  it('throws on invalid grid size', () => {
    jest.spyOn(fs, 'readFileSync').mockReturnValue('foo bar\n1 2 N\nF');
    expect(() => parseInput('input.txt')).toThrow();
  });

  it('throws on invalid mower direction', () => {
    jest.spyOn(fs, 'readFileSync').mockReturnValue('5 5\n1 2 X\nF');
    expect(() => parseInput('input.txt')).toThrow();
  });

  it('throws if commands line is missing', () => {
    jest.spyOn(fs, 'readFileSync').mockReturnValue('5 5\n1 2 N');
    expect(() => parseInput('input.txt')).toThrow();
  });

  it('throws on extra lines or malformed input', () => {
    jest.spyOn(fs, 'readFileSync').mockReturnValue('5 5\n1 2 N\nF\n3 3 E');
    expect(() => parseInput('input.txt')).toThrow();
  });

  it('throws on negative or out-of-bounds coordinates', () => {
    jest.spyOn(fs, 'readFileSync').mockReturnValue('5 5\n-1 2 N\nF');
    expect(() => parseInput('input.txt')).toThrow();
    jest.spyOn(fs, 'readFileSync').mockReturnValue('5 5\n6 2 N\nF');
    expect(() => parseInput('input.txt')).toThrow();
  });
});
