// ============================================================
// game.js — 遊戲核心邏輯
// ============================================================

import {
    COLS, ROWS, PIECE_TYPES, SHAPES, COLORS,
    WALL_KICK_JLSTZ, WALL_KICK_I,
    SCORE_TABLE, LINES_PER_LEVEL, LEVEL_SPEED
} from './constants.js';

// ── 7-bag 隨機生成器 ──────────────────────────────
class Bag {
    constructor() {
        this.pieces = [];
        this._refill();
    }
    _refill() {
        const arr = [...PIECE_TYPES];
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        this.pieces.push(...arr);
    }
    next() {
        if (this.pieces.length <= 7) this._refill();
        return this.pieces.shift();
    }
    peek() {
        if (this.pieces.length <= 7) this._refill();
        return this.pieces[0];
    }
}

// ── Piece ─────────────────────────────────────────
export class Piece {
    constructor(type) {
        this.type = type;
        this.rotation = 0;
        this.shape = SHAPES[type][0];
        this.color = COLORS[type];
        // 起始位置：置中
        this.x = Math.floor((COLS - this.shape[0].length) / 2);
        this.y = 0;
    }

    getShape(rotation) {
        return SHAPES[this.type][rotation !== undefined ? rotation : this.rotation];
    }

    clone() {
        const p = new Piece(this.type);
        p.rotation = this.rotation;
        p.shape = this.getShape();
        p.x = this.x;
        p.y = this.y;
        return p;
    }
}

// ── Board ─────────────────────────────────────────
export class Board {
    constructor() {
        this.grid = this._createGrid();
    }

    _createGrid() {
        return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    }

    isInsideBoard(x, y) {
        return x >= 0 && x < COLS && y >= 0 && y < ROWS;
    }

    isValidPosition(piece, offsetX = 0, offsetY = 0, shape = null) {
        const s = shape || piece.getShape();
        for (let r = 0; r < s.length; r++) {
            for (let c = 0; c < s[r].length; c++) {
                if (!s[r][c]) continue;
                const nx = piece.x + c + offsetX;
                const ny = piece.y + r + offsetY;
                if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
                if (ny < 0) continue; // 允許在頂部之上
                if (this.grid[ny][nx]) return false;
            }
        }
        return true;
    }

    lock(piece) {
        const s = piece.getShape();
        for (let r = 0; r < s.length; r++) {
            for (let c = 0; c < s[r].length; c++) {
                if (!s[r][c]) continue;
                const ny = piece.y + r;
                const nx = piece.x + c;
                if (ny < 0) continue;
                this.grid[ny][nx] = piece.type;
            }
        }
    }

    clearLines() {
        const cleared = [];
        for (let r = ROWS - 1; r >= 0; r--) {
            if (this.grid[r].every(cell => cell !== null)) {
                cleared.push(r);
            }
        }
        if (cleared.length === 0) return [];
        // 從下往上移除
        for (const row of cleared) {
            this.grid.splice(row, 1);
            this.grid.unshift(Array(COLS).fill(null));
        }
        return cleared;
    }

    isGameOver(piece) {
        return !this.isValidPosition(piece);
    }

    reset() {
        this.grid = this._createGrid();
    }
}

// ── Game (主要狀態管理) ─────────────────────────────
export class Game {
    constructor() {
        this.board = new Board();
        this.bag = new Bag();
        this.score = 0;
        this.level = 0;
        this.lines = 0;
        this.currentPiece = null;
        this.nextType = null;
        this.holdType = null;
        this.canHold = true;
        this.isOver = false;
        this.clearedRows = []; // 最近消除的行
        this.comboCount = 0;
    }

    start() {
        this.board.reset();
        this.bag = new Bag();
        this.score = 0;
        this.level = 0;
        this.lines = 0;
        this.holdType = null;
        this.canHold = true;
        this.isOver = false;
        this.clearedRows = [];
        this.comboCount = 0;
        this._spawnPiece();
    }

    _spawnPiece() {
        const type = this.nextType || this.bag.next();
        this.nextType = this.bag.next();
        this.currentPiece = new Piece(type);

        if (this.board.isGameOver(this.currentPiece)) {
            this.isOver = true;
        }
    }

    moveLeft() {
        if (!this.currentPiece) return false;
        if (this.board.isValidPosition(this.currentPiece, -1, 0)) {
            this.currentPiece.x -= 1;
            return true;
        }
        return false;
    }

    moveRight() {
        if (!this.currentPiece) return false;
        if (this.board.isValidPosition(this.currentPiece, 1, 0)) {
            this.currentPiece.x += 1;
            return true;
        }
        return false;
    }

    moveDown() {
        if (!this.currentPiece) return false;
        if (this.board.isValidPosition(this.currentPiece, 0, 1)) {
            this.currentPiece.y += 1;
            return true;
        }
        return false;
    }

    rotate(dir = 1) {
        if (!this.currentPiece) return false;
        const piece = this.currentPiece;
        const oldRotation = piece.rotation;
        const newRotation = (piece.rotation + dir + 4) % 4;
        const newShape = piece.getShape(newRotation);

        // SRS wall kick
        const kickData = piece.type === 'I' ? WALL_KICK_I : WALL_KICK_JLSTZ;
        const kickIndex = dir === 1 ? oldRotation : newRotation;
        const kicks = kickData[kickIndex];
        const sign = dir === 1 ? 1 : -1;

        for (const [dx, dy] of kicks) {
            const kx = dx * sign;
            const ky = -dy * sign; // SRS uses inverted Y
            if (this.board.isValidPosition(piece, kx, ky, newShape)) {
                piece.x += kx;
                piece.y += ky;
                piece.rotation = newRotation;
                piece.shape = newShape;
                return true;
            }
        }
        return false;
    }

    hardDrop() {
        if (!this.currentPiece) return 0;
        let dropped = 0;
        while (this.board.isValidPosition(this.currentPiece, 0, 1)) {
            this.currentPiece.y += 1;
            dropped++;
        }
        this.score += dropped * 2;
        this._lockAndSpawn();
        return dropped;
    }

    softDrop() {
        if (this.moveDown()) {
            this.score += 1;
            return true;
        }
        return false;
    }

    getGhostY() {
        if (!this.currentPiece) return 0;
        let ghostY = this.currentPiece.y;
        while (this.board.isValidPosition(this.currentPiece, 0, ghostY - this.currentPiece.y + 1)) {
            ghostY++;
        }
        return ghostY;
    }

    hold() {
        if (!this.canHold || !this.currentPiece) return false;
        const currentType = this.currentPiece.type;
        if (this.holdType) {
            this.currentPiece = new Piece(this.holdType);
            if (!this.board.isValidPosition(this.currentPiece)) {
                // 無法放置，還原
                this.currentPiece = new Piece(currentType);
                return false;
            }
        } else {
            this._spawnPiece();
        }
        this.holdType = currentType;
        this.canHold = false;
        return true;
    }

    _lockAndSpawn() {
        this.board.lock(this.currentPiece);
        this.canHold = true;
        const cleared = this.board.clearLines();
        this.clearedRows = cleared;

        if (cleared.length > 0) {
            this.comboCount++;
            const base = SCORE_TABLE[cleared.length] || 0;
            const comboBonus = this.comboCount > 1 ? 50 * (this.comboCount - 1) : 0;
            this.score += base * (this.level + 1) + comboBonus;
            this.lines += cleared.length;
            this.level = Math.floor(this.lines / LINES_PER_LEVEL);
            if (this.level >= LEVEL_SPEED.length) {
                this.level = LEVEL_SPEED.length - 1;
            }
        } else {
            this.comboCount = 0;
        }

        this._spawnPiece();
    }

    tick() {
        if (!this.currentPiece || this.isOver) return;
        if (!this.moveDown()) {
            this._lockAndSpawn();
        }
    }

    getDropInterval() {
        return LEVEL_SPEED[Math.min(this.level, LEVEL_SPEED.length - 1)];
    }
}
