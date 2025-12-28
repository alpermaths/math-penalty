/**
 * Matematik Penaltı - Kaleci AI
 */

class Goalkeeper {
    constructor(scene) {
        this.scene = scene;
        this.position = { x: 0, y: 0 };
        this.reactionTime = 0.3;
        this.speed = 8;
        this.reach = 1.8;
        this.jumpHeight = 2.2;
        this.difficulty = 0.5;
    }

    setDifficulty(answeredCorrectly) {
        if (answeredCorrectly) {
            this.difficulty = 0.3;
            this.reactionTime = 0.4;
            this.speed = 5;
            this.reach = 1.4;
        } else {
            this.difficulty = 0.8;
            this.reactionTime = 0.15;
            this.speed = 12;
            this.reach = 2.2;
        }
    }

    predictShot(targetX, targetY, power, curve) {
        const errorMargin = (1 - this.difficulty) * 2;
        const predictionError = (Math.random() - 0.5) * errorMargin;

        const predictedX = targetX + predictionError + (curve / 100) * 1.5;
        const predictedY = targetY + (Math.random() - 0.5) * 0.5;

        let diveDirection = 0;
        if (predictedX < -1) diveDirection = -1;
        else if (predictedX > 1) diveDirection = 1;
        else diveDirection = Math.random() > 0.5 ? -0.3 : 0.3;

        let jumpIntensity = predictedY > 1.5 ? 1 : (predictedY > 0.8 ? 0.6 : 0.2);

        return { direction: diveDirection, height: jumpIntensity, predictedX, predictedY };
    }

    react(targetX, targetY, power, curve) {
        return new Promise((resolve) => {
            const prediction = this.predictShot(targetX, targetY, power, curve);

            setTimeout(() => {
                if (this.scene) {
                    this.scene.goalkeeperDive(prediction.direction, prediction.height);
                }
                this.position.x = prediction.direction * 3;
                this.position.y = prediction.height * this.jumpHeight;

                resolve({ position: { ...this.position }, reach: this.reach, prediction });
            }, this.reactionTime * 1000);
        });
    }

    checkSave(ballPosition) {
        const distance = Math.sqrt(
            (ballPosition.x - this.position.x) ** 2 +
            (ballPosition.y - this.position.y) ** 2
        );
        return { saved: distance < this.reach, difficult: distance > this.reach * 0.7, distance };
    }

    reset() {
        this.position = { x: 0, y: 0 };
        this.difficulty = 0.5;
        if (this.scene) this.scene.resetGoalkeeper();
    }
}

window.Goalkeeper = Goalkeeper;
