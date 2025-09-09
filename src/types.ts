export type Dir = 'N' | 'E' | 'S' | 'W';

export type Cmd = 'L' | 'R' | 'F';

export interface Position {
  x: number;
  y: number;
}

const types = {
  Dir: undefined as unknown as Dir,
  Cmd: undefined as unknown as Cmd,
  Position: undefined as unknown as Position,
};
export default types;
