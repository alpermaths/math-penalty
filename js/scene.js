/**
 * Matematik Penaltı - 3D Sahne Yönetimi v2
 * Geliştirilmiş görseller: yakın kamera, animasyonlu taraftarlar, gerçekçi oyuncular
 */

class GameScene {
    constructor(container) {
        this.container = container;
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.ball = null;
        this.goalkeeper = null;
        this.shooter = null;
        this.goal = null;
        this.fans = [];
        this.confetti = [];

        // Takım renkleri
        this.shooterJerseyColor = 0x4444ff;
        this.goalkeeperJerseyColor = 0xff8800;

        this.init();
    }

    init() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB);
        this.scene.fog = new THREE.Fog(0x87CEEB, 30, 100);

        // KAMERA - Kaleye yakın, daha iyi açı
        this.camera = new THREE.PerspectiveCamera(
            50,
            window.innerWidth / window.innerHeight,
            0.1,
            500
        );
        this.camera.position.set(0, 4, 16);
        this.camera.lookAt(0, 1.5, 0);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);

        this.setupLights();
        this.createSky();
        this.createField();
        this.createGoal();
        this.createBall();
        this.createGoalkeeper();
        this.createShooter();
        this.createStadium();

        window.addEventListener('resize', () => this.onResize());
        this.animate();
    }

    setupLights() {
        const ambient = new THREE.AmbientLight(0xffffff, 0.7);
        this.scene.add(ambient);

        const sun = new THREE.DirectionalLight(0xffffee, 1.2);
        sun.position.set(20, 40, 20);
        sun.castShadow = true;
        sun.shadow.mapSize.width = 2048;
        sun.shadow.mapSize.height = 2048;
        sun.shadow.camera.near = 1;
        sun.shadow.camera.far = 80;
        sun.shadow.camera.left = -20;
        sun.shadow.camera.right = 20;
        sun.shadow.camera.top = 20;
        sun.shadow.camera.bottom = -20;
        this.scene.add(sun);

        // Stadyum ışıkları
        [[-15, 20, 15], [15, 20, 15]].forEach(pos => {
            const spot = new THREE.SpotLight(0xffffff, 0.4);
            spot.position.set(...pos);
            spot.target.position.set(0, 0, 0);
            spot.angle = Math.PI / 5;
            spot.penumbra = 0.6;
            this.scene.add(spot);
        });
    }

    createSky() {
        const skyGeo = new THREE.SphereGeometry(150, 32, 32);
        const skyMat = new THREE.ShaderMaterial({
            uniforms: {
                topColor: { value: new THREE.Color(0x0066cc) },
                bottomColor: { value: new THREE.Color(0x87CEEB) },
                offset: { value: 10 },
                exponent: { value: 0.5 }
            },
            vertexShader: `
                varying vec3 vWorldPosition;
                void main() {
                    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                    vWorldPosition = worldPosition.xyz;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform vec3 topColor;
                uniform vec3 bottomColor;
                uniform float offset;
                uniform float exponent;
                varying vec3 vWorldPosition;
                void main() {
                    float h = normalize(vWorldPosition + offset).y;
                    gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
                }
            `,
            side: THREE.BackSide
        });
        this.scene.add(new THREE.Mesh(skyGeo, skyMat));
    }

    createField() {
        // Çim texture efekti
        const fieldGeo = new THREE.PlaneGeometry(60, 50, 30, 30);
        const fieldMat = new THREE.MeshLambertMaterial({ color: 0x228B22 });

        const field = new THREE.Mesh(fieldGeo, fieldMat);
        field.rotation.x = -Math.PI / 2;
        field.receiveShadow = true;
        this.scene.add(field);

        // Çim çizgileri
        this.createFieldLines();

        // Penaltı noktası
        const dotGeo = new THREE.CircleGeometry(0.15, 32);
        const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.rotation.x = -Math.PI / 2;
        dot.position.set(0, 0.02, 11);
        this.scene.add(dot);
    }

    createFieldLines() {
        const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

        // Ceza sahası
        const boxWidth = 18, boxDepth = 7;
        const lineGeo = new THREE.PlaneGeometry(0.12, boxDepth);

        [-boxWidth / 2, boxWidth / 2].forEach(x => {
            const line = new THREE.Mesh(lineGeo, lineMat);
            line.rotation.x = -Math.PI / 2;
            line.position.set(x, 0.02, boxDepth / 2);
            this.scene.add(line);
        });

        const topLine = new THREE.Mesh(new THREE.PlaneGeometry(boxWidth, 0.12), lineMat);
        topLine.rotation.x = -Math.PI / 2;
        topLine.position.set(0, 0.02, boxDepth);
        this.scene.add(topLine);
    }

    createGoal() {
        const postMat = new THREE.MeshStandardMaterial({
            color: 0xffffff, metalness: 0.8, roughness: 0.15
        });

        const postR = 0.1, goalW = 7.32, goalH = 2.44, goalD = 2;

        // Direkler
        const postGeo = new THREE.CylinderGeometry(postR, postR, goalH, 16);
        [[-goalW / 2, 0], [goalW / 2, 0]].forEach(([x]) => {
            const post = new THREE.Mesh(postGeo, postMat);
            post.position.set(x, goalH / 2, 0);
            post.castShadow = true;
            this.scene.add(post);
        });

        // Üst direk
        const crossGeo = new THREE.CylinderGeometry(postR, postR, goalW + postR * 2, 16);
        const cross = new THREE.Mesh(crossGeo, postMat);
        cross.rotation.z = Math.PI / 2;
        cross.position.set(0, goalH, 0);
        cross.castShadow = true;
        this.scene.add(cross);

        // Ağ
        this.createNet(goalW, goalH, goalD);

        this.goal = { width: goalW, height: goalH, depth: goalD };
    }

    createNet(w, h, d) {
        const netMat = new THREE.MeshBasicMaterial({
            color: 0xffffff, transparent: true, opacity: 0.25, side: THREE.DoubleSide
        });

        // Arka
        const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 15, 6), netMat);
        back.position.set(0, h / 2, -d);
        this.scene.add(back);

        // Yanlar
        const sideGeo = new THREE.PlaneGeometry(d, h, 4, 6);
        [-w / 2, w / 2].forEach(x => {
            const side = new THREE.Mesh(sideGeo, netMat);
            side.rotation.y = Math.PI / 2;
            side.position.set(x, h / 2, -d / 2);
            this.scene.add(side);
        });

        // Üst
        const top = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 15, 4), netMat);
        top.rotation.x = Math.PI / 2;
        top.position.set(0, h, -d / 2);
        this.scene.add(top);
    }

    createBall() {
        const ballGeo = new THREE.SphereGeometry(0.22, 32, 32);
        const ballMat = new THREE.MeshStandardMaterial({
            color: 0xffffff, metalness: 0.1, roughness: 0.3
        });

        this.ball = new THREE.Mesh(ballGeo, ballMat);
        this.ball.position.set(0, 0.22, 11);
        this.ball.castShadow = true;
        this.scene.add(this.ball);

        // Pentagon desenleri
        const patchGeo = new THREE.CircleGeometry(0.07, 5);
        const patchMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
        [[0, 0.2, 0], [0.15, 0.08, 0.1], [-0.15, 0.08, 0.1], [0.15, 0.08, -0.1], [-0.15, 0.08, -0.1]].forEach(pos => {
            const patch = new THREE.Mesh(patchGeo, patchMat);
            patch.position.set(...pos);
            patch.lookAt(0, 0.22, 11);
            this.ball.add(patch);
        });
    }

    setShooterJersey(color) {
        this.shooterJerseyColor = color;
        if (this.shooter) {
            this.scene.remove(this.shooter);
            this.createShooter();
        }
    }

    createGoalkeeper() {
        this.goalkeeper = new THREE.Group();

        const jerseyMat = new THREE.MeshLambertMaterial({ color: this.goalkeeperJerseyColor });
        const skinMat = new THREE.MeshLambertMaterial({ color: 0xD2956B });
        const pantsMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
        const gloveMat = new THREE.MeshLambertMaterial({ color: 0x00cc44 });

        // Gövde - daha gerçekçi
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.9, 12), jerseyMat);
        torso.position.y = 1.15;
        this.goalkeeper.add(torso);

        // Omuzlar
        const shoulderGeo = new THREE.SphereGeometry(0.18, 12, 12);
        [-0.4, 0.4].forEach(x => {
            const shoulder = new THREE.Mesh(shoulderGeo, jerseyMat);
            shoulder.position.set(x, 1.5, 0);
            this.goalkeeper.add(shoulder);
        });

        // Kafa
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), skinMat);
        head.position.y = 1.95;
        this.goalkeeper.add(head);

        // Saç
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
            new THREE.MeshLambertMaterial({ color: 0x222222 }));
        hair.position.y = 2.0;
        this.goalkeeper.add(hair);

        // Bacaklar
        const legGeo = new THREE.CylinderGeometry(0.1, 0.08, 0.7, 8);
        [-0.18, 0.18].forEach(x => {
            const leg = new THREE.Mesh(legGeo, pantsMat);
            leg.position.set(x, 0.35, 0);
            this.goalkeeper.add(leg);
        });

        // Kollar
        const armGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.6, 8);
        this.leftArm = new THREE.Mesh(armGeo, jerseyMat);
        this.leftArm.rotation.z = Math.PI / 4;
        this.leftArm.position.set(-0.55, 1.35, 0);
        this.goalkeeper.add(this.leftArm);

        this.rightArm = new THREE.Mesh(armGeo, jerseyMat);
        this.rightArm.rotation.z = -Math.PI / 4;
        this.rightArm.position.set(0.55, 1.35, 0);
        this.goalkeeper.add(this.rightArm);

        // Eldivenler
        const gloveGeo = new THREE.SphereGeometry(0.14, 10, 10);
        this.leftGlove = new THREE.Mesh(gloveGeo, gloveMat);
        this.leftGlove.position.set(-0.75, 1.55, 0);
        this.goalkeeper.add(this.leftGlove);

        this.rightGlove = new THREE.Mesh(gloveGeo, gloveMat);
        this.rightGlove.position.set(0.75, 1.55, 0);
        this.goalkeeper.add(this.rightGlove);

        // Tutulan top (gizli başlangıçta)
        this.caughtBall = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 16, 16),
            new THREE.MeshStandardMaterial({ color: 0xffffff })
        );
        this.caughtBall.visible = false;
        this.goalkeeper.add(this.caughtBall);

        this.goalkeeper.position.set(0, 0, 0.5);
        this.scene.add(this.goalkeeper);
    }

    createShooter() {
        this.shooter = new THREE.Group();

        const jerseyMat = new THREE.MeshLambertMaterial({ color: this.shooterJerseyColor });
        const skinMat = new THREE.MeshLambertMaterial({ color: 0xD2956B });
        const shortsMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
        const sockMat = new THREE.MeshLambertMaterial({ color: this.shooterJerseyColor });
        const shoeMat = new THREE.MeshLambertMaterial({ color: 0x111111 });

        // Gövde
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.8, 12), jerseyMat);
        torso.position.y = 1.1;
        this.shooter.add(torso);

        // Omuzlar
        const shoulderGeo = new THREE.SphereGeometry(0.15, 12, 12);
        [-0.35, 0.35].forEach(x => {
            const shoulder = new THREE.Mesh(shoulderGeo, jerseyMat);
            shoulder.position.set(x, 1.4, 0);
            this.shooter.add(shoulder);
        });

        // Kafa
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), skinMat);
        head.position.y = 1.8;
        this.shooter.add(head);

        // Saç
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
            new THREE.MeshLambertMaterial({ color: 0x333333 }));
        hair.position.y = 1.85;
        this.shooter.add(hair);

        // Şort
        const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.25, 10), shortsMat);
        shorts.position.y = 0.6;
        this.shooter.add(shorts);

        // Bacaklar
        const thighGeo = new THREE.CylinderGeometry(0.1, 0.08, 0.35, 8);
        const calfGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.35, 8);

        [-0.15, 0.15].forEach((x, i) => {
            const thigh = new THREE.Mesh(thighGeo, skinMat);
            thigh.position.set(x, 0.35, 0);
            this.shooter.add(thigh);

            const calf = new THREE.Mesh(calfGeo, sockMat);
            calf.position.set(x, 0.08, 0);
            if (i === 1) this.shooterRightLeg = calf;
            this.shooter.add(calf);

            // Ayakkabı
            const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.18), shoeMat);
            shoe.position.set(x, -0.05, 0.04);
            this.shooter.add(shoe);
        });

        // Kollar
        const armGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.5, 8);
        [-0.45, 0.45].forEach(x => {
            const arm = new THREE.Mesh(armGeo, skinMat);
            arm.rotation.z = x > 0 ? -0.3 : 0.3;
            arm.position.set(x, 1.15, 0);
            this.shooter.add(arm);
        });

        this.shooter.position.set(0, 0, 12);
        this.shooter.rotation.y = Math.PI;
        this.scene.add(this.shooter);
    }

    createStadium() {
        const standMat = new THREE.MeshLambertMaterial({ color: 0x2a2a3a });

        // Arka tribün (kale arkası) - daha yakın ve alçak
        const backStand = new THREE.Mesh(new THREE.BoxGeometry(35, 10, 4), standMat);
        backStand.position.set(0, 5, -12);
        this.scene.add(backStand);

        // Yan tribünler - daha kısa
        const sideGeo = new THREE.BoxGeometry(3, 8, 25);
        [-18, 18].forEach(x => {
            const stand = new THREE.Mesh(sideGeo, standMat);
            stand.position.set(x, 4, 0);
            this.scene.add(stand);
        });

        // Animasyonlu taraftarlar
        this.createAnimatedFans(backStand, 150, 'back');
        this.createAnimatedFans(null, 40, 'left', -18);
        this.createAnimatedFans(null, 40, 'right', 18);
    }

    createAnimatedFans(stand, count, position, xPos = 0) {
        const teamColors = [this.shooterJerseyColor, 0xff0000, 0x0000ff, 0xffff00, 0x00ff00];

        for (let i = 0; i < count; i++) {
            const color = teamColors[Math.floor(Math.random() * teamColors.length)];

            // Taraftar grubu
            const fan = new THREE.Group();

            // Kafa
            const head = new THREE.Mesh(
                new THREE.SphereGeometry(0.25, 8, 8),
                new THREE.MeshLambertMaterial({ color: 0xD2956B })
            );
            head.position.y = 0.5;
            fan.add(head);

            // Gövde (forma)
            const body = new THREE.Mesh(
                new THREE.CylinderGeometry(0.2, 0.25, 0.5, 8),
                new THREE.MeshLambertMaterial({ color })
            );
            fan.add(body);

            // Pozisyon
            if (position === 'back') {
                fan.position.set(
                    (Math.random() - 0.5) * 32,
                    Math.random() * 7 + 1.5,
                    -10
                );
            } else {
                fan.position.set(
                    xPos + (Math.random() - 0.5) * 1.5,
                    Math.random() * 5 + 1.5,
                    (Math.random() - 0.5) * 22
                );
            }

            // Animasyon parametreleri
            fan.userData = {
                baseY: fan.position.y,
                phase: Math.random() * Math.PI * 2,
                speed: 1 + Math.random() * 2,
                amplitude: 0.1 + Math.random() * 0.2
            };

            this.fans.push(fan);
            this.scene.add(fan);
        }
    }

    // Taraftar animasyonu (ana döngüde çağrılır)
    animateFans(time) {
        this.fans.forEach(fan => {
            const { baseY, phase, speed, amplitude } = fan.userData;
            fan.position.y = baseY + Math.sin(time * speed + phase) * amplitude;
        });
    }

    // Gol kutlaması
    celebrateGoal() {
        // Taraftarlar daha hızlı hareket
        this.fans.forEach(fan => {
            fan.userData.amplitude = 0.5;
            fan.userData.speed = 5;
        });

        // Konfeti
        this.createConfetti();

        // 3 saniye sonra normale dön
        setTimeout(() => {
            this.fans.forEach(fan => {
                fan.userData.amplitude = 0.1 + Math.random() * 0.2;
                fan.userData.speed = 1 + Math.random() * 2;
            });
            this.clearConfetti();
        }, 3000);
    }

    createConfetti() {
        const colors = [0xff0000, 0x00ff00, 0x0000ff, 0xffff00, 0xff00ff];

        for (let i = 0; i < 100; i++) {
            const confetti = new THREE.Mesh(
                new THREE.BoxGeometry(0.1, 0.1, 0.02),
                new THREE.MeshBasicMaterial({ color: colors[Math.floor(Math.random() * colors.length)] })
            );

            confetti.position.set(
                (Math.random() - 0.5) * 15,
                8 + Math.random() * 5,
                (Math.random() - 0.5) * 10
            );

            confetti.userData = {
                velocity: -2 - Math.random() * 3,
                rotSpeed: Math.random() * 0.2
            };

            this.confetti.push(confetti);
            this.scene.add(confetti);
        }
    }

    animateConfetti() {
        this.confetti.forEach(c => {
            c.position.y += c.userData.velocity * 0.016;
            c.rotation.x += c.userData.rotSpeed;
            c.rotation.y += c.userData.rotSpeed * 0.7;
        });
    }

    clearConfetti() {
        this.confetti.forEach(c => this.scene.remove(c));
        this.confetti = [];
    }

    // Kaleci topu tutsun
    showCaughtBall() {
        if (this.caughtBall) {
            this.caughtBall.position.set(0, 1.6, 0.3);
            this.caughtBall.visible = true;
            this.ball.visible = false;
        }
    }

    hideCaughtBall() {
        if (this.caughtBall) {
            this.caughtBall.visible = false;
            this.ball.visible = true;
        }
    }

    setBallPosition(x, y, z) {
        if (this.ball) this.ball.position.set(x, y, z);
    }

    setGoalkeeperPosition(x) {
        if (this.goalkeeper) this.goalkeeper.position.x = x;
    }

    goalkeeperDive(direction, height) {
        const targetX = direction * 3;
        const targetY = height * 1.5;
        const duration = 0.5;
        const startX = this.goalkeeper.position.x;
        const startTime = performance.now();

        const animateDive = () => {
            const elapsed = (performance.now() - startTime) / 1000;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);

            this.goalkeeper.position.x = startX + (targetX - startX) * eased;
            this.goalkeeper.position.y = Math.sin(progress * Math.PI) * targetY;
            this.goalkeeper.rotation.z = direction * eased * 0.8;

            if (this.leftArm && this.rightArm) {
                const armAngle = eased * Math.PI / 2;
                this.leftArm.rotation.z = Math.PI / 4 + armAngle;
                this.rightArm.rotation.z = -Math.PI / 4 - armAngle;
            }

            if (progress < 1) requestAnimationFrame(animateDive);
        };

        requestAnimationFrame(animateDive);
    }

    resetGoalkeeper() {
        if (this.goalkeeper) {
            this.goalkeeper.position.set(0, 0, 0.5);
            this.goalkeeper.rotation.z = 0;
            if (this.leftArm) this.leftArm.rotation.z = Math.PI / 4;
            if (this.rightArm) this.rightArm.rotation.z = -Math.PI / 4;
        }
        this.hideCaughtBall();
    }

    resetBall() {
        if (this.ball) {
            this.ball.position.set(0, 0.22, 11);
            this.ball.rotation.set(0, 0, 0);
            this.ball.visible = true;
        }
    }

    shooterKick() {
        if (!this.shooterRightLeg) return;

        const duration = 0.3;
        const startTime = performance.now();

        const animateKick = () => {
            const elapsed = (performance.now() - startTime) / 1000;
            const progress = Math.min(elapsed / duration, 1);
            this.shooterRightLeg.rotation.x = Math.sin(progress * Math.PI) * 1.2;

            if (progress < 1) requestAnimationFrame(animateKick);
            else this.shooterRightLeg.rotation.x = 0;
        };

        requestAnimationFrame(animateKick);
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const time = performance.now() / 1000;
        this.animateFans(time);
        this.animateConfetti();

        this.renderer.render(this.scene, this.camera);
    }
}

window.GameScene = GameScene;
