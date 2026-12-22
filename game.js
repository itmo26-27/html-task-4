const board = document.getElementById("board");

function createPiece(color) {
  const piece = document.createElement("span");
  piece.className = "piece " + color;
  piece.dataset.color = color;
  return piece;
}

for (let row = 0; row < 8; row++) {
  for (let col = 0; col < 8; col++) {
    const cell = document.createElement("button");
    const dark = (row + col) % 2 === 1;
    cell.className = dark ? "cell dark" : "cell";
    cell.dataset.row = row;
    cell.dataset.col = col;
    cell.setAttribute("aria-label", "Клетка " + "abcdefgh"[col] + (8 - row));
    if (dark && (row < 3 || row > 4)) {
      cell.append(createPiece(row < 3 ? "black" : "white"));
    }
    board.append(cell);
  }
}

// Продолжите здесь. Один обработчик на board принимает клики и по шашкам, и по клеткам.
const statusLine = document.querySelector("main p");
const names = { white: "Белые", black: "Чёрные" };
const moveDuration = 300;

let turn = "white";
let selected = null;
let chainPiece = null;
let busy = false;

function getCell(row, col) {
  if (row < 0 || row > 7 || col < 0 || col > 7) {
    return null;
  }

  return board.querySelector(`[data-row="${row}"][data-col="${col}"]`);
}

function getPiece(cell) {
  return cell.querySelector(".piece:not(.captured)");
}

function getMoves(piece) {
  const cell = piece.parentElement;
  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  const forward = piece.dataset.color === "white" ? -1 : 1;
  const moves = [];

  for (const dr of [-1, 1]) {
    for (const dc of [-1, 1]) {
      const near = getCell(row + dr, col + dc);
      const far = getCell(row + 2 * dr, col + 2 * dc);

      if (near === null) {
        continue;
      }

      const enemy = getPiece(near);

      if (enemy === null) {
        if (dr === forward) {
          moves.push({ target: near, captured: null });
        }
        continue;
      }

      if (enemy.dataset.color !== piece.dataset.color && far !== null && getPiece(far) === null) {
        moves.push({ target: far, captured: enemy });
      }
    }
  }

  return moves;
}

function getCaptures(piece) {
  return getMoves(piece).filter((move) => move.captured !== null);
}

function getPieces(color) {
  return [...board.querySelectorAll(`.piece.${color}:not(.captured)`)];
}

function getAllowedMoves(piece) {
  if (chainPiece !== null) {
    return piece === chainPiece ? getCaptures(piece) : [];
  }

  const mustCapture = getPieces(turn).some((other) => getCaptures(other).length > 0);
  const moves = getMoves(piece);

  return mustCapture ? moves.filter((move) => move.captured !== null) : moves;
}

function clearHighlight() {
  for (const cell of board.querySelectorAll(".available")) {
    cell.classList.remove("available");
  }

  if (selected !== null) {
    selected.classList.remove("selected");
  }
}

function select(piece) {
  clearHighlight();
  selected = piece;

  if (piece === null) {
    return;
  }

  piece.classList.add("selected");

  for (const move of getAllowedMoves(piece)) {
    move.target.classList.add("available");
  }
}

function movePiece(piece, target) {
  const from = piece.getBoundingClientRect();
  target.append(piece);
  const to = piece.getBoundingClientRect();

  piece.style.transition = "none";
  piece.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
  piece.getBoundingClientRect();

  piece.style.transition = "";
  piece.style.transform = "";

  return new Promise((resolve) => setTimeout(resolve, moveDuration));
}

function capturePiece(piece) {
  piece.classList.add("captured");
  piece.addEventListener("animationend", () => piece.remove(), { once: true });
}

function showWinner(color) {
  const message = document.createElement("div");
  message.className = "winner";
  message.setAttribute("role", "alert");
  message.textContent = `Победили ${names[color].toLowerCase()}!`;
  board.after(message);
  statusLine.textContent = "Игра окончена.";
}

function nextTurn() {
  const opponent = turn === "white" ? "black" : "white";

  if (getPieces(opponent).length === 0) {
    turn = null;
    showWinner(opponent === "white" ? "black" : "white");
    return;
  }

  turn = opponent;

  if (!getPieces(turn).some((piece) => getAllowedMoves(piece).length > 0)) {
    turn = null;
    showWinner(opponent === "white" ? "black" : "white");
    return;
  }

  statusLine.textContent = `Ходят ${names[turn].toLowerCase()}.`;
}

async function makeMove(piece, move) {
  busy = true;
  select(null);

  if (move.captured !== null) {
    capturePiece(move.captured);
  }

  await movePiece(piece, move.target);
  busy = false;

  if (move.captured !== null && getCaptures(piece).length > 0) {
    chainPiece = piece;
    select(piece);
    return;
  }

  chainPiece = null;
  nextTurn();
}

board.addEventListener("click", (event) => {
  const cell = event.target.closest(".cell");

  if (cell === null || busy || turn === null) {
    return;
  }

  const piece = getPiece(cell);

  if (piece !== null) {
    if (piece.dataset.color === turn && chainPiece === null) {
      select(piece === selected ? null : piece);
    }
    return;
  }

  if (selected === null) {
    return;
  }

  const move = getAllowedMoves(selected).find((option) => option.target === cell);

  if (move !== undefined) {
    makeMove(selected, move);
  }
});
