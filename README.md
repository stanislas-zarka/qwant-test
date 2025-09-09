# Mower Simulator

## Project Specification

See [INSTRUCTIONS.md](./INSTRUCTIONS.md) for the full problem statement and requirements.

## Node.js & nvm Setup

This project is tested with Node.js LTS (v24.8.0 recommended). Use [nvm](https://github.com/nvm-sh/nvm):

```bash
nvm install 24.8.0
nvm use 24.8.0
```

## Package Manager: pnpm

This project uses [pnpm](https://pnpm.io/) for fast, efficient dependency management. If you don't have pnpm:

```bash
npm install -g pnpm
```

## Install Dependencies & Run

```bash
pnpm install
pnpm run start
```

## Linting & Formatting (Biome)

Lint and format your code with [Biome](https://biomejs.dev/):

```bash
pnpm run lint      # Check for code issues in the entire project
pnpm run lint:fix  # Auto-fix lint issues in the entire project
pnpm run format    # Format all code files in the project
```

---

## Concurrency Model: Shared Grid & Atomics

This project uses a **shared grid** (backed by a `SharedArrayBuffer`) to represent the lawn. Each cell in the grid holds the ID of the mower occupying it, or -1 if empty. All worker threads receive a reference to this shared grid.

When a mower wants to move forward, its worker uses `Atomics.compareExchange` to atomically claim the target cell. If the cell is already occupied, the move is blocked. This ensures that no two mowers can ever occupy the same cell, even when running in parallel.

**Advantages:**

- True parallelism: All mowers can process their commands concurrently.
- Lock-free, robust collision prevention.
- Scales to large grids and many mowers.

---

## Visual Example: Grid and Mower Positions

```
Grid (5x5):

  y=4  . . . . .
  y=3  . . . . .
  y=2  . . . . .
  y=1  . . . . .
  y=0  . . . . .
       0 1 2 3 4
       x-axis

Mower A at (1,2) facing North:  ^
Mower B at (3,3) facing East:   >
```

---

## Concurrency & Simulation Flow Diagram

```
Main Thread
   |
   |--[Tick 1]---> WorkerPool
   |                |\
   |                | \-- Worker 1: Mower A's 1st command
   |                | \-- Worker 2: Mower B's 1st command
   |                ...
   |<--[Results]----|/
   |--[Update State, Check Collisions]
   |
   |--[Tick 2]---> WorkerPool
   |                |\
   |                | \-- Worker 1: Mower A's 2nd command
   |                | \-- Worker 2: Mower B's 2nd command
   |                ...
   |<--[Results]----|/
   |--[Update State, Check Collisions]
   ...
```

---

## Step-by-Step Example

**Input:**

```
5 5
1 2 N
LFLFLFLFF
3 3 E
FFRFFRFRRF
```

**Tick 1:**

- Mower A: 'L' (turn left, now facing W)
- Mower B: 'F' (move forward to (4,3))

**Tick 2:**

- Mower A: 'F' (move forward to (0,2))
- Mower B: 'F' (move forward to (5,3), but out of bounds, stays at (4,3))

**Tick 3:**

- Mower A: 'L' (turn left, now facing S)
- Mower B: 'R' (turn right, now facing S)

...and so on, until all commands are processed.

---

## Sample Input/Output Walkthrough

**Input:**

```
5 5
1 2 N
LFLFLFLFF
3 3 E
FFRFFRFRRF
```

**Output:**

```
1 3 N
4 1 E
```

---

## Testing

Tests use a mock worker that simulates the shared grid and atomic cell claims, matching the real implementation's
concurrency logic.
