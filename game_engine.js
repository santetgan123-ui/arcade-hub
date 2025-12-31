/**
 * ARCADE HUB ENGINE - FIXED & OPTIMIZED
 * Fitur: Restart Fix, User Profile, Snake Logo
 * Author: Noval Abdillah
 */

// --- AUDIO SYSTEM ---
const AudioSys = {
    ctx: null,
    init() {
        if(!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    },
    beep(freq = 440, type = 'square', dur = 0.1) {
        if(!this.ctx) this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.frequency.value = freq;
        osc.type = type;
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
        osc.stop(this.ctx.currentTime + dur);
    }
};

// --- GAME MANAGER (Global Logic) ---
const GameManager = {
    activeGame: null,
    currentUser: "GUEST",

    init() {
        this.updateClock();
        setInterval(() => this.updateClock(), 1000);
        this.checkSession();
        console.log("System Ready: GameManager initialized");
    },

    updateClock() {
        const now = new Date();
        const time = now.toLocaleTimeString('en-US', { hour12: false });
        const clockEl = document.getElementById('system-clock');
        if(clockEl) clockEl.textContent = "SYSTEM TIME: " + time;
    },

    checkSession() {
        // 1. Coba cek session dari PHP (Online)
        fetch('check_session.php')
            .then(r => {
                if(!r.ok) throw new Error("Offline");
                return r.json();
            })
            .then(d => {
                if(d.logged_in) {
                    this.currentUser = d.username;
                    this.updateProfileUI(this.currentUser);
                } else {
                    this.checkLocalSession();
                }
            })
            .catch(() => {
                // 2. Jika gagal, cek Local Storage (Demo Mode)
                this.checkLocalSession();
            }); 
    },

    checkLocalSession() {
        const isDemo = sessionStorage.getItem('logged_in');
        if (isDemo) {
            this.currentUser = sessionStorage.getItem('username') || "PLAYER_1";
            this.updateProfileUI(this.currentUser);
        } else {
            // Jika tidak ada login sama sekali, lempar ke login
            window.location.href = 'login.html';
        }
    },

    updateProfileUI(username) {
        const nameEl = document.getElementById('profile-username');
        const idEl = document.getElementById('profile-id');
        
        if(nameEl) nameEl.textContent = username.toUpperCase();
        if(idEl) {
            // Buat ID unik palsu berdasarkan panjang nama biar terlihat keren
            const randomId = Math.floor(Math.random() * 9000) + 1000;
            idEl.textContent = "#USR-" + randomId;
        }
    },

    loadGame(gameId) {
        // Reset state game sebelumnya
        this.stopAllGames();

        // UI Switching
        document.getElementById('game-menu').classList.add('hidden');
        document.getElementById('game-playground').classList.remove('hidden');
        document.querySelectorAll('.game-view').forEach(el => el.classList.add('hidden'));
        
        const view = document.getElementById(`game-${gameId}-view`);
        if(view) view.classList.remove('hidden');

        document.getElementById('active-game-title').textContent = gameId.toUpperCase().replace('_', ' ');
        this.activeGame = gameId;
        
        // Init Game Baru
        if(gameId === 'stacker') Stacker.init();
        if(gameId === 'tictactoe') TicTacToe.init();
        if(gameId === 'snake') Snake.init();

        AudioSys.beep(600, 'sine', 0.2);
    },

    backToMenu() {
        this.stopAllGames();
        this.activeGame = null;
        document.getElementById('game-playground').classList.add('hidden');
        document.getElementById('game-menu').classList.remove('hidden');
        AudioSys.beep(300, 'sine', 0.2);
    },

    stopAllGames() {
        Stacker.stop();
        TicTacToe.stop();
        Snake.stop();
    }
};

// --- GAME 1: STACKER (Original Logic Restored) ---
const Stacker = {
    ROWS: 15, COLS: 7, 
    timer: null,
    currentRow: 0,
    speed: 150,
    col: 0, width: 3, dir: 1,
    prevBlock: { col: 0, width: 3 },
    isPlaying: false,

    init() {
        this.createBoard();
        const btn = document.getElementById('btn-stacker-action');
        
        // Hapus event listener lama agar tidak double
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);
        
        newBtn.onclick = () => this.action();
        
        // Setup Keyboard
        this.keyHandler = (e) => {
            if (GameManager.activeGame === 'stacker' && e.code === 'Space') {
                e.preventDefault();
                this.action();
            }
        };
        document.addEventListener('keydown', this.keyHandler);
        
        this.reset();
    },

    stop() {
        clearInterval(this.timer);
        this.isPlaying = false;
        document.removeEventListener('keydown', this.keyHandler);
    },

    createBoard() {
        const b = document.getElementById('stacker-board');
        if(!b) return;
        b.innerHTML = '';
        for(let r=0; r<this.ROWS; r++) {
            for(let c=0; c<this.COLS; c++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.id = `c-${r}-${c}`;
                if(this.ROWS - 1 - r === 9) cell.style.borderBottom = "1px dashed #555";
                b.appendChild(cell);
            }
        }
    },

    reset() {
        clearInterval(this.timer);
        this.currentRow = 0;
        this.speed = 150;
        this.width = 3;
        this.col = 2;
        this.prevBlock = { col: 0, width: 3 }; 
        this.isPlaying = false;
        
        const btn = document.getElementById('btn-stacker-action');
        if(btn) btn.textContent = "START GAME";
        
        const overlay = document.getElementById('stacker-overlay');
        if(overlay) overlay.classList.add('hidden');
        
        // Bersihkan Grid
        document.querySelectorAll('.cell').forEach(c => {
            c.className = 'cell';
            if(c.style.borderBottom) c.style.borderBottom = "1px dashed #555";
        });
    },

    action() {
        if(!this.isPlaying) {
            // START GAME
            this.reset(); // Pastikan bersih sebelum mulai
            this.isPlaying = true;
            document.getElementById('btn-stacker-action').textContent = "STACK!";
            this.loop();
        } else {
            // PLACE BLOCK
            this.place();
        }
    },

    loop() {
        clearInterval(this.timer);
        this.timer = setInterval(() => {
            this.move();
        }, this.speed);
    },

    move() {
        const rVisual = this.ROWS - 1 - this.currentRow;
        
        // Hapus visual lama
        for(let c=0; c<this.COLS; c++) {
            const cell = document.getElementById(`c-${rVisual}-${c}`);
            if(cell) cell.classList.remove('cell-moving');
        }

        // Logic Gerak
        this.col += this.dir;
        if(this.col < 0) { this.col = 0; this.dir = 1; }
        if(this.col + this.width > this.COLS) { this.col = this.COLS - this.width; this.dir = -1; }

        // Gambar visual baru
        for(let i=0; i<this.width; i++) {
            const cell = document.getElementById(`c-${rVisual}-${this.col+i}`);
            if(cell) cell.classList.add('cell-moving');
        }
    },

    place() {
        const rVisual = this.ROWS - 1 - this.currentRow;
        
        // Hitung Overlap
        let effectiveWidth = this.width;
        let effectiveCol = this.col;

        if (this.currentRow > 0) {
            const start = Math.max(this.col, this.prevBlock.col);
            const end = Math.min(this.col + this.width, this.prevBlock.col + this.prevBlock.width);
            effectiveWidth = end - start;
            effectiveCol = start;
        }

        // Hapus status moving
        for(let c=0; c<this.COLS; c++) {
            document.getElementById(`c-${rVisual}-${c}`).classList.remove('cell-moving');
        }

        // Cek Kalah
        if(effectiveWidth <= 0) {
            this.gameOver();
            return;
        }

        // Gambar permanen
        for(let i=0; i<effectiveWidth; i++) {
            document.getElementById(`c-${rVisual}-${effectiveCol+i}`).classList.add('cell-stacked');
        }
        
        AudioSys.beep(300 + (this.currentRow * 20), 'square', 0.05);

        // Next Level Logic
        this.currentRow++;
        this.prevBlock = { col: effectiveCol, width: effectiveWidth };
        this.width = effectiveWidth;
        this.speed = Math.max(50, this.speed * 0.92);

        if(this.currentRow >= this.ROWS) {
            this.win();
        } else {
            // Respawn
            clearInterval(this.timer);
            this.col = 0; 
            setTimeout(() => this.loop(), 250);
        }
    },

    gameOver() {
        clearInterval(this.timer);
        this.isPlaying = false;
        AudioSys.beep(100, 'sawtooth', 0.5);
        
        document.getElementById('stacker-msg').textContent = "GAME OVER";
        document.getElementById('stacker-overlay').classList.remove('hidden');
        
        // Ubah tombol jadi RETRY
        document.getElementById('btn-stacker-action').textContent = "RETRY";
    },

    win() {
        clearInterval(this.timer);
        this.isPlaying = false;
        AudioSys.beep(800, 'square', 0.1);
        AudioSys.beep(1000, 'square', 0.1);

        document.getElementById('stacker-msg').textContent = "JACKPOT!";
        document.getElementById('stacker-overlay').classList.remove('hidden');
        document.getElementById('btn-stacker-action').textContent = "PLAY AGAIN";
    }
};

// --- GAME 2: TIC TAC TOE (Standard) ---
const TicTacToe = {
    board: [],
    init() {
        const b = document.getElementById('ttt-board');
        if(!b) return;
        b.innerHTML = '';
        this.board = Array(9).fill(null);
        document.getElementById('ttt-status').textContent = "YOUR TURN (X)";
        
        for(let i=0; i<9; i++) {
            const c = document.createElement('div');
            c.className = 'ttt-cell';
            c.onclick = () => this.click(i);
            b.appendChild(c);
        }
        document.getElementById('btn-ttt-reset').onclick = () => this.init();
    },
    stop() {},
    click(i) {
        if(this.board[i] || this.checkWinner(this.board)) return;
        this.move(i, 'X');
        if(this.checkEnd()) return;
        document.getElementById('ttt-status').textContent = "AI THINKING...";
        setTimeout(() => {
            const best = this.minimax(this.board, 'O').idx;
            if(best !== undefined) this.move(best, 'O');
            this.checkEnd();
        }, 400);
    },
    move(i, p) {
        this.board[i] = p;
        const cells = document.querySelectorAll('.ttt-cell');
        if(cells[i]) {
            cells[i].textContent = p;
            cells[i].classList.add(p.toLowerCase());
            AudioSys.beep(p=='X'?400:200, 'sine', 0.1);
        }
    },
    checkEnd() {
        const w = this.checkWinner(this.board);
        const status = document.getElementById('ttt-status');
        if(w) { status.textContent = w === 'X' ? "YOU WIN!" : "AI WINS!"; return true; }
        if(!this.board.includes(null)) { status.textContent = "DRAW!"; return true; }
        status.textContent = "YOUR TURN";
        return false;
    },
    checkWinner(bd) {
        const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
        for(let c of wins) { if(bd[c[0]] && bd[c[0]]===bd[c[1]] && bd[c[0]]===bd[c[2]]) return bd[c[0]]; }
        return null;
    },
    minimax(newBd, player) {
        const avail = newBd.map((v,i)=>v===null?i:null).filter(v=>v!==null);
        if(this.checkWinner(newBd) === 'X') return {sc: -10};
        if(this.checkWinner(newBd) === 'O') return {sc: 10};
        if(avail.length===0) return {sc: 0};
        const moves = [];
        for(let i of avail) {
            newBd[i] = player;
            let res = this.minimax(newBd, player==='O'?'X':'O');
            moves.push({idx: i, sc: res.sc});
            newBd[i] = null;
        }
        return moves.reduce((best, m) => (player==='O' ? (m.sc > best.sc) : (m.sc < best.sc)) ? m : best, {sc: player==='O' ? -100 : 100});
    }
};

// --- GAME 3: SNAKE (With Reset Fix) ---
const Snake = {
    cvs: null, ctx: null,
    snake: [], apple: {}, dir: {}, nextDir: {},
    loopId: null, score: 0, isPlaying: false,

    init() {
        this.cvs = document.getElementById('snake-canvas');
        if(!this.cvs) return;
        this.ctx = this.cvs.getContext('2d');
        
        const btn = document.getElementById('btn-snake-start');
        btn.onclick = () => this.start();
        btn.textContent = "START GAME";
        btn.disabled = false;
        
        this.keyFn = (e) => {
            if(GameManager.activeGame !== 'snake' || !this.isPlaying) return;
            const key = e.key;
            if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(key)) e.preventDefault();
            
            if(key==='ArrowUp' && this.dir.y===0) this.nextDir = {x:0, y:-1};
            if(key==='ArrowDown' && this.dir.y===0) this.nextDir = {x:0, y:1};
            if(key==='ArrowLeft' && this.dir.x===0) this.nextDir = {x:-1, y:0};
            if(key==='ArrowRight' && this.dir.x===0) this.nextDir = {x:1, y:0};
        };
        window.addEventListener('keydown', this.keyFn);
        
        // Draw initial static screen
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0,0,400,400);
        this.ctx.fillStyle = '#0f0';
        this.ctx.font = '20px "Press Start 2P"';
        this.ctx.textAlign = "center";
        this.ctx.fillText("READY?", 200, 200);
    },

    stop() {
        if(this.loopId) clearInterval(this.loopId);
        this.isPlaying = false;
        window.removeEventListener('keydown', this.keyFn);
    },

    start() {
        if(this.loopId) clearInterval(this.loopId);
        
        // Reset Variables
        this.snake = [{x:10, y:10}, {x:10, y:11}, {x:10, y:12}];
        this.apple = this.randPos();
        this.dir = {x:0, y:-1};
        this.nextDir = {x:0, y:-1};
        this.score = 0;
        this.isPlaying = true;
        
        document.getElementById('snake-score').textContent = "0";
        document.getElementById('btn-snake-start').textContent = "RUNNING...";
        document.getElementById('btn-snake-start').disabled = true;
        
        this.loopId = setInterval(() => this.update(), 100);
    },

    update() {
        this.dir = this.nextDir;
        const head = {x: this.snake[0].x + this.dir.x, y: this.snake[0].y + this.dir.y};
        
        // Wrap Walls
        if(head.x < 0) head.x = 19;
        if(head.x > 19) head.x = 0;
        if(head.y < 0) head.y = 19;
        if(head.y > 19) head.y = 0;

        // Collision Self
        if(this.snake.some(s => s.x === head.x && s.y === head.y)) {
            this.gameOver();
            return;
        }

        this.snake.unshift(head);

        // Eat Apple
        if(head.x === this.apple.x && head.y === this.apple.y) {
            this.score += 10;
            document.getElementById('snake-score').textContent = this.score;
            this.apple = this.randPos();
            AudioSys.beep(600, 'square', 0.05);
        } else {
            this.snake.pop();
        }

        this.draw();
    },

    draw() {
        if(!this.ctx) return;
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0,0,400,400);
        
        this.ctx.fillStyle = '#ff0000';
        this.ctx.fillRect(this.apple.x*20, this.apple.y*20, 18, 18);

        this.ctx.fillStyle = '#00ff00';
        this.snake.forEach(s => {
            this.ctx.fillRect(s.x*20, s.y*20, 18, 18);
        });
    },

    gameOver() {
        clearInterval(this.loopId);
        this.isPlaying = false;
        AudioSys.beep(150, 'sawtooth', 0.5);
        
        // Draw Game Over Text
        this.ctx.fillStyle = 'rgba(0,0,0,0.7)';
        this.ctx.fillRect(0,0,400,400);
        this.ctx.fillStyle = '#ff0000';
        this.ctx.font = '30px "Press Start 2P"';
        this.ctx.textAlign = "center";
        this.ctx.fillText("GAME OVER", 200, 180);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '15px monospace';
        this.ctx.fillText("SCORE: " + this.score, 200, 220);

        // Reset Button
        const btn = document.getElementById('btn-snake-start');
        btn.textContent = "PLAY AGAIN";
        btn.disabled = false;
    },

    randPos() {
        return {
            x: Math.floor(Math.random()*20),
            y: Math.floor(Math.random()*20)
        };
    }
};

// --- BOOTSTRAP ---
window.addEventListener('load', () => {
    GameManager.init();
});
window.GameManager = GameManager;