// ============================================================
// main.js — 遊戲主循環、狀態管理
// ============================================================

import { STATE } from './constants.js';
import { Game } from './game.js';
import { Renderer } from './renderer.js';
import { InputManager } from './input.js';
import { Audio } from './audio.js';

// ── DOM 元素 ─────────────────────────────────
const mainCanvas = document.getElementById('game-canvas');
const nextCanvas = document.getElementById('next-canvas');
const holdCanvas = document.getElementById('hold-canvas');
const scoreEl = document.getElementById('score-value');
const levelEl = document.getElementById('level-value');
const linesEl = document.getElementById('lines-value');
const comboEl = document.getElementById('combo-value');
const startBtn = document.getElementById('btn-start');
const pauseBtn = document.getElementById('btn-pause');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlaySubtitle = document.getElementById('overlay-subtitle');
const finalScoreEl = document.getElementById('final-score');

// ── 初始化 ───────────────────────────────────
const game = new Game();
const renderer = new Renderer(mainCanvas, nextCanvas, holdCanvas);
const input = new InputManager();

let gameState = STATE.IDLE;
let lastDrop = 0;
let animFrameId = null;

// ── UI 更新 ──────────────────────────────────
function updateUI() {
    scoreEl.textContent = game.score.toLocaleString();
    levelEl.textContent = game.level;
    linesEl.textContent = game.lines;
    comboEl.textContent = game.comboCount > 1 ? `${game.comboCount}x` : '-';
}

function showOverlay(title, subtitle, score) {
    overlayTitle.textContent = title;
    overlaySubtitle.textContent = subtitle;
    if (score !== undefined) {
        finalScoreEl.textContent = score.toLocaleString();
        finalScoreEl.parentElement.style.display = '';
    } else {
        finalScoreEl.parentElement.style.display = 'none';
    }
    overlay.classList.add('active');
}

function hideOverlay() {
    overlay.classList.remove('active');
}

// ── 遊戲流程 ─────────────────────────────────
function startGame() {
    game.start();
    gameState = STATE.PLAYING;
    lastDrop = performance.now();
    hideOverlay();
    updateUI();
    input.start();
    Audio.start();
    startBtn.textContent = '🔄 重新開始';
    pauseBtn.textContent = '⏸ 暫停';
    pauseBtn.disabled = false;
    if (!animFrameId) loop();
}

function togglePause() {
    if (gameState === STATE.PLAYING) {
        gameState = STATE.PAUSED;
        pauseBtn.textContent = '▶ 繼續';
        showOverlay('⏸ 暫停', '按 P 或點擊繼續');
        Audio.pause();
    } else if (gameState === STATE.PAUSED) {
        gameState = STATE.PLAYING;
        lastDrop = performance.now();
        pauseBtn.textContent = '⏸ 暫停';
        hideOverlay();
        Audio.resume();
    }
}

function gameOver() {
    gameState = STATE.GAME_OVER;
    input.stop();
    Audio.gameOver();
    pauseBtn.disabled = true;
    showOverlay('💀 GAME OVER', '點擊 "重新開始" 再來一局', game.score);
}

// ── 遊戲主循環 ───────────────────────────────
function loop(now = performance.now()) {
    animFrameId = requestAnimationFrame(loop);

    if (gameState !== STATE.PLAYING) return;

    // 自動下落
    if (now - lastDrop > game.getDropInterval()) {
        const prevLines = game.lines;
        game.tick();
        lastDrop = now;

        if (game.lines > prevLines) {
            const cleared = game.lines - prevLines;
            Audio.clear(cleared);
        }

        if (game.isOver) {
            gameOver();
            renderer.render(game);
            updateUI();
            return;
        }
    }

    renderer.render(game);
    updateUI();
}

// ── 輸入綁定 ─────────────────────────────────
input.bind({
    left: () => {
        if (gameState !== STATE.PLAYING) return;
        if (game.moveLeft()) Audio.move();
    },
    right: () => {
        if (gameState !== STATE.PLAYING) return;
        if (game.moveRight()) Audio.move();
    },
    down: () => {
        if (gameState !== STATE.PLAYING) return;
        if (game.softDrop()) Audio.move();
    },
    rotate: () => {
        if (gameState !== STATE.PLAYING) return;
        if (game.rotate(1)) Audio.rotate();
    },
    rotateCCW: () => {
        if (gameState !== STATE.PLAYING) return;
        if (game.rotate(-1)) Audio.rotate();
    },
    drop: () => {
        if (gameState !== STATE.PLAYING) return;
        const prevLines = game.lines;
        game.hardDrop();
        Audio.drop();
        if (game.lines > prevLines) {
            Audio.clear(game.lines - prevLines);
        }
        if (game.isOver) {
            gameOver();
        }
        renderer.render(game);
        updateUI();
    },
    hold: () => {
        if (gameState !== STATE.PLAYING) return;
        if (game.hold()) Audio.hold();
    },
    pause: () => {
        if (gameState === STATE.PLAYING || gameState === STATE.PAUSED) {
            togglePause();
        }
    }
});

// ── 按鈕事件 ─────────────────────────────────
startBtn.addEventListener('click', () => {
    startGame();
});

pauseBtn.addEventListener('click', () => {
    if (gameState === STATE.PLAYING || gameState === STATE.PAUSED) {
        togglePause();
    }
});

// ── 觸控按鈕 ─────────────────────────────────
input.bindTouchButtons();

// ── 初始畫面 ─────────────────────────────────
renderer.render(game);
showOverlay('🧱 俄羅斯方塊', '點擊 "開始遊戲" 開始');
pauseBtn.disabled = true;
