// ============================================================
// input.js — 鍵盤 & 觸控輸入管理 (含 DAS)
// ============================================================

const DAS_DELAY = 170;  // ms 延遲
const DAS_RATE = 50;    // ms 連續移動速率

export class InputManager {
    constructor() {
        this.actions = {};
        this._dasTimer = null;
        this._dasKey = null;
        this._keyState = {};
        this._boundKeyDown = this._onKeyDown.bind(this);
        this._boundKeyUp = this._onKeyUp.bind(this);
    }

    /**
     * 綁定動作回呼
     * @param {Object} map - { left, right, down, rotate, rotateCCW, drop, hold, pause }
     */
    bind(map) {
        this.actions = map;
    }

    start() {
        document.addEventListener('keydown', this._boundKeyDown);
        document.addEventListener('keyup', this._boundKeyUp);
    }

    stop() {
        document.removeEventListener('keydown', this._boundKeyDown);
        document.removeEventListener('keyup', this._boundKeyUp);
        this._clearDAS();
    }

    _onKeyDown(e) {
        if (e.repeat && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowDown')) {
            return; // 用 DAS 取代原生鍵盤重複
        }

        switch (e.key) {
            case 'ArrowLeft':
                e.preventDefault();
                this.actions.left?.();
                this._startDAS('left');
                break;
            case 'ArrowRight':
                e.preventDefault();
                this.actions.right?.();
                this._startDAS('right');
                break;
            case 'ArrowDown':
                e.preventDefault();
                this.actions.down?.();
                this._startDAS('down');
                break;
            case 'ArrowUp':
                e.preventDefault();
                this.actions.rotate?.();
                break;
            case 'z': case 'Z':
                e.preventDefault();
                this.actions.rotateCCW?.();
                break;
            case ' ':
                e.preventDefault();
                this.actions.drop?.();
                break;
            case 'Shift':
                e.preventDefault();
                this.actions.hold?.();
                break;
            case 'c': case 'C':
                e.preventDefault();
                this.actions.hold?.();
                break;
            case 'p': case 'P': case 'Escape':
                e.preventDefault();
                this.actions.pause?.();
                break;
        }
    }

    _onKeyUp(e) {
        if (e.key === 'ArrowLeft' && this._dasKey === 'left') this._clearDAS();
        if (e.key === 'ArrowRight' && this._dasKey === 'right') this._clearDAS();
        if (e.key === 'ArrowDown' && this._dasKey === 'down') this._clearDAS();
    }

    _startDAS(action) {
        this._clearDAS();
        this._dasKey = action;
        this._dasTimer = setTimeout(() => {
            this._dasTimer = setInterval(() => {
                this.actions[action]?.();
            }, DAS_RATE);
        }, DAS_DELAY);
    }

    _clearDAS() {
        if (this._dasTimer) {
            clearTimeout(this._dasTimer);
            clearInterval(this._dasTimer);
            this._dasTimer = null;
        }
        this._dasKey = null;
    }

    // ── 觸控按鈕綁定 ──────────────────────────
    bindTouchButtons() {
        const btnMap = {
            'btn-left': 'left',
            'btn-right': 'right',
            'btn-down': 'down',
            'btn-rotate': 'rotate',
            'btn-drop': 'drop',
            'btn-hold': 'hold'
        };

        for (const [id, action] of Object.entries(btnMap)) {
            const btn = document.getElementById(id);
            if (!btn) continue;

            // Touch
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.actions[action]?.();
                if (action === 'left' || action === 'right' || action === 'down') {
                    this._startDAS(action);
                }
            }, { passive: false });

            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                if ((action === 'left' || action === 'right' || action === 'down') && this._dasKey === action) {
                    this._clearDAS();
                }
            }, { passive: false });

            // Click fallback
            btn.addEventListener('mousedown', (e) => {
                e.preventDefault();
                this.actions[action]?.();
            });
        }
    }
}
