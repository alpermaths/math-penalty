/**
 * Matematik Penaltı - Soru Havuzu
 * Ortaokul seviyesi matematik soruları
 */

const QuestionBank = {
    // Soru kategorileri
    categories: {
        ADDITION: 'addition',
        SUBTRACTION: 'subtraction',
        MULTIPLICATION: 'multiplication',
        DIVISION: 'division',
        MIXED: 'mixed'
    },

    // Rastgele sayı üret
    randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    // Cevapları karıştır
    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    },

    // Yanlış cevaplar üret
    generateWrongAnswers(correctAnswer, count = 3) {
        const wrongs = new Set();
        const range = Math.max(10, Math.abs(correctAnswer) * 0.5);

        while (wrongs.size < count) {
            let wrong;
            const variation = this.randomInt(1, Math.ceil(range));

            if (Math.random() > 0.5) {
                wrong = correctAnswer + variation;
            } else {
                wrong = correctAnswer - variation;
            }

            if (wrong !== correctAnswer && !wrongs.has(wrong)) {
                wrongs.add(wrong);
            }
        }

        return Array.from(wrongs);
    },

    // Toplama sorusu
    generateAddition() {
        const a = this.randomInt(10, 99);
        const b = this.randomInt(10, 99);
        const answer = a + b;

        return {
            question: `${a} + ${b} = ?`,
            answer: answer,
            wrongAnswers: this.generateWrongAnswers(answer)
        };
    },

    // Çıkarma sorusu
    generateSubtraction() {
        const a = this.randomInt(50, 150);
        const b = this.randomInt(10, a - 1);
        const answer = a - b;

        return {
            question: `${a} - ${b} = ?`,
            answer: answer,
            wrongAnswers: this.generateWrongAnswers(answer)
        };
    },

    // Çarpma sorusu
    generateMultiplication() {
        const a = this.randomInt(2, 12);
        const b = this.randomInt(2, 12);
        const answer = a * b;

        return {
            question: `${a} × ${b} = ?`,
            answer: answer,
            wrongAnswers: this.generateWrongAnswers(answer)
        };
    },

    // Bölme sorusu
    generateDivision() {
        const b = this.randomInt(2, 12);
        const answer = this.randomInt(2, 12);
        const a = b * answer;

        return {
            question: `${a} ÷ ${b} = ?`,
            answer: answer,
            wrongAnswers: this.generateWrongAnswers(answer)
        };
    },

    // Karışık işlem sorusu
    generateMixed() {
        const type = this.randomInt(1, 4);

        // İşlem sırası sorusu
        if (type === 1) {
            const a = this.randomInt(2, 10);
            const b = this.randomInt(2, 5);
            const c = this.randomInt(2, 5);
            const answer = a + b * c;

            return {
                question: `${a} + ${b} × ${c} = ?`,
                answer: answer,
                wrongAnswers: this.generateWrongAnswers(answer)
            };
        }

        // Parantezli işlem
        if (type === 2) {
            const a = this.randomInt(2, 10);
            const b = this.randomInt(2, 10);
            const c = this.randomInt(2, 5);
            const answer = (a + b) * c;

            return {
                question: `(${a} + ${b}) × ${c} = ?`,
                answer: answer,
                wrongAnswers: this.generateWrongAnswers(answer)
            };
        }

        // Kare hesabı
        if (type === 3) {
            const a = this.randomInt(2, 12);
            const answer = a * a;

            return {
                question: `${a}² = ?`,
                answer: answer,
                wrongAnswers: this.generateWrongAnswers(answer)
            };
        }

        // Yüzde hesabı
        const percent = [10, 20, 25, 50][this.randomInt(0, 3)];
        const base = this.randomInt(2, 20) * (100 / percent);
        const answer = (base * percent) / 100;

        return {
            question: `${base}'in %${percent}'i = ?`,
            answer: answer,
            wrongAnswers: this.generateWrongAnswers(answer)
        };
    },

    // Rastgele soru getir
    getRandomQuestion() {
        const types = [
            this.generateAddition.bind(this),
            this.generateSubtraction.bind(this),
            this.generateMultiplication.bind(this),
            this.generateDivision.bind(this),
            this.generateMixed.bind(this)
        ];

        const generator = types[this.randomInt(0, types.length - 1)];
        const questionData = generator();

        // Cevapları karıştır
        const allAnswers = [questionData.answer, ...questionData.wrongAnswers];
        const shuffledAnswers = this.shuffleArray(allAnswers);

        return {
            question: questionData.question,
            correctAnswer: questionData.answer,
            options: shuffledAnswers
        };
    }
};

// Export for use
window.QuestionBank = QuestionBank;
