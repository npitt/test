// ============================================================
// renderer.js — Canvas 渲染引擎
// ============================================================

import { COLS, ROWS, BLOCK_SIZE, COLORS, GLOW_COLORS, SHAPES } from './constants.js';

const GRID_COLOR = 'rgba(255,255,255,0.04)';
const GRID_BORDER = 'rgba(255,255,255,0.08)';
const GHOST_ALPHA = 0.2;

export class Renderer {
    constructor(mainCanvas, nextCanvas, holdCanvas) {
        this.mainCanvas = mainCanvas;
        this.mainCtx = mainCanvas.getContext('2d');
        this.nextCanvas = nextCanvas;
        this.nextCtx = nextCanvas.getContext('2d');
        this.holdCanvas = holdCanvas;
        this.holdCtx = holdCanvas.getContext('2d');

        // 設定主畫布大小
        this.mainCanvas.width = COLS * BLOCK_SIZE;
        this.mainCanvas.height = ROWS * BLOCK_SIZE;

        // 小畫布 (5×5 blocks 的空間)
        const previewSize = 5 * BLOCK_SIZE;
        this.nextCanvas.width = previewSize;
        this.nextCanvas.height = previewSize;
        this.holdCanvas.width = previewSize;
        this.holdCanvas.height = previewSize;
    }

    clear() {
        this.mainCtx.clearRect(0, 0, this.mainCanvas.width, this.mainCanvas.height);
    }

    drawGrid() {
        const ctx = this.mainCtx;
        ctx.strokeStyle = GRID_COLOR;
        ctx.lineWidth = 0.5;
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                ctx.strokeRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
            }
        }
        // 外框
        ctx.strokeStyle = GRID_BORDER;
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, COLS * BLOCK_SIZE, ROWS * BLOCK_SIZE);
    }

    drawBlock(ctx, x, y, type, alpha = 1) {
        const color = COLORS[type];
        const glow = GLOW_COLORS[type];
        const bx = x * BLOCK_SIZE;
        const by = y * BLOCK_SIZE;
        const inset = 1;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.shadowColor = glow;
        ctx.shadowBlur = alpha === 1 ? 8 : 0;
        ctx.fillRect(bx + inset, by + inset, BLOCK_SIZE - inset * 2, BLOCK_SIZE - inset * 2);

        // 高光
        if (alpha === 1) {
            ctx.fillStyle = 'rgba(255,255,255,0.15)';
            ctx.fillRect(bx + inset, by + inset, BLOCK_SIZE - inset * 2, 3);
            ctx.fillStyle = 'rgba(0,0,0,0.15)';
            ctx.fillRect(bx + inset, by + BLOCK_SIZE - inset - 3, BLOCK_SIZE - inset * 2, 3);
        }

        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
    }

    drawBoard(board) {
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (board.grid[r][c]) {
                    this.drawBlock(this.mainCtx, c, r, board.grid[r][c]);
                }
            }
        }
    }

    drawPiece(piece) {
        if (!piece) return;
        const shape = piece.getShape();
        for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
                if (shape[r][c]) {
                    this.drawBlock(this.mainCtx, piece.x + c, piece.y + r, piece.type);
                }
            }
        }
    }

    drawGhost(piece, ghostY) {
        if (!piece) return;
        const shape = piece.getShape();
        for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
                if (shape[r][c]) {
                    this.drawBlock(this.mainCtx, piece.x + c, ghostY + r, piece.type, GHOST_ALPHA);
                }
            }
        }
    }

    drawPreview(ctx, canvas, type) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (!type) return;
        const shape = SHAPES[type][0];
        const rows = shape.length;
        const cols = shape[0].length;
        const offsetX = Math.floor((5 - cols) / 2);
        const offsetY = Math.floor((5 - rows) / 2);
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (shape[r][c]) {
                    this.drawBlock(ctx, offsetX + c, offsetY + r, type);
                }
            }
        }
    }

    drawNext(type) {
        this.drawPreview(this.nextCtx, this.nextCanvas, type);
    }

    drawHold(type) {
        this.drawPreview(this.holdCtx, this.holdCanvas, type);
    }

    // 消行閃爍效果
    flashRows(rows, callback) {
        let flashes = 0;
        const maxFlashes = 4;
        const interval = setInterval(() => {
            const ctx = this.mainCtx;
            for (const row of rows) {
                const alpha = flashes % 2 === 0 ? 0.8 : 0;
                ctx.fillStyle = `rgba(255,255,255,${alpha})`;
                ctx.fillRect(0, row * BLOCK_SIZE, COLS * BLOCK_SIZE, BLOCK_SIZE);
            }
            flashes++;
            if (flashes >= maxFlashes) {
                clearInterval(interval);
                if (callback) callback();
            }
        }, 60);
    }

    render(game) {
        this.clear();
        this.drawGrid();
        this.drawBoard(game.board);

        if (game.currentPiece && !game.isOver) {
            const ghostY = game.getGhostY();
            this.drawGhost(game.currentPiece, ghostY);
            this.drawPiece(game.currentPiece);
        }

        this.drawNext(game.nextType);
        this.drawHold(game.holdType);
    }
}
