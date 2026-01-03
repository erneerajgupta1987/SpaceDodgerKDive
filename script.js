class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        
        this.score = 0;
        this.isRunning = false;
        this.animationId = null;
        this.lastTime = 0;
        
        // Game Entities
        this.player = null;
        this.obstacles = [];
        this.particles = [];
        
        // Configuration
        this.spawnRate = 1000;
        this.lastSpawn = 0;
        this.difficultyMultiplier = 1;
        
        // UI Elements
        this.scoreEl = document.getElementById('score');
        this.finalScoreEl = document.getElementById('final-score');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        
        // Event Listeners
        window.addEventListener('resize', () => this.resize());
        document.getElementById('start-btn').addEventListener('click', () => this.start());
        document.getElementById('restart-btn').addEventListener('click', () => this.start());
        
        // Input Handling
        this.input = { x: 0, y: 0 };
        window.addEventListener('mousemove', (e) => {
            this.input.x = e.clientX;
            this.input.y = e.clientY;
        });
        
        this.resize();
        this.drawBackground(); // Draw initial static background
    }

    resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
    }

    start() {
        this.isRunning = true;
        this.score = 0;
        this.obstacles = [];
        this.particles = [];
        this.difficultyMultiplier = 1;
        this.spawnRate = 1000;
        
        this.player = new Player(this.width / 2, this.height - 100);
        
        this.startScreen.classList.remove('active');
        this.startScreen.classList.add('hidden');
        this.gameOverScreen.classList.remove('active');
        this.gameOverScreen.classList.add('hidden');
        
        this.updateScore(0);
        this.animate(0);
    }

    gameOver() {
        this.isRunning = false;
        cancelAnimationFrame(this.animationId);
        
        this.finalScoreEl.innerText = Math.floor(this.score);
        this.gameOverScreen.classList.remove('hidden');
        setTimeout(() => this.gameOverScreen.classList.add('active'), 10);
    }

    updateScore(newScore) {
        this.score = newScore;
        this.scoreEl.innerText = Math.floor(this.score);
    }

    spawnObstacle(timestamp) {
        if (timestamp - this.lastSpawn > this.spawnRate) {
            const size = Math.random() * 30 + 20;
            const x = Math.random() * (this.width - size);
            const speed = (Math.random() * 2 + 3) * this.difficultyMultiplier;
            
            this.obstacles.push(new Obstacle(x, -size, size, speed));
            this.lastSpawn = timestamp;
            
            // Increase difficulty over time
            if (this.spawnRate > 200) this.spawnRate -= 5;
            this.difficultyMultiplier += 0.005;
        }
    }

    createExplosion(x, y, color) {
        for (let i = 0; i < 15; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    drawBackground() {
        this.ctx.fillStyle = '#050510';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Optional: Grid effect
        this.ctx.strokeStyle = 'rgba(0, 243, 255, 0.05)';
        this.ctx.lineWidth = 1;
        const gridSize = 50;
        
        for (let x = 0; x < this.width; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.height);
            this.ctx.stroke();
        }
        
        for (let y = 0; y < this.height; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }
    }

    animate(timestamp) {
        if (!this.isRunning) return;
        
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;
        
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.drawBackground();
        
        // Update & Draw Player
        if (this.player) {
            // Smooth follow mouse (lerp)
            this.player.x += (this.input.x - this.player.x) * 0.1;
            // keep player roughly at same Y or allow movement? Let's fix Y for now or allow slight movement
            // For simple dodger, usually just X, but let's allow full movement with limits
            this.player.y += (this.input.y - this.player.y) * 0.1;
            
            this.player.draw(this.ctx);
            this.player.updateParticles(this.ctx);
        }
        
        // Manage Obstacles
        this.spawnObstacle(timestamp);
        
        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obs = this.obstacles[i];
            obs.update();
            obs.draw(this.ctx);
            
            // Collision Detection
            const dist = Math.hypot(this.player.x - obs.x, this.player.y - obs.y);
            if (dist < this.player.size + obs.size) {
                this.createExplosion(this.player.x, this.player.y, '#00f3ff');
                this.createExplosion(obs.x, obs.y, '#ff00ff');
                this.gameOver();
            }
            
            // Remove off-screen
            if (obs.y > this.height + 50) {
                this.obstacles.splice(i, 1);
                this.updateScore(this.score + 10);
            }
        }
        
        // Manage Particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.update();
            p.draw(this.ctx);
            if (p.alpha <= 0) this.particles.splice(i, 1);
        }
        
        this.animationId = requestAnimationFrame((t) => this.animate(t));
    }
}

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 15;
        this.color = '#00f3ff';
        this.trail = [];
    }

    draw(ctx) {
        // Draw Trail
        ctx.beginPath();
        for (let i = 0; i < this.trail.length; i++) {
            const point = this.trail[i];
            ctx.lineTo(point.x, point.y);
        }
        ctx.strokeStyle = `rgba(0, 243, 255, 0.4)`;
        ctx.lineWidth = this.size;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Draw Ship Core
        ctx.shadowBlur = 20;
        ctx.shadowColor = this.color;
        
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        
        ctx.shadowBlur = 0; // Reset
    }

    updateParticles(ctx) {
        // Add trail point
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 10) this.trail.shift();
    }
}

class Obstacle {
    constructor(x, y, size, speed) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.speed = speed;
        this.color = '#ff00ff';
        this.rotation = 0;
        this.rotSpeed = (Math.random() - 0.5) * 0.1;
    }

    update() {
        this.y += this.speed;
        this.rotation += this.rotSpeed;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3;
        
        // Draw asteroid shape (rough circle)
        ctx.beginPath();
        // A simple polygon for asteroid look
        const sides = 6;
        for (let i = 0; i < sides; i++) {
            const angle = (i / sides) * Math.PI * 2;
            const r = this.size * (0.8 + Math.random() * 0.4); // Jiggle vertex slightly? Nah, keeps flickering. 
            // Better to pre-calculate shape in constructor if we want jaggedness.
            // For now, simpler shape:
            const px = Math.cos(angle) * this.size;
            const py = Math.sin(angle) * this.size;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        
        // Inner glow
        ctx.fillStyle = 'rgba(255, 0, 255, 0.2)';
        ctx.fill();
        
        ctx.restore();
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 10;
        this.vy = (Math.random() - 0.5) * 10;
        this.life = 1;
        this.color = color;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= 0.03;
        this.alpha = Math.max(0, this.life);
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// Initialize
const game = new Game();
