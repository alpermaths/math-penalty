/**
 * Matematik Penaltı - UI Yönetimi
 */

class GameUI {
    constructor() {
        this.screens = {
            start: document.getElementById('start-screen'),
            question: document.getElementById('question-screen'),
            shot: document.getElementById('shot-screen'),
            gameover: document.getElementById('gameover-screen')
        };

        this.elements = {
            playerCount: document.querySelectorAll('.count-btn'),
            playerNames: document.getElementById('player-names'),
            startBtn: document.getElementById('start-game-btn'),
            questionText: document.getElementById('question-text'),
            answerOptions: document.getElementById('answer-options'),
            timerText: document.querySelector('.timer-text'),
            timerProgress: document.querySelector('.timer-progress'),
            currentPlayer: document.querySelector('.current-player'),
            powerFill: document.querySelector('.power-fill'),
            powerValue: document.querySelector('.power-value'),
            goalZones: document.querySelectorAll('.goal-zone'),
            curveSlider: document.getElementById('curve-slider'),
            curveValue: document.querySelector('.curve-value'),
            shootBtn: document.getElementById('shoot-btn'),
            scoresContainer: document.getElementById('scores-container'),
            currentRound: document.getElementById('current-round'),
            totalRounds: document.getElementById('total-rounds'),
            resultPopup: document.getElementById('result-popup'),
            finalScores: document.getElementById('final-scores'),
            winnerDisplay: document.getElementById('winner-display'),
            restartBtn: document.getElementById('restart-btn')
        };

        this.playerColors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#95E1D3'];
        this.selectedPlayerCount = 2;
        this.selectedZone = 'mc';
        this.currentPower = 0;
        this.powerDirection = 1;
        this.powerInterval = null;

        this.setupEventListeners();
    }

    setupEventListeners() {
        // Oyuncu sayısı seçimi
        this.elements.playerCount.forEach(btn => {
            btn.addEventListener('click', () => {
                this.elements.playerCount.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.selectedPlayerCount = parseInt(btn.dataset.count);
                this.updatePlayerInputs();
            });
        });

        // Yön seçimi
        this.elements.goalZones.forEach(zone => {
            zone.addEventListener('click', () => {
                this.elements.goalZones.forEach(z => z.classList.remove('selected'));
                zone.classList.add('selected');
                this.selectedZone = zone.dataset.zone;
            });
        });

        // Falso slider
        this.elements.curveSlider.addEventListener('input', (e) => {
            this.elements.curveValue.textContent = e.target.value;
        });
    }

    updatePlayerInputs() {
        const container = this.elements.playerNames;
        container.innerHTML = '';

        const teams = [
            { value: '#E30613', name: '🔴 Galatasaray' },
            { value: '#1C3D7A', name: '🔵 Fenerbahçe' },
            { value: '#000000', name: '⚫ Beşiktaş' },
            { value: '#004B8D', name: '🔵 Trabzonspor' },
            { value: '#FF6B6B', name: '🔴 Kırmızı Takım' },
            { value: '#4ECDC4', name: '🟢 Yeşil Takım' },
            { value: '#FFE66D', name: '🟡 Sarı Takım' },
            { value: '#9B59B6', name: '🟣 Mor Takım' }
        ];

        const defaultSelections = [4, 5, 6, 7]; // Index for default colors

        for (let i = 0; i < this.selectedPlayerCount; i++) {
            const div = document.createElement('div');
            div.className = 'player-input';

            let selectOptions = teams.map((team, idx) =>
                `<option value="${team.value}" ${idx === defaultSelections[i] ? 'selected' : ''}>${team.name}</option>`
            ).join('');

            div.innerHTML = `
                <select class="team-selector" data-player="${i}">
                    ${selectOptions}
                </select>
                <input type="text" placeholder="Oyuncu ${i + 1}" maxlength="12" data-player="${i}">
            `;
            container.appendChild(div);
        }
    }

    getPlayerData() {
        const inputs = this.elements.playerNames.querySelectorAll('input');
        const selects = this.elements.playerNames.querySelectorAll('.team-selector');

        return Array.from(inputs).map((input, i) => ({
            name: input.value.trim() || `Oyuncu ${i + 1}`,
            color: selects[i].value
        }));
    }

    showScreen(screenName) {
        Object.values(this.screens).forEach(s => s.classList.remove('active'));
        if (this.screens[screenName]) {
            this.screens[screenName].classList.add('active');
        }
    }

    getPlayerNames() {
        // Backward compatibility - returns just names
        return this.getPlayerData().map(p => p.name);
    }

    showQuestion(question, playerName, playerColor, timeLimit, onAnswer) {
        this.showScreen('question');
        this.elements.questionText.textContent = question.question;
        this.elements.currentPlayer.textContent = playerName;
        this.elements.currentPlayer.style.background = playerColor;

        // Cevap butonları
        this.elements.answerOptions.innerHTML = '';
        question.options.forEach(option => {
            const btn = document.createElement('button');
            btn.className = 'answer-btn';
            btn.textContent = option;
            btn.addEventListener('click', () => {
                clearInterval(this.timerInterval);
                const isCorrect = option === question.correctAnswer;
                btn.classList.add(isCorrect ? 'correct' : 'wrong');

                if (!isCorrect) {
                    const correctBtn = Array.from(this.elements.answerOptions.children)
                        .find(b => parseInt(b.textContent) === question.correctAnswer);
                    if (correctBtn) correctBtn.classList.add('correct');
                }

                setTimeout(() => onAnswer(isCorrect), 800);
            });
            this.elements.answerOptions.appendChild(btn);
        });

        // Zamanlayıcı
        let timeLeft = timeLimit;
        this.elements.timerText.textContent = timeLeft;
        this.elements.timerProgress.style.strokeDashoffset = '0';
        this.elements.timerProgress.classList.remove('warning', 'danger');

        const circumference = 283;
        this.timerInterval = setInterval(() => {
            timeLeft--;
            this.elements.timerText.textContent = timeLeft;
            const offset = ((timeLimit - timeLeft) / timeLimit) * circumference;
            this.elements.timerProgress.style.strokeDashoffset = offset;

            if (timeLeft <= 5) this.elements.timerProgress.classList.add('danger');
            else if (timeLeft <= 10) this.elements.timerProgress.classList.add('warning');

            if (timeLeft <= 0) {
                clearInterval(this.timerInterval);
                onAnswer(false);
            }
        }, 1000);
    }

    showShotControls(playerName, playerColor) {
        this.showScreen('shot');
        this.resetShotControls();
    }

    startPowerBar(onStop) {
        this.currentPower = 0;
        this.powerDirection = 1;

        this.powerInterval = setInterval(() => {
            this.currentPower += this.powerDirection * 2;
            if (this.currentPower >= 100 || this.currentPower <= 0) {
                this.powerDirection *= -1;
            }
            this.elements.powerFill.style.width = `${this.currentPower}%`;
            this.elements.powerValue.textContent = `${Math.round(this.currentPower)}%`;
        }, 30);

        const stopHandler = () => {
            clearInterval(this.powerInterval);
            this.elements.shootBtn.removeEventListener('click', stopHandler);
            onStop(this.currentPower, this.getTargetPosition(), parseInt(this.elements.curveSlider.value));
        };

        this.elements.shootBtn.addEventListener('click', stopHandler);
    }

    getTargetPosition() {
        const zoneMap = {
            'tl': { x: -2.5, y: 2 }, 'tc': { x: 0, y: 2.2 }, 'tr': { x: 2.5, y: 2 },
            'ml': { x: -3, y: 1.2 }, 'mc': { x: 0, y: 1.2 }, 'mr': { x: 3, y: 1.2 },
            'bl': { x: -2.5, y: 0.3 }, 'bc': { x: 0, y: 0.3 }, 'br': { x: 2.5, y: 0.3 }
        };
        return zoneMap[this.selectedZone] || { x: 0, y: 1.2 };
    }

    resetShotControls() {
        this.currentPower = 0;
        this.elements.powerFill.style.width = '0%';
        this.elements.powerValue.textContent = '0%';
        this.elements.curveSlider.value = 0;
        this.elements.curveValue.textContent = '0';
        this.elements.goalZones.forEach(z => z.classList.remove('selected'));
        document.querySelector('[data-zone="mc"]').classList.add('selected');
        this.selectedZone = 'mc';
    }

    updateScoreboard(players, currentPlayerIndex, round, totalRounds) {
        this.elements.scoresContainer.innerHTML = '';
        players.forEach((player, i) => {
            const div = document.createElement('div');
            div.className = `score-row ${i === currentPlayerIndex ? 'active' : ''}`;
            div.innerHTML = `
                <span class="name">
                    <span class="color-dot" style="background: ${player.color}"></span>
                    ${player.name}
                </span>
                <span class="points">${player.score}</span>
            `;
            this.elements.scoresContainer.appendChild(div);
        });

        this.elements.currentRound.textContent = round;
        this.elements.totalRounds.textContent = totalRounds;
    }

    showResult(isGoal, message) {
        const popup = this.elements.resultPopup;
        popup.querySelector('.result-icon').textContent = isGoal ? '⚽🎉' : '😢';
        popup.querySelector('.result-text').textContent = isGoal ? 'GOL!' : 'KURTARIŞ!';
        popup.querySelector('.result-detail').textContent = message;
        popup.classList.add('active');

        setTimeout(() => popup.classList.remove('active'), 2000);
    }

    showGameOver(players) {
        this.showScreen('gameover');
        const sorted = [...players].sort((a, b) => b.score - a.score);

        this.elements.finalScores.innerHTML = '';
        const medals = ['🥇', '🥈', '🥉', ''];

        sorted.forEach((player, i) => {
            const div = document.createElement('div');
            div.className = `final-score-row ${i === 0 ? 'winner' : ''}`;
            div.innerHTML = `
                <span class="rank">${medals[i] || `${i + 1}.`}</span>
                <span class="name">${player.name}</span>
                <span class="score">${player.score}</span>
            `;
            this.elements.finalScores.appendChild(div);
        });

        this.elements.winnerDisplay.textContent = `🏆 ${sorted[0].name} kazandı!`;
    }
}

window.GameUI = GameUI;
