# Mower Simulation Specification

**Duration:** 2h

## Goal
Build a program that implements the following mower specification for company X, to mow rectangular surfaces efficiently and safely.

---

## Specification

### Grid & Mower Representation
- The lawn is a rectangular grid, divided into cells for navigation.
- Each mower's position is represented by Cartesian coordinates `(X, Y)` and an orientation (`N`, `E`, `S`, `W`).
- The bottom-left corner is `(0, 0)`.
- Example: `0,0,N` means the mower is in the lower left corner, facing North.

### Commands
- Mowers are programmed with a sequence of commands:
  - `L`: Turn 90° left (counterclockwise), no movement.
  - `R`: Turn 90° right (clockwise), no movement.
  - `F`: Move forward one cell in the current direction.

### Movement Rules
- If a forward movement (`F`) would move the mower outside the lawn, the mower stays in place and the command is discarded.
- The position directly north of `(X, Y)` is `(X, Y + 1)`.
- The position directly east of `(X, Y)` is `(X + 1, Y)`.

### Collision Rules
- No two mowers may occupy the same cell at the same time.
- If a mower receives a forward command that would cause it to collide with another mower, the command is silently discarded.

### Concurrency
- The simulation should utilize multiple CPUs to process mowers in parallel, speeding up execution.

---

## Input File Format
- The first line: upper right corner of the lawn (`WIDTH HEIGHT`). Bottom left is implicitly `(0, 0)`.
- Each mower is described by two lines:
  1. Starting position and orientation: `X Y O` (e.g., `1 2 N`)
  2. Command sequence (no spaces): e.g., `LFLFLFLFF`

**Example:**
```
5 5
1 2 N
LFLFLFLFF
3 3 E
FFRFFRFRRF
```

---

## Output Format
- After simulation, output the final position and orientation of each mower, in the order they appeared in the input.
- Format: `X Y O`

**Example Output:**
```
1 3 N
4 1 E
```

---

## Implementation Tips
- **Separation of concerns:** Organize code into modules for input parsing, simulation logic, concurrency, and output.
- **Performance:** Use parallel processing for mowers to leverage multi-core CPUs.
- **Testing:** Write tests for input parsing, movement, collision handling, and edge cases.

---

## Summary
Design and implement a robust, efficient, and well-tested mower simulation that respects grid boundaries, avoids collisions, and processes commands in parallel.
