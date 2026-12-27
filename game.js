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

const statusText = document.querySelector("main p");
let turn = "white";
let selected = null;
let moving = false;
let mustContinue = false;

function cellAt(row, col) {
  if (row < 0 || row > 7 || col < 0 || col > 7) return null;
  return board.children[row * 8 + col];
}

function canStep(from, to) {
  const dx = to.dataset.col - from.dataset.col;
  const dy = to.dataset.row - from.dataset.row;
  const forward = turn === "white" ? -1 : 1;
  return Math.abs(dx) === 1 && dy === forward;
}

function getVictim(from, to) {
  const dx = to.dataset.col - from.dataset.col;
  const dy = to.dataset.row - from.dataset.row;
  if (Math.abs(dx) !== 2 || Math.abs(dy) !== 2) return null;

  const row = Number(from.dataset.row) + dy / 2;
  const col = Number(from.dataset.col) + dx / 2;
  const piece = cellAt(row, col).firstElementChild;
  if (piece && piece.dataset.color !== turn) return piece;
  return null;
}

function canJump(from) {
  for (const to of board.children) {
    if (!to.firstElementChild && getVictim(from, to)) return true;
  }
  return false;
}

function hasMove(onlyJumps) {
  for (const piece of board.querySelectorAll(".piece." + turn)) {
    const from = piece.parentElement;
    if (canJump(from)) return true;
    if (onlyJumps) continue;
    for (const to of board.children) {
      if (!to.firstElementChild && canStep(from, to)) return true;
    }
  }
  return false;
}

function select(cell) {
  if (selected) selected.classList.remove("selected");
  selected = cell;
  if (cell) cell.classList.add("selected");
}

board.addEventListener("click", function (event) {
  const cell = event.target.closest(".cell");
  if (moving || !cell) return;
  if (cell.firstElementChild) {
    if (!mustContinue && cell.firstElementChild.dataset.color === turn) select(cell);
    return;
  }
  if (!selected) return;

  const victim = getVictim(selected, cell);
  if (victim) {
    movePiece(cell, victim);
  } else if (hasMove(true)) {
    statusText.textContent = "Нужно взять шашку соперника";
  } else if (canStep(selected, cell)) {
    movePiece(cell, null);
  }
});

function movePiece(cell, victim) {
  moving = true;
  const piece = selected.firstElementChild;
  const horizontal = cell.dataset.col > selected.dataset.col ? "right" : "left";
  const vertical = cell.dataset.row > selected.dataset.row ? "down" : "up";
  piece.classList.add("moving", horizontal, vertical);
  if (victim) piece.classList.add("jump");
  select(null);

  piece.ontransitionend = function () {
    piece.ontransitionend = null;
    piece.classList.remove("moving", horizontal, vertical, "jump");
    cell.append(piece);
    if (!victim) {
      finishMove(cell, false);
      return;
    }
    victim.classList.add("captured");
    victim.onanimationend = function () {
      victim.remove();
      finishMove(cell, true);
    };
  };
}

function finishMove(cell, captured) {
  if (captured && canJump(cell)) {
    moving = false;
    mustContinue = true;
    select(cell);
    statusText.textContent = "Продолжите взятие этой же шашкой";
    return;
  }
  mustContinue = false;
  turn = turn === "white" ? "black" : "white";
  if (!hasMove(false)) {
    const message = document.createElement("strong");
    message.textContent = turn === "white" ? "Победили чёрные!" : "Победили белые!";
    statusText.replaceChildren(message);
    return;
  }
  moving = false;
  statusText.textContent = turn === "white" ? "Ход белых" : "Ход чёрных";
}
