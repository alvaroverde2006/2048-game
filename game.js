(() => {
  const SIZE = 4;
  const WIN_VALUE = 2048;

  const boardEl = document.getElementById('board');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const overlayEl = document.getElementById('overlay');
  const overlayTextEl = document.getElementById('overlay-text');
  const overlayRetryBtn = document.getElementById('overlay-retry');
  const newGameBtn = document.getElementById('new-game');

  let grid = [];
  let score = 0;
  let best = Number(localStorage.getItem('2048-best') || 0);
  let hasWon = false;
  let gameOver = false;
  let tileId = 0;

  bestEl.textContent = best;

  function emptyGrid() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  }

  function cellsInit() {
    boardEl.querySelectorAll('.cell').forEach(c => c.remove());
    for (let i = 0; i < SIZE * SIZE; i++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      boardEl.appendChild(cell);
    }
  }

  function randomEmptyCell() {
    const empties = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (!grid[r][c]) empties.push([r, c]);
      }
    }
    if (empties.length === 0) return null;
    return empties[Math.floor(Math.random() * empties.length)];
  }

  function spawnTile(isInitial = false) {
    const pos = randomEmptyCell();
    if (!pos) return false;
    const [r, c] = pos;
    grid[r][c] = {
      value: Math.random() < 0.9 ? 2 : 4,
      id: tileId++,
      isNew: !isInitial,
      merged: false,
    };
    return true;
  }

  function startGame() {
    grid = emptyGrid();
    score = 0;
    hasWon = false;
    gameOver = false;
    scoreEl.textContent = 0;
    overlayEl.classList.add('hidden');
    spawnTile(true);
    spawnTile(true);
    render();
  }

  function render() {
    boardEl.querySelectorAll('.tile').forEach(t => t.remove());
    const rect = boardEl.getBoundingClientRect();
    const padding = 10;
    const gap = 10;
    const cellSize = (rect.width - padding * 2 - gap * (SIZE - 1)) / SIZE;

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const tile = grid[r][c];
        if (!tile) continue;
        const el = document.createElement('div');
        el.className = 'tile';
        if (tile.isNew) el.classList.add('spawn');
        if (tile.merged) el.classList.add('merged');
        el.dataset.value = tile.value;
        el.textContent = tile.value;
        const x = padding + c * (cellSize + gap);
        const y = padding + r * (cellSize + gap);
        el.style.width = `${cellSize}px`;
        el.style.height = `${cellSize}px`;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        el.style.fontSize = `${cellSize * 0.42}px`;
        boardEl.appendChild(el);
        tile.isNew = false;
        tile.merged = false;
      }
    }

    scoreEl.textContent = score;
    if (score > best) {
      best = score;
      localStorage.setItem('2048-best', String(best));
    }
    bestEl.textContent = best;
  }

  function cloneGrid(g) {
    return g.map(row => row.map(cell => (cell ? { ...cell } : null)));
  }

  function gridsEqual(a, b) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const av = a[r][c] ? a[r][c].value : null;
        const bv = b[r][c] ? b[r][c].value : null;
        if (av !== bv) return false;
      }
    }
    return true;
  }

  function slideAndMergeLine(line) {
    const filtered = line.filter(Boolean);
    const result = [];
    let gained = 0;
    for (let i = 0; i < filtered.length; i++) {
      const current = filtered[i];
      const next = filtered[i + 1];
      if (next && next.value === current.value) {
        const mergedValue = current.value * 2;
        gained += mergedValue;
        result.push({ value: mergedValue, id: tileId++, isNew: false, merged: true });
        i++;
      } else {
        result.push(current);
      }
    }
    while (result.length < SIZE) result.push(null);
    return { line: result, gained };
  }

  function getColumn(g, c) {
    return [g[0][c], g[1][c], g[2][c], g[3][c]];
  }
  function setColumn(g, c, col) {
    for (let r = 0; r < SIZE; r++) g[r][c] = col[r];
  }

  function move(direction) {
    if (gameOver) return;
    const before = cloneGrid(grid);
    let totalGained = 0;

    if (direction === 'left' || direction === 'right') {
      for (let r = 0; r < SIZE; r++) {
        let line = grid[r].slice();
        if (direction === 'right') line = line.reverse();
        const { line: newLine, gained } = slideAndMergeLine(line);
        totalGained += gained;
        grid[r] = direction === 'right' ? newLine.reverse() : newLine;
      }
    } else {
      for (let c = 0; c < SIZE; c++) {
        let col = getColumn(grid, c);
        if (direction === 'down') col = col.reverse();
        const { line: newCol, gained } = slideAndMergeLine(col);
        totalGained += gained;
        setColumn(grid, c, direction === 'down' ? newCol.reverse() : newCol);
      }
    }

    if (gridsEqual(before, grid)) return;

    score += totalGained;
    spawnTile();
    render();
    checkWin();
    checkGameOver();
  }

  function checkWin() {
    if (hasWon) return;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] && grid[r][c].value >= WIN_VALUE) {
          hasWon = true;
          showOverlay('¡Has ganado! 🎉', 'Seguir jugando');
          return;
        }
      }
    }
  }

  function canMove() {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (!grid[r][c]) return true;
        const v = grid[r][c].value;
        if (c < SIZE - 1 && grid[r][c + 1] && grid[r][c + 1].value === v) return true;
        if (r < SIZE - 1 && grid[r + 1][c] && grid[r + 1][c].value === v) return true;
      }
    }
    return false;
  }

  function checkGameOver() {
    if (!canMove()) {
      gameOver = true;
      showOverlay('¡Has perdido!', 'Intentar de nuevo');
    }
  }

  function showOverlay(text, buttonText) {
    overlayTextEl.textContent = text;
    overlayRetryBtn.textContent = buttonText;
    overlayEl.classList.remove('hidden');
  }

  overlayRetryBtn.addEventListener('click', () => {
    if (hasWon && !gameOver) {
      overlayEl.classList.add('hidden');
    } else {
      startGame();
    }
  });

  newGameBtn.addEventListener('click', startGame);

  document.addEventListener('keydown', (e) => {
    const map = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'up',
      ArrowDown: 'down',
    };
    const dir = map[e.key];
    if (dir) {
      e.preventDefault();
      move(dir);
    }
  });

  let touchStartX = 0;
  let touchStartY = 0;
  boardEl.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
  }, { passive: true });

  boardEl.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const threshold = 24;
    if (Math.max(absX, absY) < threshold) return;
    if (absX > absY) {
      move(dx > 0 ? 'right' : 'left');
    } else {
      move(dy > 0 ? 'down' : 'up');
    }
  }, { passive: true });

  window.addEventListener('resize', render);

  cellsInit();
  startGame();
})();
