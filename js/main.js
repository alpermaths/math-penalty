/**
 * Matematik Penaltı - Ana Oyun Döngüsü
 */

class Game {
    constructor() {
        this.scene = null;
        this.ball = null;
        this.goalkeeper = null;
        this.ui = null;

        this.players = [];
        this.currentPlayerIndex = 0;
        this.currentRound = 1;
        this.totalRounds = 5;
        this.timeLimit = 15;

        this.state = 'start'; // start, question, shot, result, gameover
        this.answeredCorrectly = false;

        this.init();
    }

    init() {
        // 3D Sahne
        const container = document.getElementById('game-container');
        this.scene = new GameScene(container);

        // Oyun bileşenleri
        this.ball = new Ball(this.scene);
        this.goalkeeper = new Goalkeeper(this.scene);
        this.ui = new GameUI();

        // Event listener'lar
        this.ui.elements.startBtn.addEventListener('click', () => this.startGame());
        this.ui.elements.restartBtn.addEventListener('click', () => this.restartGame());
    }

    startGame() {
        const playerData = this.ui.getPlayerData();

        this.players = playerData.map(p => ({
            name: p.name,
            color: p.color,
            score: 0
        }));

        this.currentPlayerIndex = 0;
        this.currentRound = 1;

        // İlk oyuncunun forma rengini ayarla
        this.updateShooterJersey();

        this.ui.updateScoreboard(this.players, this.currentPlayerIndex, this.currentRound, this.totalRounds);
        this.nextTurn();
    }

    updateShooterJersey() {
        const player = this.players[this.currentPlayerIndex];
        // Hex string'i Three.js renk değerine çevir
        const colorInt = parseInt(player.color.replace('#', ''), 16);
        this.scene.setShooterJersey(colorInt);
    }

    nextTurn() {
        if (this.currentRound > this.totalRounds) {
            this.endGame();
            return;
        }

        // Sıfırla
        this.ball.reset();
        this.goalkeeper.reset();

        // Şutçu formasını güncelle
        this.updateShooterJersey();

        // Soru göster
        const question = QuestionBank.getRandomQuestion();
        const player = this.players[this.currentPlayerIndex];

        this.ui.showQuestion(question, player.name, player.color, this.timeLimit, (correct) => {
            this.answeredCorrectly = correct;
            this.goalkeeper.setDifficulty(correct);
            this.showShotPhase();
        });
    }

    showShotPhase() {
        const player = this.players[this.currentPlayerIndex];
        this.ui.showShotControls(player.name, player.color);
        this.ui.updateScoreboard(this.players, this.currentPlayerIndex, this.currentRound, this.totalRounds);

        this.ui.startPowerBar((power, target, curve) => {
            this.executeShot(power, target, curve);
        });
    }

    async executeShot(power, target, curve) {
        // Şutçu animasyonu
        this.scene.shooterKick();

        // Kaleci tepkisi (paralel)
        const goalkeeperPromise = this.goalkeeper.react(target.x, target.y, power, curve);

        // Top hareketi
        await new Promise(resolve => setTimeout(resolve, 200));
        const ballResult = await this.ball.shoot(power, target.x, target.y, curve);

        // Kaleci sonucu
        const gkResult = await goalkeeperPromise;

        // Gol kontrolü
        let isGoal = ballResult.isGoal;

        // Kaleci kurtardı mı?
        if (isGoal) {
            const saveCheck = this.goalkeeper.checkSave(ballResult.position);
            if (saveCheck.saved) {
                isGoal = false;
            }
        }

        // Sonuç ve kutlama animasyonları
        if (isGoal) {
            this.players[this.currentPlayerIndex].score++;
            this.ui.showResult(true, this.answeredCorrectly ? 'Matematik bildin, gol attın!' : 'Yanlış cevap ama yine de gol!');
            // Gol kutlaması - taraftar animasyonu ve konfeti
            this.scene.celebrateGoal();
        } else if (ballResult.hitPost) {
            this.ui.showResult(false, 'Direk! Çok az kaldı...');
        } else {
            this.ui.showResult(false, 'Kaleci kurtardı!');
            // Kaleci topu tuttu göster
            this.scene.showCaughtBall();
        }

        // Skor güncelle
        this.ui.updateScoreboard(this.players, this.currentPlayerIndex, this.currentRound, this.totalRounds);

        // Sonraki oyuncuya geç
        setTimeout(() => {
            this.currentPlayerIndex++;
            if (this.currentPlayerIndex >= this.players.length) {
                this.currentPlayerIndex = 0;
                this.currentRound++;
            }
            this.nextTurn();
        }, 2500);
    }

    endGame() {
        this.ui.showGameOver(this.players);
    }

    restartGame() {
        this.players = [];
        this.currentPlayerIndex = 0;
        this.currentRound = 1;
        this.ui.showScreen('start');
    }
}

// Oyunu başlat
document.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
});
