const board = document.getElementById("board");

let selected = null;
let turn = "white";
let gameOver = false;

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

function inBoard(row, col) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function cellAt(row, col) {
  return board.children[row * 8 + col];
}

function pieceAt(row, col) {
  return cellAt(row, col).querySelector(".piece:not(.captured)");
}

function legalMoves(cell) {
  const piece = cell.querySelector(".piece:not(.captured)");
  if (!piece) return [];

  const color = piece.dataset.color;
  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  const direction = color === "white" ? -1 : 1;
  const moves = [];

  for (const side of [-1, 1]) {
    const stepRow = row + direction;
    const stepCol = col + side;

    if (inBoard(stepRow, stepCol) && !pieceAt(stepRow, stepCol)) {
      moves.push({ row: stepRow, col: stepCol });
    }

    const jumpRow = row + 2 * direction;
    const jumpCol = col + 2 * side;
    const middle = inBoard(stepRow, stepCol) ? pieceAt(stepRow, stepCol) : null;

    if (
      inBoard(jumpRow, jumpCol) &&
      !pieceAt(jumpRow, jumpCol) &&
      middle &&
      middle.dataset.color !== color
    ) {
      moves.push({ row: jumpRow, col: jumpCol, capture: middle });
    }
  }

  return moves;
}

function clearSelection() {
  selected = null;
  for (const cell of board.children) {
    cell.classList.remove("selected", "move", "capture");
  }
}

function selectCell(cell) {
  clearSelection();
  selected = cell;
  cell.classList.add("selected");

  for (const move of legalMoves(cell)) {
    const target = cellAt(move.row, move.col);
    target.classList.add("move");
    if (move.capture) target.classList.add("capture");
  }
}

function movePiece(piece, toCell) {
  const from = piece.getBoundingClientRect();
  toCell.append(piece);
  const to = piece.getBoundingClientRect();

  piece.classList.add("moving");
  piece.style.transition = "none";
  piece.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px)`;
  void piece.offsetWidth;
  piece.style.transition = "";
  piece.style.transform = "";

  piece.addEventListener(
    "transitionend",
    () => piece.classList.remove("moving"),
    { once: true }
  );
}

function capturePiece(piece) {
  piece.classList.add("captured");
  piece.addEventListener("animationend", () => piece.remove(), { once: true });
}

function updateStatus() {
  const status = document.getElementById("status");
  if (!status) return;
  status.textContent = gameOver
    ? "Игра окончена."
    : "Ход " + (turn === "white" ? "белых" : "чёрных") + ".";
}

function checkWin() {
  const white = document.querySelectorAll(".piece.white:not(.captured)").length;
  const black = document.querySelectorAll(".piece.black:not(.captured)").length;
  if (white > 0 && black > 0) return;

  gameOver = true;
  clearSelection();

  const message = document.createElement("p");
  message.className = "winner";
  message.textContent = (white > 0 ? "Белые" : "Чёрные") + " победили!";
  document.querySelector("main").append(message);
}

function performMove(fromCell, toCell, move) {
  const piece = fromCell.querySelector(".piece:not(.captured)");
  clearSelection();

  if (move.capture) capturePiece(move.capture);
  movePiece(piece, toCell);

  turn = turn === "white" ? "black" : "white";
  checkWin();
  updateStatus();
}

board.addEventListener("click", (event) => {
  if (gameOver) return;

  const cell = event.target.closest(".cell");
  if (!cell) return;

  const piece = cell.querySelector(".piece:not(.captured)");

  if (piece && piece.dataset.color === turn) {
    if (selected === cell) {
      clearSelection();
    } else {
      selectCell(cell);
    }
    return;
  }

  if (!selected) return;

  const move = legalMoves(selected).find(
    (option) =>
      option.row === Number(cell.dataset.row) &&
      option.col === Number(cell.dataset.col)
  );

  if (move) performMove(selected, cell, move);
});

updateStatus();
