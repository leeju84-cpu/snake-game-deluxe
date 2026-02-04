const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// 난이도별 속도 설정 (2024-06-04 개선)
const difficultySpeeds = {
    easy: 140,        // 유지
    normal: 110,      // easy와 hard의 중간값으로 완화
    hard: 90          // 기존 normal 수준으로 완화
};
let currentDifficulty = 'normal';
let gameSpeed = difficultySpeeds[currentDifficulty];

const gridSize = 30; // 1.5배 증가
const tileCount = canvas.width / gridSize;
let snake = [{x: 10, y: 10}];
let direction = {x: 0, y: 0};
let food = {x: 5, y: 5};
let gameOver = false;
let score = 0;
let fireworks = [];
let ranking = [];
let gameLoopTimer = null;

function drawRoundedRect(x, y, w, h, r, color, shadow = false) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (shadow) {
        ctx.shadowColor = "#0f08";
        ctx.shadowBlur = 10;
    }
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
}

function drawSnake() {
    for (let i = snake.length - 1; i >= 0; i--) {
        let part = snake[i];
        let grad = ctx.createLinearGradient(
            part.x * gridSize, part.y * gridSize,
            (part.x + 1) * gridSize, (part.y + 1) * gridSize
        );
        grad.addColorStop(0, i === 0 ? "#8ef6e4" : "#43cea2");
        grad.addColorStop(1, i === 0 ? "#43cea2" : "#185a9d");
        drawRoundedRect(
            part.x * gridSize + 3, part.y * gridSize + 3,
            gridSize - 6, gridSize - 6, 10, grad, true
        );
    }
}

function drawFood() {
    // Pulsing animation
    let pulse = 0.7 + 0.3 * Math.sin(Date.now() / 120);
    ctx.save();
    ctx.shadowColor = "#ffe066";
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(
        food.x * gridSize + gridSize / 2,
        food.y * gridSize + gridSize / 2,
        (gridSize / 2 - 5) * pulse, 0, Math.PI * 2
    );
    ctx.fillStyle = "#ffe066";
    ctx.fill();
    ctx.restore();
    // Sparkle
    for (let i = 0; i < 8; i++) {
        let angle = (Math.PI * 2 / 8) * i + Date.now() / 400;
        let x = food.x * gridSize + gridSize / 2 + Math.cos(angle) * 13 * pulse;
        let y = food.y * gridSize + gridSize / 2 + Math.sin(angle) * 13 * pulse;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#fffbe0";
        ctx.fill();
    }
}

function drawFireworks() {
    fireworks.forEach(fw => {
        fw.particles.forEach(p => {
            ctx.save();
            ctx.globalAlpha = p.life / fw.life;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 12;
            ctx.fill();
            ctx.restore();
        });
    });
}

function updateFireworks() {
    fireworks.forEach(fw => {
        fw.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.12; // gravity
            p.life--;
        });
        fw.particles = fw.particles.filter(p => p.life > 0);
        fw.life--;
    });
    fireworks = fireworks.filter(fw => fw.life > 0 && fw.particles.length > 0);
}

function triggerFirework(x, y) {
    let colors = ["#ffe066", "#ff6f3c", "#6c63ff", "#43cea2", "#8ef6e4"];
    let particles = [];
    for (let i = 0; i < 22; i++) {
        let angle = (Math.PI * 2 / 22) * i;
        let speed = 2.5 + Math.random() * 2.5;
        particles.push({
            x: x * gridSize + gridSize / 2,
            y: y * gridSize + gridSize / 2,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: colors[Math.floor(Math.random() * colors.length)],
            life: 20 + Math.random() * 10
        });
    }
    fireworks.push({particles, life: 26});
}

function drawScore() {
    ctx.save();
    ctx.font = 'bold 26px Arial';
    ctx.fillStyle = '#ffe066';
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 4;
    ctx.fillText('Score: ' + score, 18, 38);
    ctx.restore();
}

function drawGameOver() {
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 60px Arial';
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 10;
    ctx.fillText('Game Over', 120, 300);
    ctx.font = 'bold 32px Arial';
    ctx.fillStyle = '#ffe066';
    ctx.fillText('Score: ' + score, 240, 360);
    ctx.fillStyle = '#fff';
    ctx.font = '24px Arial';
    ctx.fillText('Refresh to restart', 180, 410);
    ctx.restore();
}

function drawBackground() {
    let grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, "#232526");
    grad.addColorStop(1, "#414345");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function draw() {
    drawBackground();
    drawSnake();
    drawFood();
    drawFireworks();
    drawScore();
}

function moveSnake() {
    if (direction.x === 0 && direction.y === 0) return;
    const head = {x: snake[0].x + direction.x, y: snake[0].y + direction.y};
    // Wall collision
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        gameOver = true;
        return;
    }
    // Self collision
    if (snake.some(part => part.x === head.x && part.y === head.y)) {
        gameOver = true;
        return;
    }
    snake.unshift(head);
    // Food collision
    if (head.x === food.x && head.y === food.y) {
        score++;
        triggerFirework(food.x, food.y);
        placeFood();
    } else {
        snake.pop();
    }
}

function placeFood() {
    let newFood;
    do {
        newFood = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
    } while (snake.some(part => part.x === newFood.x && part.y === newFood.y));
    food = newFood;
}

function updateRanking() {
    // Load, update, and display ranking
    let stored = localStorage.getItem('snake_ranking');
    ranking = stored ? JSON.parse(stored) : [];
    ranking.push(score);
    ranking = ranking.sort((a, b) => b - a).slice(0, 5);
    localStorage.setItem('snake_ranking', JSON.stringify(ranking));
    let html = "<b>Top 5 Ranking</b><br>";
    ranking.forEach((s, i) => {
        html += `${i + 1}. ${s}<br>`;
    });
    document.getElementById('ranking').innerHTML = html;
}

function gameLoop() {
    if (gameOver) {
        updateFireworks();
        draw();
        drawGameOver();
        updateRanking();
        return;
    }
    moveSnake();
    updateFireworks();
    draw();
    gameLoopTimer = setTimeout(gameLoop, gameSpeed);
}

document.addEventListener('keydown', e => {
    switch (e.key) {
        case 'ArrowUp': if (direction.y !== 1) direction = {x: 0, y: -1}; break;
        case 'ArrowDown': if (direction.y !== -1) direction = {x: 0, y: 1}; break;
        case 'ArrowLeft': if (direction.x !== 1) direction = {x: -1, y: 0}; break;
        case 'ArrowRight': if (direction.x !== -1) direction = {x: 1, y: 0}; break;
    }
});

document.getElementById('difficulty-select').addEventListener('change', function() {
    currentDifficulty = this.value;
    gameSpeed = difficultySpeeds[currentDifficulty];
    // 게임 재시작
    resetGame();
});

function resetGame() {
    if (gameLoopTimer) clearTimeout(gameLoopTimer);
    snake = [{x: 10, y: 10}];
    direction = {x: 0, y: 0};
    food = {x: 5, y: 5};
    gameOver = false;
    score = 0;
    fireworks = [];
    draw();
    gameLoop();
}

draw();
gameLoop();

// 초기 랭킹 표시
(function showRankingOnStart() {
    let stored = localStorage.getItem('snake_ranking');
    ranking = stored ? JSON.parse(stored) : [];
    let html = "<b>Top 5 Ranking</b><br>";
    ranking.forEach((s, i) => {
        html += `${i + 1}. ${s}<br>`;
    });
    document.getElementById('ranking').innerHTML = html;
})();
