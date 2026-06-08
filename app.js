/* ==========================================================================
   AESHA VAGHANI PORTFOLIO INTERACTION ENGINE
   Core Application Script - Cinematic Control, Physics & Procedural Audio
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // --- STATE MANAGEMENT ---
    let currentMode = 'cinematic'; // 'cinematic' | 'explorer'
    let currentScene = 1;
    let isPlaying = true;
    let timeElapsed = 0; // in seconds (0 to 60)
    const totalDuration = 60;
    let timelineInterval = null;
    let sceneTimer = null;

    // --- DOM ELEMENT REFERENCES ---
    const body = document.body;
    const modeSwitchBtn = document.getElementById('mode-switch-btn');
    const returnCinematicBtn = document.getElementById('return-cinematic-btn');
    const playPauseBtn = document.getElementById('play-pause-btn');
    const skipIntroBtn = document.getElementById('skip-intro-btn');
    const outroExploreTrigger = document.getElementById('outro-explore-trigger');
    const timelineProgress = document.getElementById('timeline-progress');
    const hudTimer = document.getElementById('hud-timer');
    const sceneTitleHud = document.getElementById('scene-title-hud');
    const sceneDots = document.querySelectorAll('.scene-dot');
    const audioBtn = document.getElementById('toggle-audio-btn');
    const speakerWave = document.querySelector('.speaker-wave');
    const speakerMuteLine = document.querySelector('.speaker-mute-line');
    const btnTextAudio = audioBtn.querySelector('.btn-text');

    // --- SCENE ELEMENTS ---
    const scenes = {
        1: document.getElementById('scene-1'),
        2: document.getElementById('scene-2'),
        3: document.getElementById('scene-3'),
        4: document.getElementById('scene-4'),
        5: document.getElementById('scene-5'),
        6: document.getElementById('scene-6'),
        7: document.getElementById('scene-7'),
        8: document.getElementById('scene-8'),
    };

    // --- SOUND ENGINE (WEB AUDIO API PROCEDURAL GENERATOR) ---
    let audioCtx = null;
    let isMuted = true;
    let baseDrone = null;
    let lowOsc = null;
    let synthFilter = null;
    let masterGain = null;

    function initAudio() {
        if (audioCtx) return;
        
        // Create audio context
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContextClass();
        
        // Master gain
        masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(0, audioCtx.currentTime);
        masterGain.connect(audioCtx.destination);
        
        // Deep atmosphere drone
        baseDrone = audioCtx.createOscillator();
        baseDrone.type = 'sawtooth';
        baseDrone.frequency.setValueAtTime(55, audioCtx.currentTime); // A1 note
        
        // Low filter sweep
        synthFilter = audioCtx.createBiquadFilter();
        synthFilter.type = 'lowpass';
        synthFilter.Q.setValueAtTime(5, audioCtx.currentTime);
        synthFilter.frequency.setValueAtTime(120, audioCtx.currentTime);
        
        // Low frequency modulator for sweeping effects
        lowOsc = audioCtx.createOscillator();
        lowOsc.type = 'sine';
        lowOsc.frequency.setValueAtTime(0.2, audioCtx.currentTime); // Slow sweep
        
        const modulatorGain = audioCtx.createGain();
        modulatorGain.gain.setValueAtTime(40, audioCtx.currentTime);
        
        // Connect nodes
        lowOsc.connect(modulatorGain);
        modulatorGain.connect(synthFilter.frequency);
        
        const droneGain = audioCtx.createGain();
        droneGain.gain.setValueAtTime(0.08, audioCtx.currentTime); // Low volume base
        
        baseDrone.connect(synthFilter);
        synthFilter.connect(droneGain);
        droneGain.connect(masterGain);
        
        // Start Oscillators
        baseDrone.start();
        lowOsc.start();
    }

    function toggleAudio() {
        if (isMuted) {
            initAudio();
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            masterGain.gain.linearRampToValueAtTime(0.6, audioCtx.currentTime + 0.5);
            isMuted = false;
            speakerWave.style.display = 'block';
            speakerMuteLine.style.display = 'none';
            btnTextAudio.textContent = 'Synth: ON';
            playChimeSound(440, 'triangle', 0.2); // Welcome beep
        } else {
            if (masterGain) {
                masterGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
            }
            isMuted = true;
            speakerWave.style.display = 'none';
            speakerMuteLine.style.display = 'block';
            btnTextAudio.textContent = 'Synth: OFF';
        }
    }

    // Play a procedural sound effect
    function playChimeSound(freq = 440, type = 'sine', duration = 0.5, volume = 0.15) {
        if (isMuted || !audioCtx) return;
        
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        
        gain.gain.setValueAtTime(volume, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    }

    // Camera Cut Sound Sweep
    function playTransitionSweep() {
        if (isMuted || !audioCtx) return;
        
        const osc = audioCtx.createOscillator();
        const filter = audioCtx.createBiquadFilter();
        const gain = audioCtx.createGain();
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(80, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(450, audioCtx.currentTime + 0.8);
        
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(200, audioCtx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(1500, audioCtx.currentTime + 0.8);
        
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + 0.8);
    }

    // Sound effect for typewriter compiler compiling
    function playCompileTick() {
        if (isMuted || !audioCtx) return;
        
        const noise = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        noise.type = 'triangle';
        noise.frequency.setValueAtTime(200 + Math.random() * 800, audioCtx.currentTime);
        
        gain.gain.setValueAtTime(0.02, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
        
        noise.connect(gain);
        gain.connect(audioCtx.destination);
        
        noise.start();
        noise.stop(audioCtx.currentTime + 0.05);
    }

    audioBtn.addEventListener('click', toggleAudio);

    // --- SCENE NAVIGATION ENGINE ---
    const sceneMetadata = {
        1: { title: "Scene 1: Introduction", duration: 7, start: 0, end: 7 },
        2: { title: "Scene 2: Technical Skills Matrix", duration: 7, start: 7, end: 14 },
        3: { title: "Scene 3: Fluid Responsive UX", duration: 8, start: 14, end: 22 },
        4: { title: "Scene 4: Premium Glass Project Cards", duration: 8, start: 22, end: 30 },
        5: { title: "Scene 5: Interactive Competencies", duration: 8, start: 30, end: 38 },
        6: { title: "Scene 6: Code Compiler & Analytics", duration: 7, start: 38, end: 45 },
        7: { title: "Scene 7: Milestones & Badges", duration: 7, start: 45, end: 52 },
        8: { title: "Scene 8: New Opportunities", duration: 8, start: 52, end: 60 }
    };

    function switchScene(sceneId) {
        if (sceneId < 1 || sceneId > 8) return;
        
        playTransitionSweep();
        
        // Remove active class from old scene
        if (scenes[currentScene]) {
            scenes[currentScene].classList.remove('active-scene');
        }
        
        currentScene = sceneId;
        timeElapsed = sceneMetadata[currentScene].start;
        
        // Add active class to new scene
        if (scenes[currentScene]) {
            scenes[currentScene].classList.add('active-scene');
        }
        
        // Update HUD
        sceneTitleHud.textContent = sceneMetadata[currentScene].title;
        updateHudDots();
        triggerSceneBehaviors(currentScene);
    }

    function updateHudDots() {
        sceneDots.forEach(dot => {
            const dotScene = parseInt(dot.getAttribute('data-scene'));
            if (dotScene === currentScene) {
                dot.classList.add('active');
            } else {
                dot.classList.remove('active');
            }
        });
    }

    // --- TIMELINE LOOP ---
    function startTimeline() {
        if (timelineInterval) clearInterval(timelineInterval);
        
        timelineInterval = setInterval(() => {
            if (!isPlaying) return;
            
            timeElapsed += 0.1;
            
            // Format HUD timer
            const mins = Math.floor(timeElapsed / 60).toString().padStart(2, '0');
            const secs = Math.floor(timeElapsed % 60).toString().padStart(2, '0');
            hudTimer.textContent = `${mins}:${secs} / 01:00`;
            
            // Progress bar
            const percent = (timeElapsed / totalDuration) * 100;
            timelineProgress.style.width = `${percent}%`;
            
            // Detect Scene transitions
            if (timeElapsed >= totalDuration) {
                // Loop or switch to explorer
                toggleMode('explorer');
            } else {
                const nextScene = getSceneForTime(timeElapsed);
                if (nextScene !== currentScene) {
                    switchScene(nextScene);
                }
            }
        }, 100);
    }

    function getSceneForTime(time) {
        for (const [id, data] of Object.entries(sceneMetadata)) {
            if (time >= data.start && time < data.end) {
                return parseInt(id);
            }
        }
        return 8;
    }

    function pauseTimeline() {
        isPlaying = false;
        playPauseBtn.querySelector('.play-icon').style.display = 'block';
        playPauseBtn.querySelector('.pause-icon-1').style.display = 'none';
        playPauseBtn.querySelector('.pause-icon-2').style.display = 'none';
    }

    function resumeTimeline() {
        isPlaying = true;
        playPauseBtn.querySelector('.play-icon').style.display = 'none';
        playPauseBtn.querySelector('.pause-icon-1').style.display = 'block';
        playPauseBtn.querySelector('.pause-icon-2').style.display = 'block';
    }

    // --- TOGGLE BETWEEN CINEMATIC / MANUAL BROWSER ---
    function toggleMode(targetMode) {
        if (targetMode === currentMode) return;
        
        currentMode = targetMode;
        
        if (currentMode === 'explorer') {
            pauseTimeline();
            clearInterval(timelineInterval);
            
            body.classList.remove('cinematic-active');
            body.classList.add('explorer-active');
            
            document.getElementById('cinematic-container').classList.add('hidden');
            document.getElementById('explorer-container').classList.remove('hidden');
            
            modeSwitchBtn.classList.remove('active-showcase');
            modeSwitchBtn.classList.add('active-manual');
            modeSwitchBtn.querySelector('.mode-label').textContent = 'WATCH CINEMATIC';
            
            playChimeSound(660, 'sine', 0.4, 0.1); // Explorer mode chime
            
            // Ensure audio volume is slightly lowered in manual exploration
            if (masterGain && !isMuted) {
                masterGain.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 1.0);
            }
        } else {
            body.classList.remove('explorer-active');
            body.classList.add('cinematic-active');
            
            document.getElementById('cinematic-container').classList.remove('hidden');
            document.getElementById('explorer-container').classList.add('hidden');
            
            modeSwitchBtn.classList.remove('active-manual');
            modeSwitchBtn.classList.add('active-showcase');
            modeSwitchBtn.querySelector('.mode-label').textContent = 'EXPLORE MANUAL MODE';
            
            isPlaying = true;
            timeElapsed = 0;
            switchScene(1);
            startTimeline();
            resumeTimeline();
            
            if (masterGain && !isMuted) {
                masterGain.gain.linearRampToValueAtTime(0.6, audioCtx.currentTime + 0.5);
            }
        }
    }

    // Bind event handlers
    modeSwitchBtn.addEventListener('click', () => {
        if (currentMode === 'cinematic') {
            toggleMode('explorer');
        } else {
            toggleMode('cinematic');
        }
    });

    returnCinematicBtn.addEventListener('click', () => {
        toggleMode('cinematic');
    });

    playPauseBtn.addEventListener('click', () => {
        if (isPlaying) {
            pauseTimeline();
        } else {
            resumeTimeline();
        }
    });

    skipIntroBtn.addEventListener('click', () => {
        toggleMode('explorer');
    });

    outroExploreTrigger.addEventListener('click', () => {
        toggleMode('explorer');
    });

    sceneDots.forEach(dot => {
        dot.addEventListener('click', (e) => {
            const target = parseInt(e.target.getAttribute('data-scene'));
            switchScene(target);
            resumeTimeline();
        });
    });

    // --- BEHAVIOR TRIGGERS PER SCENE ---
    let activeCanvasAnimation = null;
    let terminalCompileInterval = null;
    
    function triggerSceneBehaviors(sceneId) {
        // Clear active running canvas loops & terminal log writers
        if (activeCanvasAnimation) {
            cancelAnimationFrame(activeCanvasAnimation);
            activeCanvasAnimation = null;
        }
        if (terminalCompileInterval) {
            clearInterval(terminalCompileInterval);
            terminalCompileInterval = null;
        }

        switch (sceneId) {
            case 1:
                runScene1Typing();
                break;
            case 2:
                runScene2CodeScroll();
                break;
            case 3:
                runScene3DeviceSimulator();
                break;
            case 5:
                runScene5PhysicsCompetencies();
                break;
            case 6:
                runScene6TerminalCompiler();
                break;
        }
    }

    // SCENE 1: Setup Boot log typing then title fade in
    function runScene1Typing() {
        const bootLogBox = document.getElementById('boot-log-text');
        const titleText = document.getElementById('scene1-typing-text');
        
        bootLogBox.textContent = '';
        titleText.textContent = '';
        bootLogBox.style.display = 'block';
        
        const logs = [
            "Initializing memory matrix...",
            "Loading core developer package: Aesha Vaghani",
            "Connecting secure MySQL pipeline... OK",
            "Compiling relational structures in Python... OK",
            "Booting virtual responsive grid interface... OK",
            "All systems nominal. Launching student profile."
        ];
        
        let logIndex = 0;
        
        function typeLog() {
            if (logIndex < logs.length) {
                bootLogBox.textContent += `> ${logs[logIndex]}\n`;
                playChimeSound(1000 + (logIndex * 150), 'sine', 0.05, 0.05);
                logIndex++;
                setTimeout(typeLog, 450);
            } else {
                // Hide logs, show title typing
                setTimeout(() => {
                    bootLogBox.style.display = 'none';
                    typeWriter(titleText, "B.Tech IT | Gyanmanjari Innovative University", 60);
                }, 800);
            }
        }
        
        typeLog();
    }

    function typeWriter(element, text, speed, callback) {
        let i = 0;
        element.textContent = '';
        function type() {
            if (i < text.length) {
                element.textContent += text.charAt(i);
                playChimeSound(800 + Math.random() * 400, 'sine', 0.04, 0.03);
                i++;
                setTimeout(type, speed);
            } else if (callback) {
                callback();
            }
        }
        type();
    }

    // SCENE 2: Generate background falling codes
    function runScene2CodeScroll() {
        const container = document.getElementById('code-zoom-container');
        container.innerHTML = '';
        
        const codeSnippets = [
            `import java.util.*;\npublic class StudentManager {\n   private List<Student> db = new ArrayList<>();\n   public void addStudent(Student s) {\n      db.add(s);\n   }\n}`,
            `<?php\nclass FormHandler {\n   public function sanitize($data) {\n      return htmlspecialchars(strip_tags(trim($data)));\n   }\n   public function saveInput($sql) {\n      $stmt = $this->conn->prepare($sql);\n      $stmt->execute();\n   }\n}`,
            `class ImageGallery extends React.Component {\n   render() {\n      return (\n         <div className="grid-masonry">\n            {this.props.images.map(img => (\n               <Lightbox src={img.url} key={img.id}/>\n            ))}\n         </div>\n      );\n   }\n}`,
            `def compute_problems(matrix):\n   dp = [0] * len(matrix)\n   for i in range(1, len(matrix)):\n      dp[i] = max(dp[i-1], matrix[i] + dp[i-2])\n   return dp[-1]`,
            `header {\n   display: flex;\n   backdrop-filter: blur(10px);\n   background: var(--bg-card);\n   border: 1px solid var(--border-glass);\n   transition: var(--transition-slow);\n}`
        ];

        // Create 3 layers of code background
        for (let layerNum = 1; layerNum <= 3; layerNum++) {
            const div = document.createElement('div');
            div.className = `code-layer layer-depth-${layerNum}`;
            
            // Randomly select snippet
            let content = '';
            for (let j = 0; j < 3; j++) {
                content += codeSnippets[Math.floor(Math.random() * codeSnippets.length)] + '\n\n';
            }
            div.textContent = content;
            
            // Initial style mapping
            div.style.left = `${(layerNum - 1) * 15}%`;
            div.style.top = `${(layerNum - 1) * 10}%`;
            
            container.appendChild(div);
        }

        // Camera zooming forward effect
        let zoomVal = -200;
        function animateZoom() {
            if (currentScene !== 2) return;
            
            zoomVal += 0.8;
            const layers = container.querySelectorAll('.code-layer');
            
            layers.forEach((layer, idx) => {
                const depthOffset = (idx + 1) * -150;
                layer.style.transform = `translateZ(${zoomVal + depthOffset}px) rotateY(${zoomVal * 0.05}deg)`;
            });
            
            activeCanvasAnimation = requestAnimationFrame(animateZoom);
        }
        
        animateZoom();
    }

    // SCENE 3: Auto Resize Device mockup
    function runScene3DeviceSimulator() {
        const frame = document.getElementById('dynamic-device-frame');
        const deviceTypeHud = document.getElementById('hud-device-type');
        const deviceResHud = document.getElementById('hud-device-resolution');
        
        let phase = 0;
        
        function transitionDevice() {
            if (currentScene !== 3) return;
            
            if (phase === 0) {
                // Desktop
                frame.className = "device-frame";
                deviceTypeHud.textContent = "DESKTOP MODE";
                deviceResHud.textContent = "1280 x 720";
                playChimeSound(600, 'triangle', 0.2, 0.05);
                phase = 1;
                setTimeout(transitionDevice, 2500);
            } else if (phase === 1) {
                // Tablet
                frame.className = "device-frame tablet";
                deviceTypeHud.textContent = "TABLET VIEW";
                deviceResHud.textContent = "768 x 1024";
                playChimeSound(500, 'triangle', 0.2, 0.05);
                phase = 2;
                setTimeout(transitionDevice, 2500);
            } else {
                // Mobile
                frame.className = "device-frame mobile";
                deviceTypeHud.textContent = "MOBILE VIEW";
                deviceResHud.textContent = "375 x 812";
                playChimeSound(400, 'triangle', 0.2, 0.05);
                phase = 0;
                setTimeout(transitionDevice, 2500);
            }
        }
        
        transitionDevice();
    }

    // SCENE 5: Floating skills with physics on Canvas
    function runScene5PhysicsCompetencies() {
        const canvas = document.getElementById('physics-skills-canvas');
        const ctx = canvas.getContext('2d');
        
        // Resize canvas
        canvas.width = canvas.parentElement.clientWidth;
        canvas.height = canvas.parentElement.clientHeight;
        
        const skillNames = [
            "Python", "PHP", "C", "Java", "HTML5", "CSS3",
            "MySQL", "OOP", "Problem Solving", "Git", "Video Editing", "Teamwork"
        ];
        
        const particles = [];
        
        // Create particles
        skillNames.forEach((name, i) => {
            ctx.font = "bold 14px 'Space Grotesk'";
            const textWidth = ctx.measureText(name).width;
            const radius = Math.max(textWidth / 2 + 20, 45); // circular radius mapping
            
            particles.push({
                x: Math.random() * (canvas.width - radius * 2) + radius,
                y: Math.random() * (canvas.height - radius * 2) + radius,
                vx: (Math.random() - 0.5) * 2.5,
                vy: (Math.random() - 0.5) * 2.5,
                radius: radius,
                label: name,
                hue: 180 + (i * 20) % 60, // Cyan-blue gradient mapping
                alpha: 0.15,
                glow: 10
            });
        });
        
        let mouse = { x: -1000, y: -1000 };
        
        // Track mouse
        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            mouse.x = e.clientX - rect.left;
            mouse.y = e.clientY - rect.top;
        });
        
        canvas.addEventListener('mouseleave', () => {
            mouse.x = -1000;
            mouse.y = -1000;
        });
        
        function updatePhysics() {
            if (currentScene !== 5) return;
            
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            particles.forEach((p, idx) => {
                // Gravity / Attraction to mouse
                if (mouse.x > 0) {
                    const dx = mouse.x - p.x;
                    const dy = mouse.y - p.y;
                    const dist = Math.sqrt(dx*dx + dy*dy);
                    
                    if (dist < 250) {
                        // Repel if too close, else attract slightly
                        if (dist < p.radius + 30) {
                            const force = (p.radius + 30 - dist) * 0.05;
                            p.vx -= (dx / dist) * force;
                            p.vy -= (dy / dist) * force;
                        } else {
                            const force = (250 - dist) * 0.0008;
                            p.vx += (dx / dist) * force;
                            p.vy += (dy / dist) * force;
                        }
                        p.alpha = 0.45;
                        p.glow = 20;
                    } else {
                        p.alpha = 0.2;
                        p.glow = 10;
                    }
                }
                
                // Add friction
                p.vx *= 0.99;
                p.vy *= 0.99;
                
                // Apply velocities
                p.x += p.vx;
                p.y += p.vy;
                
                // Boundaries check
                if (p.x - p.radius < 0) {
                    p.x = p.radius;
                    p.vx *= -1;
                    playChimeSound(300, 'sine', 0.05, 0.01);
                }
                if (p.x + p.radius > canvas.width) {
                    p.x = canvas.width - p.radius;
                    p.vx *= -1;
                    playChimeSound(300, 'sine', 0.05, 0.01);
                }
                if (p.y - p.radius < 0) {
                    p.y = p.radius;
                    p.vy *= -1;
                    playChimeSound(300, 'sine', 0.05, 0.01);
                }
                if (p.y + p.radius > canvas.height) {
                    p.y = canvas.height - p.radius;
                    p.vy *= -1;
                    playChimeSound(300, 'sine', 0.05, 0.01);
                }
                
                // Collide with other particles
                for (let j = idx + 1; j < particles.length; j++) {
                    const other = particles[j];
                    const cx = other.x - p.x;
                    const cy = other.y - p.y;
                    const cdist = Math.sqrt(cx*cx + cy*cy);
                    
                    if (cdist < p.radius + other.radius) {
                        // Elastic overlap resolving
                        const overlap = (p.radius + other.radius) - cdist;
                        const rx = cx / cdist;
                        const ry = cy / cdist;
                        
                        p.x -= rx * overlap * 0.5;
                        p.y -= ry * overlap * 0.5;
                        other.x += rx * overlap * 0.5;
                        other.y += ry * overlap * 0.5;
                        
                        // Bounce velocities
                        const tempVx = p.vx;
                        const tempVy = p.vy;
                        p.vx = other.vx * 0.8;
                        p.vy = other.vy * 0.8;
                        other.vx = tempVx * 0.8;
                        other.vy = tempVy * 0.8;
                    }
                }
                
                // Draw Particle Glass Circle
                ctx.save();
                ctx.shadowBlur = p.glow;
                ctx.shadowColor = `hsla(${p.hue}, 100%, 50%, 0.8)`;
                
                // Circle border
                ctx.strokeStyle = `hsla(${p.hue}, 100%, 65%, ${p.alpha + 0.25})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.stroke();
                
                // Inner Glass Backing
                ctx.fillStyle = `hsla(${p.hue}, 40%, 15%, ${p.alpha})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius - 1, 0, Math.PI * 2);
                ctx.fill();
                
                // Draw Text label
                ctx.fillStyle = "#ffffff";
                ctx.font = "bold 14px 'Space Grotesk'";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(p.label, p.x, p.y);
                ctx.restore();
            });
            
            activeCanvasAnimation = requestAnimationFrame(updatePhysics);
        }
        
        updatePhysics();
    }

    // SCENE 6: Interactive Terminal Compiler lines printing
    function runScene6TerminalCompiler() {
        const terminal = document.getElementById('compiler-log-container');
        terminal.innerHTML = '';
        
        const logs = [
            { t: "Starting compilation pipeline...", c: "term-info" },
            { t: "[INIT] Checking project dependencies...", c: "" },
            { t: "[SUCCESS] Python Runtime Environment discovered.", c: "term-success" },
            { t: "[BUILD] Running StudentManagementSystem.py...", c: "" },
            { t: "  Database connection to MySQL established cleanly.", c: "" },
            { t: "  CRUD operations mapped to records database.", c: "" },
            { t: "  Console administration service instantiated.", c: "" },
            { t: "[SUCCESS] StudentManagementSystem validation 100% complete.", c: "term-success" },
            { t: "[BUILD] Bundling Portfolio website assets...", c: "" },
            { t: "  HTML parse structural templates... OK", c: "" },
            { t: "  Minifying style.css configuration grids...", c: "" },
            { t: "[WARN] 0 vulnerabilities, 0 linting warnings.", c: "term-success" },
            { t: "[BUILD] Testing PHP Data Handling structures...", c: "" },
            { t: "  Testing RegExp sanitizer... OK", c: "" },
            { t: "  Database transactional operations mapping verified.", c: "" },
            { t: "[SUCCESS] PHP form tests passed cleanly.", c: "term-success" },
            { t: "[TEST] Executing core algorithm assertions...", c: "" },
            { t: "  Assertion testCase_1: OOP patterns matches... PASS", c: "term-success" },
            { t: "  Assertion testCase_2: responsive views... PASS", c: "term-success" },
            { t: "[STATUS] CODE BASE COMPILED CLEANLY. READY FOR DEPLOYMENT.", c: "term-success" }
        ];
        
        let index = 0;
        
        function printLine() {
            if (currentScene !== 6) return;
            
            if (index < logs.length) {
                const line = logs[index];
                const p = document.createElement('div');
                if (line.c) p.className = line.c;
                p.textContent = `> ${line.t}`;
                terminal.appendChild(p);
                
                // Auto scroll to bottom
                terminal.scrollTop = terminal.scrollHeight;
                
                playCompileTick();
                index++;
                
                terminalCompileInterval = setTimeout(printLine, 320);
            }
        }
        
        printLine();
    }

    // --- CARD INTERACTIONS (SCENE 4 GLOW PATH TRACKING) ---
    const cards = document.querySelectorAll('.glass-project-card');
    cards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            // Set css variables for radial cursor highlights
            card.style.setProperty('--mouse-x', `${x}px`);
            card.style.setProperty('--mouse-y', `${y}px`);
            
            // Calculate 3D tilt
            const width = rect.width;
            const height = rect.height;
            const centerX = width / 2;
            const centerY = height / 2;
            const tiltX = (y - centerY) / centerY * -10; // Max tilt 10deg
            const tiltY = (x - centerX) / centerX * 10;
            
            card.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(1.02)`;
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)`;
        });
    });

    // --- EXPLORER SECTION ACTIVE NAVIGATION INDICATOR ---
    const explorerSections = document.querySelectorAll('.explorer-section');
    const navLinks = document.querySelectorAll('.nav-link');
    
    window.addEventListener('scroll', () => {
        if (currentMode !== 'explorer') return;
        
        let currentSectionId = '';
        
        explorerSections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (pageYOffset >= sectionTop - 150) {
                currentSectionId = section.getAttribute('id');
            }
        });
        
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${currentSectionId}`) {
                link.classList.add('active');
            }
        });
    });

    // --- INITIALIZE APPLICATION PLAYBACK ---
    switchScene(1);
    startTimeline();
});
