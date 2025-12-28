/**
 * Matematik Penaltı - Top Fiziği
 * Şut yörüngesi, falso, gol tespiti
 */

class Ball {
    constructor(scene) {
        this.scene = scene;
        this.isMoving = false;
        this.position = { x: 0, y: 0.22, z: 11 };
        this.velocity = { x: 0, y: 0, z: 0 };
        this.spin = 0; // Falso değeri
        this.gravity = -15;
        this.airResistance = 0.99;
        this.groundLevel = 0.22;

        // Gol bilgileri
        this.goalWidth = 7.32;
        this.goalHeight = 2.44;
        this.goalZ = 0;
    }

    // Şut at
    shoot(power, targetX, targetY, curve) {
        this.reset();
        this.isMoving = true;
        this.spin = curve / 100; // -1 ile 1 arası

        // Hedef noktaya göre hız hesapla
        const distance = this.position.z - this.goalZ;
        const time = 0.8 - (power / 100) * 0.3; // 0.5 - 0.8 saniye

        // Başlangıç hızları
        this.velocity.z = -distance / time;
        this.velocity.x = (targetX - this.position.x) / time;

        // Y için parabolik yörünge
        // y = y0 + vy*t + 0.5*g*t^2
        // Hedefe ulaştığında y = targetY olacak şekilde başlangıç hızı
        this.velocity.y = (targetY - this.position.y - 0.5 * this.gravity * time * time) / time;

        // Güce göre hız çarpanı
        const powerMultiplier = 0.7 + (power / 100) * 0.6;
        this.velocity.x *= powerMultiplier;
        this.velocity.y *= powerMultiplier;
        this.velocity.z *= powerMultiplier;

        return this.animateBall();
    }

    // Top animasyonu
    animateBall() {
        return new Promise((resolve) => {
            const startTime = performance.now();
            const ballMesh = this.scene.ball;

            const animate = () => {
                if (!this.isMoving) {
                    resolve(this.checkGoal());
                    return;
                }

                const deltaTime = 0.016; // ~60fps

                // Fizik güncelle
                this.velocity.y += this.gravity * deltaTime;

                // Falso etkisi (hava direnci ile eğri)
                this.velocity.x += this.spin * 8 * deltaTime;

                // Hava direnci
                this.velocity.x *= this.airResistance;
                this.velocity.z *= this.airResistance;

                // Pozisyon güncelle
                this.position.x += this.velocity.x * deltaTime;
                this.position.y += this.velocity.y * deltaTime;
                this.position.z += this.velocity.z * deltaTime;

                // Yerle çarpışma
                if (this.position.y < this.groundLevel) {
                    this.position.y = this.groundLevel;
                    this.velocity.y = Math.abs(this.velocity.y) * 0.5;

                    // Sürtünme
                    this.velocity.x *= 0.8;
                    this.velocity.z *= 0.8;
                }

                // Top dönüşü
                if (ballMesh) {
                    ballMesh.rotation.x += this.velocity.z * 0.05;
                    ballMesh.rotation.y += this.spin * 0.1;
                    this.scene.setBallPosition(this.position.x, this.position.y, this.position.z);
                }

                // Bitiş kontrolleri
                if (this.position.z <= this.goalZ ||
                    this.position.z < -5 ||
                    Math.abs(this.position.x) > 15 ||
                    this.position.y > 10) {
                    this.isMoving = false;
                    resolve(this.checkGoal());
                    return;
                }

                // Durma kontrolü (çok yavaşladıysa)
                const speed = Math.sqrt(
                    this.velocity.x ** 2 +
                    this.velocity.y ** 2 +
                    this.velocity.z ** 2
                );

                if (speed < 0.5 && this.position.y <= this.groundLevel + 0.1) {
                    this.isMoving = false;
                    resolve(this.checkGoal());
                    return;
                }

                requestAnimationFrame(animate);
            };

            requestAnimationFrame(animate);
        });
    }

    // Gol kontrolü
    checkGoal() {
        const halfWidth = this.goalWidth / 2;

        // Kale içinde mi?
        const inGoal =
            this.position.z <= this.goalZ + 0.5 &&
            this.position.z >= this.goalZ - 2 &&
            this.position.x >= -halfWidth &&
            this.position.x <= halfWidth &&
            this.position.y >= 0 &&
            this.position.y <= this.goalHeight;

        return {
            isGoal: inGoal,
            position: { ...this.position },
            hitPost: this.checkPostHit()
        };
    }

    // Direk kontrolü
    checkPostHit() {
        const halfWidth = this.goalWidth / 2;
        const postRadius = 0.15;

        // Sol direk
        const leftPostDist = Math.sqrt(
            (this.position.x - (-halfWidth)) ** 2 +
            (this.position.z - this.goalZ) ** 2
        );

        // Sağ direk
        const rightPostDist = Math.sqrt(
            (this.position.x - halfWidth) ** 2 +
            (this.position.z - this.goalZ) ** 2
        );

        // Üst direk
        const crossbarHit =
            Math.abs(this.position.y - this.goalHeight) < postRadius * 2 &&
            this.position.x >= -halfWidth &&
            this.position.x <= halfWidth &&
            Math.abs(this.position.z - this.goalZ) < 0.3;

        return leftPostDist < postRadius * 2 ||
            rightPostDist < postRadius * 2 ||
            crossbarHit;
    }

    // Yörünge önizleme (hedef çizgisi)
    getTrajectoryPoints(power, targetX, targetY, curve, segments = 20) {
        const points = [];
        const startPos = { x: 0, y: 0.22, z: 11 };

        // Basit doğrusal önizleme
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const point = {
                x: startPos.x + (targetX - startPos.x) * t + curve / 100 * t * t * 2,
                y: startPos.y + (targetY - startPos.y) * t + Math.sin(t * Math.PI) * 0.5,
                z: startPos.z + (this.goalZ - startPos.z) * t
            };
            points.push(point);
        }

        return points;
    }

    // Kaleci ile çarpışma kontrolü
    checkGoalkeeperSave(goalkeeperX, goalkeeperY, goalkeeperReach = 1.5) {
        const distance = Math.sqrt(
            (this.position.x - goalkeeperX) ** 2 +
            (this.position.y - goalkeeperY) ** 2
        );

        return distance < goalkeeperReach;
    }

    // Sıfırla
    reset() {
        this.isMoving = false;
        this.position = { x: 0, y: 0.22, z: 11 };
        this.velocity = { x: 0, y: 0, z: 0 };
        this.spin = 0;

        if (this.scene) {
            this.scene.resetBall();
        }
    }
}

// Export
window.Ball = Ball;
