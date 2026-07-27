"use strict";

/* ---------- Sudoku generator / solver ---------- */

// Backtracking solver. Fills `grid` (9x9 array of 0..9) in place.
// `rng` lets us optionally randomize candidate order for generation.
function solve(grid, rng) {
  const pos = findEmpty(grid);
  if (!pos) return true; // solved
  const [row, col] = pos;

  let candidates = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  if (rng) candidates = shuffle(candidates, rng);

  for (const num of candidates) {
    if (isValid(grid, row, col, num)) {
      grid[row][col] = num;
      if (solve(grid, rng)) return true;
      grid[row][col] = 0;
    }
  }
  return false;
}

function findEmpty(grid) {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) return [r, c];
    }
  }
  return null;
}

function isValid(grid, row, col, num) {
  for (let i = 0; i < 9; i++) {
    if (grid[row][i] === num && i !== col) return false;
    if (grid[i][col] === num && i !== row) return false;
  }
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (grid[r][c] === num && !(r === row && c === col)) return false;
    }
  }
  return true;
}

// Count solutions up to `limit` — used to guarantee a unique puzzle.
function countSolutions(grid, limit) {
  const pos = findEmpty(grid);
  if (!pos) return 1;
  const [row, col] = pos;
  let count = 0;
  for (let num = 1; num <= 9; num++) {
    if (isValid(grid, row, col, num)) {
      grid[row][col] = num;
      count += countSolutions(grid, limit);
      grid[row][col] = 0;
      if (count >= limit) return count;
    }
  }
  return count;
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function emptyGrid() {
  return Array.from({ length: 9 }, () => new Array(9).fill(0));
}

function cloneGrid(grid) {
  return grid.map((row) => row.slice());
}

// Generate a fully solved board, then remove cells while keeping a unique
// solution. `holes` controls difficulty (more holes = harder).
function generatePuzzle(holes, rng) {
  const solution = emptyGrid();
  solve(solution, rng);

  const puzzle = cloneGrid(solution);
  const cells = shuffle(
    Array.from({ length: 81 }, (_, i) => i),
    rng
  );

  let removed = 0;
  for (const idx of cells) {
    if (removed >= holes) break;
    const r = Math.floor(idx / 9);
    const c = idx % 9;
    const backup = puzzle[r][c];
    if (backup === 0) continue;

    puzzle[r][c] = 0;
    // Keep the removal only if the solution stays unique.
    if (countSolutions(cloneGrid(puzzle), 2) !== 1) {
      puzzle[r][c] = backup;
    } else {
      removed++;
    }
  }

  return { puzzle, solution };
}

/* ---------- UI ---------- */

const DIFFICULTY = { easy: 40, medium: 50, hard: 58 };

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const difficultyEl = document.getElementById("difficulty");

let solution = emptyGrid();
let inputs = []; // 9x9 array of <input> elements

// Simple seeded-ish RNG based on Math.random (fresh each game is fine here).
const rng = Math.random;

function setStatus(text, cls) {
  statusEl.textContent = text;
  statusEl.className = "status" + (cls ? " " + cls : "");
}

function buildBoard(puzzle) {
  boardEl.innerHTML = "";
  inputs = Array.from({ length: 9 }, () => new Array(9).fill(null));

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const input = document.createElement("input");
      input.className = "cell";
      input.type = "text";
      input.inputMode = "numeric";
      input.maxLength = 1;
      input.setAttribute("aria-label", `Row ${r + 1} column ${c + 1}`);

      if (puzzle[r][c] !== 0) {
        input.value = puzzle[r][c];
        input.classList.add("given");
        input.readOnly = true;
      } else {
        input.addEventListener("input", onCellInput);
      }

      inputs[r][c] = input;
      boardEl.appendChild(input);
    }
  }
}

function onCellInput(e) {
  const input = e.target;
  // Only allow a single digit 1-9.
  const cleaned = input.value.replace(/[^1-9]/g, "").slice(-1);
  input.value = cleaned;
  input.classList.remove("error");
  setStatus("");

  if (isBoardFull() && isBoardCorrect()) {
    setStatus("Solved! Nicely done.", "win");
  }
}

function readGrid() {
  const grid = emptyGrid();
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = parseInt(inputs[r][c].value, 10);
      grid[r][c] = Number.isInteger(v) ? v : 0;
    }
  }
  return grid;
}

function isBoardFull() {
  return readGrid().every((row) => row.every((v) => v !== 0));
}

function isBoardCorrect() {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = parseInt(inputs[r][c].value, 10);
      if (v !== solution[r][c]) return false;
    }
  }
  return true;
}

// Highlight cells that conflict with Sudoku rules (not against the solution).
function checkConflicts() {
  const grid = readGrid();
  let conflicts = 0;

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const input = inputs[r][c];
      input.classList.remove("error");
      const v = grid[r][c];
      if (v === 0 || input.classList.contains("given")) continue;
      if (!isValid(grid, r, c, v)) {
        input.classList.add("error");
        conflicts++;
      }
    }
  }
  return conflicts;
}

function newGame() {
  const holes = DIFFICULTY[difficultyEl.value] || DIFFICULTY.medium;
  setStatus("Generating…");
  // Let the "Generating…" text paint before the (synchronous) work.
  setTimeout(() => {
    const { puzzle, solution: sol } = generatePuzzle(holes, rng);
    solution = sol;
    buildBoard(puzzle);
    setStatus("");
  }, 10);
}

function check() {
  const conflicts = checkConflicts();
  if (conflicts > 0) {
    setStatus(`${conflicts} conflict${conflicts > 1 ? "s" : ""} found.`, "bad");
  } else if (isBoardFull()) {
    setStatus(isBoardCorrect() ? "Solved! Nicely done." : "Full, but not correct.", isBoardCorrect() ? "win" : "bad");
  } else {
    setStatus("No conflicts so far. Keep going!");
  }
}

function solvePuzzle() {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const input = inputs[r][c];
      input.classList.remove("error");
      input.value = solution[r][c];
    }
  }
  setStatus("Here's the solution.", "win");
}

document.getElementById("new-game").addEventListener("click", newGame);
document.getElementById("check").addEventListener("click", check);
document.getElementById("solve").addEventListener("click", solvePuzzle);

// Start with a game on load.
newGame();
