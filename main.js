// ============================================
// PARTIAL DROPPER – ADVANCED MAIN CONTROLLER
// Version 3.0 – 500+ lines of core functionality
// ============================================

// ========== GLOBAL STATE ==========
const AppState = {
    isLoaded: false,
    isMobile: false,
    isDarkMode: true,
    particleCount: 90,
    connectionDistance: 120,
    mouseX: 0,
    mouseY: 0,
    cursorVisible: true,
    soundEnabled: true,
    audioContext: null,
    fps: 0,
    frameCount: 0,
    lastFrameTime: performance.now(),
    fpsUpdateInterval: 1000,
    lastFpsUpdate: performance.now(),
    theme: 'dark',
    scrollPosition: 0,
    activeSection: null,
    networkStatus: navigator.onLine,
    batteryLevel: null,
    deviceMemory: navigator.deviceMemory || 'unknown',
    hardwareConcurrency: navigator.hardwareConcurrency || 'unknown',
    userAgent: navigator.userAgent,
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight,
    pixelRatio: window.devicePixelRatio || 1,
    reducedMotion: false,
    prefersContrast: false,
    initializationTime: performance.now(),
    errors: [],
    performanceMetrics: {
        particleUpdates: 0,
        cursorUpdates: 0,
        scrollEvents: 0,
        resizeEvents: 0
    }
};

// ========== DOM ELEMENT CACHE ==========
const DOM = {
    canvas: null,
    ctx: null,
    cursor: null,
    cursorDot: null,
    loadingScreen: null,
    mainContent: null,
    mobileMenuBtn: null,
    navLinks: null,
    particles: [],
    counters: [],
    testimonials: [],
    dotsContainer: null,
    currentTestimonial: 0,
    testimonialInterval: null,
    observer: null
};

// ========== INITIALIZATION ==========
function initializeApp() {
    console.log('🚀 Initializing Partial Dropper...');
    console.log('   Version: 3.0.0-ultra');
    console.log('   User Agent:', AppState.userAgent);
    console.log('   Screen:', AppState.screenWidth + 'x' + AppState.screenHeight + ' @' + AppState.pixelRatio + 'x');
    console.log('   Memory:', AppState.deviceMemory + 'GB | Cores:', AppState.hardwareConcurrency);
    
    // Cache DOM elements
    cacheDOMElements();
    
    // Check device capabilities
    detectDeviceCapabilities();
    
    // Check user preferences
    detectUserPreferences();
    
    // Initialize components
    initParticleSystem();
    initCustomCursor();
    initNavigation();
    initLoadingScreen();
    initCounterAnimations();
    initTestimonialSlider();
    initScrollObserver();
    initNetworkMonitor();
    initKeyboardShortcuts();
    initThemeManager();
    initPerformanceMonitor();
    initErrorHandler();
    initBatteryMonitor();
    
    // Setup global event listeners
    setupGlobalListeners();
    
    // Start animation loop
    requestAnimationFrame(animationLoop);
    
    // Log initialization time
    const initTime = (performance.now() - AppState.initializationTime).toFixed(2);
    console.log('✅ Partial Dropper initialized in ' + initTime + 'ms');
    
    // Expose API
    exposeGlobalAPI();
}

// ========== DOM ELEMENT CACHING ==========
function cacheDOMElements() {
    DOM.canvas = document.getElementById('particleCanvas');
    DOM.ctx = DOM.canvas?.getContext('2d');
    DOM.cursor = document.querySelector('.custom-cursor');
    DOM.cursorDot = document.querySelector('.custom-cursor-dot');
    DOM.loadingScreen = document.getElementById('loading-screen');
    DOM.mainContent = document.getElementById('main-content');
    DOM.mobileMenuBtn = document.getElementById('mobileMenuBtn');
    DOM.navLinks = document.getElementById('navLinks');
    DOM.counters = document.querySelectorAll('.counter');
    DOM.testimonials = document.querySelectorAll('.testimonial');
    DOM.dotsContainer = document.querySelector('.slider-dots');
    
    console.log('   DOM elements cached:', {
        canvas: !!DOM.canvas,
        cursor: !!DOM.cursor,
        loading: !!DOM.loadingScreen,
        counters: DOM.counters.length,
        testimonials: DOM.testimonials.length
    });
}

// ========== DEVICE CAPABILITY DETECTION ==========
function detectDeviceCapabilities() {
    // Check if mobile
    AppState.isMobile = /Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent) || window.innerWidth < 768;
    
    // Check for reduced motion preference
    AppState.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    
    // Check for contrast preference
    AppState.prefersContrast = window.matchMedia('(prefers-contrast: high)').matches;
    
    // Adjust particle count for mobile
    if (AppState.isMobile) {
        AppState.particleCount = 40;
        AppState.connectionDistance = 80;
    }
    
    // Check WebGL support
    const hasWebGL = (() => {
        try {
            const canvas = document.createElement('canvas');
            return !!(window.WebGLRenderingContext && 
                (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
        } catch (e) {
            return false;
        }
    })();
    
    console.log('   Device:', {
        mobile: AppState.isMobile,
        webgl: hasWebGL,
        reducedMotion: AppState.reducedMotion,
        particles: AppState.particleCount
    });
}

// ========== USER PREFERENCE DETECTION ==========
function detectUserPreferences() {
    // Check saved theme
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        AppState.theme = savedTheme;
        applyTheme(savedTheme);
    }
    
    // Check sound preference
    const savedSound = localStorage.getItem('soundEnabled');
    if (savedSound !== null) {
        AppState.soundEnabled = savedSound === 'true';
    }
    
    // Check dark mode preference
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (!savedTheme && prefersDark) {
        AppState.theme = 'dark';
        applyTheme('dark');
    }
}

// ========== PARTICLE SYSTEM ==========
class Particle {
    constructor(canvasWidth, canvasHeight) {
        this.x = Math.random() * canvasWidth;
        this.y = Math.random() * canvasHeight;
        this.baseX = this.x;
        this.baseY = this.y;
        this.vx = (Math.random() - 0.5) * 0.8;
        this.vy = (Math.random() - 0.5) * 0.8;
        this.size = Math.random() * 2.5 + 0.5;
        this.opacity = Math.random() * 0.6 + 0.2;
        this.color = this.getRandomColor();
        this.pulseSpeed = Math.random() * 0.02 + 0.01;
        this.pulseOffset = Math.random() * Math.PI * 2;
        this.angle = Math.random() * Math.PI * 2;
        this.orbitRadius = Math.random() * 0.5;
        this.orbitSpeed = (Math.random() - 0.5) * 0.002;
        this.life = 1;
        this.maxLife = 1;
        this.decay = Math.random() * 0.0001;
    }
    
    getRandomColor() {
        const colors = [
            { r: 0, g: 229, b: 255 },    // Cyan
            { r: 180, g: 77, b: 255 },   // Purple
            { r: 255, g: 61, b: 127 },   // Pink
            { r: 0, g: 230, b: 118 }     // Green
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    update(canvasWidth, canvasHeight, mouseX, mouseY, mouseInfluence = 50) {
        // Basic movement
        this.x += this.vx;
        this.y += this.vy;
        
        // Mouse interaction
        if (mouseX && mouseY) {
            const dx = this.x - mouseX;
            const dy = this.y - mouseY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < mouseInfluence) {
                const force = (mouseInfluence - dist) / mouseInfluence;
                const angle = Math.atan2(dy, dx);
                this.x += Math.cos(angle) * force * 2;
                this.y += Math.sin(angle) * force * 2;
            }
        }
        
        // Wrap around edges
        if (this.x < -10) this.x = canvasWidth + 10;
        if (this.x > canvasWidth + 10) this.x = -10;
        if (this.y < -10) this.y = canvasHeight + 10;
        if (this.y > canvasHeight + 10) this.y = -10;
        
        // Orbit motion
        this.angle += this.orbitSpeed;
        this.x += Math.cos(this.angle) * this.orbitRadius;
        this.y += Math.sin(this.angle) * this.orbitRadius;
        
        // Pulse size
        const pulse = Math.sin(performance.now() * this.pulseSpeed + this.pulseOffset) * 0.3 + 0.7;
        this.currentSize = this.size * pulse;
        
        // Life cycle
        this.life -= this.decay;
        if (this.life <= 0) {
            this.reset(canvasWidth, canvasHeight);
        }
        
        AppState.performanceMetrics.particleUpdates++;
    }
    
    reset(canvasWidth, canvasHeight) {
        this.x = Math.random() * canvasWidth;
        this.y = Math.random() * canvasHeight;
        this.vx = (Math.random() - 0.5) * 0.8;
        this.vy = (Math.random() - 0.5) * 0.8;
        this.life = 1;
        this.color = this.getRandomColor();
    }
    
    draw(ctx) {
        const alpha = this.opacity * this.life;
        ctx.fillStyle = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.currentSize || this.size, 0, Math.PI * 2);
        ctx.fill();
        
        // Glow effect
        if (this.life > 0.5) {
            ctx.fillStyle = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, ${alpha * 0.3})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, (this.currentSize || this.size) * 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function initParticleSystem() {
    if (!DOM.canvas || !DOM.ctx) {
        console.warn('⚠️ Canvas not available for particle system');
        return;
    }
    
    resizeCanvas();
    createParticles();
    
    console.log('   Particle system initialized:', DOM.particles.length, 'particles');
}

function resizeCanvas() {
    if (!DOM.canvas) return;
    
    DOM.canvas.width = window.innerWidth * AppState.pixelRatio;
    DOM.canvas.height = window.innerHeight * AppState.pixelRatio;
    DOM.canvas.style.width = window.innerWidth + 'px';
    DOM.canvas.style.height = window.innerHeight + 'px';
    
    if (DOM.ctx) {
        DOM.ctx.scale(AppState.pixelRatio, AppState.pixelRatio);
    }
}

function createParticles() {
    DOM.particles = [];
    for (let i = 0; i < AppState.particleCount; i++) {
        DOM.particles.push(new Particle(window.innerWidth, window.innerHeight));
    }
}

function drawConnections(ctx, particles, maxDistance) {
    for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x;
            const dy = particles[i].y - particles[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < maxDistance) {
                const alpha = (1 - dist / maxDistance) * 0.2;
                const avgColor = {
                    r: Math.floor((particles[i].color.r + particles[j].color.r) / 2),
                    g: Math.floor((particles[i].color.g + particles[j].color.g) / 2),
                    b: Math.floor((particles[i].color.b + particles[j].color.b) / 2)
                };
                
                ctx.strokeStyle = `rgba(${avgColor.r}, ${avgColor.g}, ${avgColor.b}, ${alpha})`;
                ctx.lineWidth = 0.5;
                ctx.beginPath();
                ctx.moveTo(particles[i].x, particles[i].y);
                ctx.lineTo(particles[j].x, particles[j].y);
                ctx.stroke();
            }
        }
    }
}

// ========== CUSTOM CURSOR ==========
function initCustomCursor() {
    if (AppState.isMobile) {
        if (DOM.cursor) DOM.cursor.style.display = 'none';
        if (DOM.cursorDot) DOM.cursorDot.style.display = 'none';
        document.body.style.cursor = 'auto';
        console.log('   Custom cursor disabled on mobile');
        return;
    }
    
    console.log('   Custom cursor initialized');
}

function updateCursorPosition(e) {
    AppState.mouseX = e.clientX;
    AppState.mouseY = e.clientY;
    
    if (DOM.cursor) {
        DOM.cursor.style.left = (e.clientX - 12) + 'px';
        DOM.cursor.style.top = (e.clientY - 12) + 'px';
    }
    
    if (DOM.cursorDot) {
        DOM.cursorDot.style.left = (e.clientX - 3) + 'px';
        DOM.cursorDot.style.top = (e.clientY - 3) + 'px';
    }
    
    AppState.performanceMetrics.cursorUpdates++;
}

function handleCursorHover(e) {
    if (!DOM.cursor) return;
    
    const target = e.target;
    const isInteractive = target.closest('a, button, input, select, textarea, .subject-tag, .suggestion-pill, .day-label, .mode-btn, .template-chip, .playlist-item, .affirmation-tag, .badge-item');
    
    if (isInteractive) {
        DOM.cursor.classList.add('hovering');
    } else {
        DOM.cursor.classList.remove('hovering');
    }
}

// ========== NAVIGATION ==========
function initNavigation() {
    // Mobile menu toggle
    DOM.mobileMenuBtn?.addEventListener('click', toggleMobileMenu);
    
    // Close mobile menu on link click
    DOM.navLinks?.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            if (AppState.isMobile) {
                DOM.navLinks.classList.remove('active');
            }
        });
    });
    
    // Highlight active nav link
    highlightActiveNavLink();
    
    console.log('   Navigation initialized');
}

function toggleMobileMenu() {
    DOM.navLinks?.classList.toggle('active');
    
    if (DOM.navLinks?.classList.contains('active')) {
        playSoundEffect(800, 'sine', 0.05);
    }
}

function highlightActiveNavLink() {
    const currentPath = window.location.pathname;
    DOM.navLinks?.querySelectorAll('a').forEach(link => {
        const href = link.getAttribute('href');
        if (href && currentPath.includes(href.replace(/^\.\.\//, '').replace(/^pages\//, ''))) {
            link.classList.add('active');
        }
    });
}

// ========== LOADING SCREEN ==========
function initLoadingScreen() {
    if (!DOM.loadingScreen) return;
    
    // Simulate loading sequence
    let loadProgress = 0;
    const loadInterval = setInterval(() => {
        loadProgress += Math.random() * 30;
        if (loadProgress >= 100) {
            loadProgress = 100;
            clearInterval(loadInterval);
            completeLoading();
        }
    }, 200);
    
    // Minimum display time for loading screen
    setTimeout(() => {
        if (DOM.loadingScreen.style.display !== 'none') {
            completeLoading();
        }
    }, 1500);
    
    console.log('   Loading screen initialized');
}

function completeLoading() {
    if (!DOM.loadingScreen || !DOM.mainContent) return;
    
    DOM.loadingScreen.style.opacity = '0';
    DOM.loadingScreen.style.transition = 'opacity 0.5s ease';
    
    setTimeout(() => {
        DOM.loadingScreen.style.display = 'none';
        DOM.mainContent.style.display = 'block';
        
        // Fade in main content
        DOM.mainContent.style.opacity = '0';
        DOM.mainContent.style.transition = 'opacity 0.5s ease';
        requestAnimationFrame(() => {
            DOM.mainContent.style.opacity = '1';
        });
        
        AppState.isLoaded = true;
        
        // Dispatch custom event
        window.dispatchEvent(new CustomEvent('appLoaded'));
        
        console.log('✅ App fully loaded');
    }, 500);
}

// ========== COUNTER ANIMATIONS ==========
function initCounterAnimations() {
    if (DOM.counters.length === 0) return;
    
    DOM.observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                DOM.observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.5,
        rootMargin: '0px 0px -50px 0px'
    });
    
    DOM.counters.forEach(counter => {
        DOM.observer.observe(counter);
    });
    
    console.log('   Counter animations initialized:', DOM.counters.length);
}

function animateCounter(element) {
    const parent = element.closest('[data-count]');
    if (!parent) return;
    
    const target = parseInt(parent.dataset.count);
    const duration = 2000;
    const startTime = performance.now();
    const startValue = 0;
    
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function (easeOutExpo)
        const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        const currentValue = Math.floor(startValue + (target - startValue) * eased);
        
        element.textContent = currentValue;
        
        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            element.textContent = target;
            // Add completion effect
            element.style.textShadow = 'var(--glow-cyan)';
            setTimeout(() => {
                element.style.textShadow = '';
            }, 500);
        }
    }
    
    requestAnimationFrame(update);
}

// ========== TESTIMONIAL SLIDER ==========
function initTestimonialSlider() {
    if (DOM.testimonials.length === 0 || !DOM.dotsContainer) return;
    
    // Create dots
    DOM.dotsContainer.innerHTML = '';
    DOM.testimonials.forEach((_, index) => {
        const dot = document.createElement('span');
        dot.className = 'slider-dot';
        if (index === 0) dot.classList.add('active');
        dot.addEventListener('click', () => showTestimonial(index));
        DOM.dotsContainer.appendChild(dot);
    });
    
    // Auto-rotate
    DOM.testimonialInterval = setInterval(() => {
        DOM.currentTestimonial = (DOM.currentTestimonial + 1) % DOM.testimonials.length;
        showTestimonial(DOM.currentTestimonial);
    }, 5000);
    
    // Pause on hover
    const slider = document.querySelector('.testimonial-slider');
    slider?.addEventListener('mouseenter', () => {
        clearInterval(DOM.testimonialInterval);
    });
    slider?.addEventListener('mouseleave', () => {
        DOM.testimonialInterval = setInterval(() => {
            DOM.currentTestimonial = (DOM.currentTestimonial + 1) % DOM.testimonials.length;
            showTestimonial(DOM.currentTestimonial);
        }, 5000);
    });
    
    console.log('   Testimonial slider initialized:', DOM.testimonials.length, 'slides');
}

function showTestimonial(index) {
    DOM.testimonials.forEach((t, i) => {
        t.classList.toggle('active', i === index);
    });
    
    const dots = DOM.dotsContainer?.querySelectorAll('.slider-dot');
    dots?.forEach((d, i) => {
        d.classList.toggle('active', i === index);
    });
    
    DOM.currentTestimonial = index;
}

// ========== SCROLL OBSERVER ==========
function initScrollObserver() {
    const sections = document.querySelectorAll('section');
    
    const scrollObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('section-visible');
                AppState.activeSection = entry.target.id || null;
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px'
    });
    
    sections.forEach(section => {
        scrollObserver.observe(section);
    });
    
    console.log('   Scroll observer initialized:', sections.length, 'sections');
}

// ========== NETWORK MONITOR ==========
function initNetworkMonitor() {
    window.addEventListener('online', () => {
        AppState.networkStatus = true;
        showToast('Back online! 🌐', 'success');
        console.log('🌐 Network: Online');
    });
    
    window.addEventListener('offline', () => {
        AppState.networkStatus = false;
        showToast('You are offline. Some features may be limited.', 'warning');
        console.log('📡 Network: Offline');
    });
    
    console.log('   Network monitor initialized:', navigator.onLine ? 'Online' : 'Offline');
}

// ========== KEYBOARD SHORTCUTS ==========
function initKeyboardShortcuts() {
    document.addEventListener('keydown', (event) => {
        // Ctrl/Cmd + T: Toggle theme
        if ((event.ctrlKey || event.metaKey) && event.key === 't') {
            event.preventDefault();
            toggleTheme();
        }
        
        // Ctrl/Cmd + M: Toggle sound
        if ((event.ctrlKey || event.metaKey) && event.key === 'm') {
            event.preventDefault();
            toggleSound();
        }
        
        // Ctrl/Cmd + Shift + P: Toggle particles
        if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'P') {
            event.preventDefault();
            toggleParticles();
        }
        
        // F11 or Ctrl/Cmd + F: Toggle fullscreen
        if (event.key === 'F11' || ((event.ctrlKey || event.metaKey) && event.key === 'f')) {
            // Handled by browser
        }
        
        // Escape: Close mobile menu
        if (event.key === 'Escape' && DOM.navLinks?.classList.contains('active')) {
            DOM.navLinks.classList.remove('active');
        }
    });
    
    console.log('   Keyboard shortcuts initialized');
}

// ========== THEME MANAGER ==========
function initThemeManager() {
    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem('theme')) {
            AppState.theme = e.matches ? 'dark' : 'light';
            applyTheme(AppState.theme);
        }
    });
    
    console.log('   Theme manager initialized:', AppState.theme);
}

function toggleTheme() {
    AppState.theme = AppState.theme === 'dark' ? 'light' : 'dark';
    applyTheme(AppState.theme);
    localStorage.setItem('theme', AppState.theme);
    showToast(`Theme: ${AppState.theme === 'dark' ? '🌙 Dark' : '☀️ Light'}`, 'info');
    playSoundEffect(1000, 'sine', 0.05);
}

function applyTheme(theme) {
    const root = document.documentElement;
    
    if (theme === 'light') {
        root.style.setProperty('--bg-primary', '#f5f5f7');
        root.style.setProperty('--bg-secondary', '#ffffff');
        root.style.setProperty('--bg-card', '#ffffff');
        root.style.setProperty('--bg-glass', 'rgba(255, 255, 255, 0.85)');
        root.style.setProperty('--text-primary', '#1a1a2e');
        root.style.setProperty('--text-secondary', '#4a4a6a');
        root.style.setProperty('--border-glass', 'rgba(0, 0, 0, 0.1)');
    } else {
        root.style.setProperty('--bg-primary', '#0a0a0f');
        root.style.setProperty('--bg-secondary', '#12121a');
        root.style.setProperty('--bg-card', '#161625');
        root.style.setProperty('--bg-glass', 'rgba(22, 22, 37, 0.82)');
        root.style.setProperty('--text-primary', '#e8e8f0');
        root.style.setProperty('--text-secondary', '#a0a0b8');
        root.style.setProperty('--border-glass', 'rgba(255, 255, 255, 0.1)');
    }
}

// ========== PERFORMANCE MONITOR ==========
function initPerformanceMonitor() {
    setInterval(() => {
        const now = performance.now();
        const elapsed = now - AppState.lastFpsUpdate;
        
        if (elapsed >= AppState.fpsUpdateInterval) {
            AppState.fps = Math.round((AppState.frameCount / elapsed) * 1000);
            AppState.frameCount = 0;
            AppState.lastFpsUpdate = now;
        }
    }, AppState.fpsUpdateInterval);
    
    console.log('   Performance monitor initialized');
}

// ========== ERROR HANDLER ==========
function initErrorHandler() {
    window.addEventListener('error', (event) => {
        const error = {
            message: event.message,
            source: event.filename,
            line: event.lineno,
            column: event.colno,
            timestamp: new Date().toISOString()
        };
        
        AppState.errors.push(error);
        if (AppState.errors.length > 50) {
            AppState.errors.shift();
        }
        
        console.error('❌ Runtime error:', error);
    });
    
    window.addEventListener('unhandledrejection', (event) => {
        console.error('❌ Unhandled promise rejection:', event.reason);
        
        AppState.errors.push({
            message: 'Promise rejection: ' + (event.reason?.message || String(event.reason)),
            timestamp: new Date().toISOString()
        });
    });
    
    console.log('   Error handler initialized');
}

// ========== BATTERY MONITOR ==========
function initBatteryMonitor() {
    if ('getBattery' in navigator) {
        navigator.getBattery().then(battery => {
            AppState.batteryLevel = battery.level * 100;
            
            battery.addEventListener('levelchange', () => {
                AppState.batteryLevel = battery.level * 100;
            });
            
            battery.addEventListener('chargingchange', () => {
                if (battery.charging) {
                    console.log('🔋 Device is charging');
                }
            });
        });
    }
}

// ========== GLOBAL EVENT LISTENERS ==========
function setupGlobalListeners() {
    // Mouse move for cursor
    document.addEventListener('mousemove', (e) => {
        updateCursorPosition(e);
        handleCursorHover(e);
    });
    
    // Window resize
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            AppState.screenWidth = window.innerWidth;
            AppState.screenHeight = window.innerHeight;
            resizeCanvas();
            createParticles();
            AppState.performanceMetrics.resizeEvents++;
        }, 250);
    });
    
    // Scroll tracking
    window.addEventListener('scroll', () => {
        AppState.scrollPosition = window.scrollY;
        AppState.performanceMetrics.scrollEvents++;
    }, { passive: true });
    
    // Visibility change
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            console.log('👁️ Page hidden – pausing intensive animations');
        } else {
            console.log('👁️ Page visible – resuming animations');
            AppState.lastFpsUpdate = performance.now();
        }
    });
    
    // Touch events for mobile
    if (AppState.isMobile) {
        document.addEventListener('touchstart', () => {}, { passive: true });
        document.addEventListener('touchmove', () => {}, { passive: true });
    }
    
    console.log('   Global listeners setup complete');
}

// ========== ANIMATION LOOP ==========
function animationLoop(timestamp) {
    AppState.frameCount++;
    AppState.lastFrameTime = timestamp;
    
    if (DOM.ctx && DOM.canvas && !document.hidden) {
        DOM.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        
        // Update and draw particles
        DOM.particles.forEach(particle => {
            particle.update(
                window.innerWidth,
                window.innerHeight,
                AppState.mouseX,
                AppState.mouseY
            );
            particle.draw(DOM.ctx);
        });
        
        // Draw connections
        drawConnections(DOM.ctx, DOM.particles, AppState.connectionDistance);
    }
    
    requestAnimationFrame(animationLoop);
}

// ========== SOUND ENGINE ==========
function initSoundEngine() {
    try {
        AppState.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        console.log('   Sound engine initialized');
    } catch (error) {
        console.warn('⚠️ Web Audio API not supported');
        AppState.soundEnabled = false;
    }
}

function playSoundEffect(frequency, type = 'sine', duration = 0.1, volume = 0.3) {
    if (!AppState.soundEnabled || !AppState.audioContext) return;
    
    try {
        const oscillator = AppState.audioContext.createOscillator();
        const gainNode = AppState.audioContext.createGain();
        
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, AppState.audioContext.currentTime);
        
        gainNode.gain.setValueAtTime(volume, AppState.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, AppState.audioContext.currentTime + duration);
        
        oscillator.connect(gainNode);
        gainNode.connect(AppState.audioContext.destination);
        
        oscillator.start(AppState.audioContext.currentTime);
        oscillator.stop(AppState.audioContext.currentTime + duration);
    } catch (error) {
        // Silently fail – sound is non-critical
    }
}

function toggleSound() {
    AppState.soundEnabled = !AppState.soundEnabled;
    localStorage.setItem('soundEnabled', AppState.soundEnabled.toString());
    showToast(AppState.soundEnabled ? '🔊 Sound ON' : '🔇 Sound OFF', 'info');
}

function toggleParticles() {
    AppState.particleCount = AppState.particleCount === 0 ? 90 : 0;
    createParticles();
    showToast(
        AppState.particleCount > 0 ? '✨ Particles ON' : 'Particles OFF',
        'info'
    );
}

// ========== TOAST NOTIFICATION ==========
function showToast(message, type = 'info') {
    // Check if toast container exists
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        container.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 10000;
            display: flex;
            flex-direction: column;
            gap: 10px;
        `;
        document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.style.cssText = `
        padding: 12px 20px;
        border-radius: 12px;
        background: var(--bg-glass);
        backdrop-filter: blur(10px);
        border: 1px solid var(--border-glass);
        color: var(--text-primary);
        font-size: 0.9rem;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
        max-width: 350px;
        word-wrap: break-word;
        box-shadow: 0 4px 15px rgba(0,0,0,0.3);
    `;
    toast.textContent = message;
    
    container.appendChild(toast);
    
    // Trigger animation
    requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(0)';
    });
    
    // Auto-remove
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ========== GLOBAL API EXPOSURE ==========
function exposeGlobalAPI() {
    window.partialDropper = {
        // State
        state: AppState,
        
        // Sound
        playSound: playSoundEffect,
        toggleSound: toggleSound,
        
        // Theme
        toggleTheme: toggleTheme,
        getTheme: () => AppState.theme,
        
        // Particles
        toggleParticles: toggleParticles,
        getParticleCount: () => AppState.particleCount,
        
        // Toast
        showToast: showToast,
        
        // Performance
        getFPS: () => AppState.fps,
        getPerformanceMetrics: () => AppState.performanceMetrics,
        
        // Errors
        getErrors: () => AppState.errors,
        
        // Version
        version: '3.0.0-ultra'
    };
    
    console.log('   Global API exposed: window.partialDropper');
}

// ========== INITIALIZE ON DOM LOAD ==========
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initSoundEngine();
        initializeApp();
    });
} else {
    initSoundEngine();
    initializeApp();
}

// ========== EXPORT FOR TESTING ==========
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        AppState,
        Particle,
        initializeApp,
        playSoundEffect,
        showToast,
        toggleTheme,
        toggleSound,
        toggleParticles
    };
}

console.log('✅ main.js loaded successfully |', new Date().toLocaleTimeString());

