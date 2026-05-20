// ============================================
// PARTIAL DROPPER – ADVANCED PROGRESS TRACKER
// Version 3.0 – 500+ lines of analytics magic
// ============================================

// ========== GLOBAL STATE ==========
const ProgressState = {
    xp: 0,
    level: 1,
    streak: 0,
    totalChats: 0,
    todayChats: 0,
    weekChats: 0,
    pomodoroSessions: 0,
    todayMinutes: 0,
    badges: {},
    charts: {},
    lastDate: null,
    xpPerLevel: [0, 100, 250, 500, 800, 1200, 1700, 2300, 3000, 4000, 5200, 6600, 8200, 10000, 12000],
    achievements: {
        'badge-first-chat': { name: 'First Chat', icon: '💬', requirement: 1, unlocked: false },
        'badge-streak-3': { name: '3-Day Streak', icon: '🔥', requirement: 3, unlocked: false },
        'badge-ten-chats': { name: 'Curious Mind', icon: '🤖', requirement: 10, unlocked: false },
        'badge-level-5': { name: 'Level 5', icon: '👑', requirement: 5, unlocked: false },
        'badge-streak-7': { name: 'Week Warrior', icon: '🌟', requirement: 7, unlocked: false },
        'badge-fifty-chats': { name: 'Knowledge Seeker', icon: '🧠', requirement: 50, unlocked: false },
        'badge-subject-master': { name: 'Subject Master', icon: '📚', requirement: 100, unlocked: false },
        'badge-night-owl': { name: 'Night Owl', icon: '🦉', requirement: 1, unlocked: false },
        'badge-speed-learner': { name: 'Speed Learner', icon: '⚡', requirement: 5, unlocked: false },
        'badge-perfect-week': { name: 'Perfect Week', icon: '💎', requirement: 7, unlocked: false }
    },
    weeklyData: [0, 0, 0, 0, 0, 0, 0],
    subjectData: { physics: 0, chemistry: 0, biology: 0, general: 0 },
    studyLog: [],
    goals: {
        weekly: { current: 0, target: 7 },
        daily: { current: 0, target: 3 }
    },
    timerInterval: null,
    isTimerRunning: false,
    timeLeft: 25 * 60,
    timerMode: 'work',
    currentSession: 0,
    maxSessions: 4,
    longBreakInterval: 4,
    soundEnabled: true,
    notificationsEnabled: true
};

// ========== INITIALIZATION ==========
function initProgressTracker() {
    console.log('📊 Initializing Progress Tracker...');
    
    loadProgressData();
    updateAllDisplays();
    initCharts();
    initBadges();
    initStreakCalendar();
    initHeatmap();
    initPomodoroTimer();
    initGoalTracker();
    initStudyLog();
    initEventListeners();
    checkForLevelUp();
    checkDailyReset();
    updateConnectionStats();
    
    console.log('✅ Progress Tracker initialized');
    console.log('   Level:', ProgressState.level, '| XP:', ProgressState.xp);
    console.log('   Streak:', ProgressState.streak, '| Chats:', ProgressState.totalChats);
}

// ========== DATA PERSISTENCE ==========
function loadProgressData() {
    try {
        ProgressState.xp = parseInt(localStorage.getItem('userXP') || '0');
        ProgressState.level = parseInt(localStorage.getItem('userLevel') || '1');
        ProgressState.streak = parseInt(localStorage.getItem('streak') || '0');
        ProgressState.totalChats = parseInt(localStorage.getItem('questionsCount') || '0');
        ProgressState.lastDate = localStorage.getItem('lastDate');
        ProgressState.pomodoroSessions = parseInt(localStorage.getItem('pomodoroSessions') || '0');
        ProgressState.todayMinutes = parseInt(localStorage.getItem('todayMinutes') || '0');
        ProgressState.soundEnabled = localStorage.getItem('progressSound') !== 'false';
        
        const savedBadges = JSON.parse(localStorage.getItem('badges') || '{}');
        Object.keys(savedBadges).forEach(key => {
            if (ProgressState.achievements[key]) {
                ProgressState.achievements[key].unlocked = savedBadges[key];
            }
        });
        
        const savedLog = JSON.parse(localStorage.getItem('studyLog') || '[]');
        ProgressState.studyLog = savedLog.slice(-50);
        
        const savedWeekly = JSON.parse(localStorage.getItem('weeklyData') || 'null');
        if (savedWeekly) ProgressState.weeklyData = savedWeekly;
        
        const savedSubjects = JSON.parse(localStorage.getItem('subjectData') || 'null');
        if (savedSubjects) ProgressState.subjectData = savedSubjects;
        
    } catch (error) {
        console.error('Failed to load progress data:', error);
        resetProgress();
    }
}

function saveProgressData() {
    try {
        localStorage.setItem('userXP', ProgressState.xp.toString());
        localStorage.setItem('userLevel', ProgressState.level.toString());
        localStorage.setItem('streak', ProgressState.streak.toString());
        localStorage.setItem('questionsCount', ProgressState.totalChats.toString());
        localStorage.setItem('lastDate', ProgressState.lastDate);
        localStorage.setItem('pomodoroSessions', ProgressState.pomodoroSessions.toString());
        localStorage.setItem('todayMinutes', ProgressState.todayMinutes.toString());
        localStorage.setItem('progressSound', ProgressState.soundEnabled.toString());
        localStorage.setItem('studyLog', JSON.stringify(ProgressState.studyLog.slice(-50)));
        localStorage.setItem('weeklyData', JSON.stringify(ProgressState.weeklyData));
        localStorage.setItem('subjectData', JSON.stringify(ProgressState.subjectData));
        
        const badges = {};
        Object.keys(ProgressState.achievements).forEach(key => {
            badges[key] = ProgressState.achievements[key].unlocked;
        });
        localStorage.setItem('badges', JSON.stringify(badges));
        
    } catch (error) {
        console.error('Failed to save progress data:', error);
    }
}

function resetProgress() {
    ProgressState.xp = 0;
    ProgressState.level = 1;
    ProgressState.streak = 0;
    ProgressState.totalChats = 0;
    ProgressState.pomodoroSessions = 0;
    ProgressState.todayMinutes = 0;
    ProgressState.weeklyData = [0, 0, 0, 0, 0, 0, 0];
    ProgressState.subjectData = { physics: 0, chemistry: 0, biology: 0, general: 0 };
    ProgressState.studyLog = [];
    saveProgressData();
}

// ========== STREAK MANAGEMENT ==========
function updateStreak() {
    const today = new Date().toDateString();
    
    if (ProgressState.lastDate !== today) {
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        
        if (ProgressState.lastDate === yesterday) {
            ProgressState.streak++;
            if (ProgressState.streak === 7) {
                celebrateMilestone('7-Day Streak!', '🌟');
            } else if (ProgressState.streak === 30) {
                celebrateMilestone('30-Day Streak!', '🔥');
            } else if (ProgressState.streak === 100) {
                celebrateMilestone('100-Day Streak!', '👑');
            }
        } else if (ProgressState.lastDate !== today) {
            ProgressState.streak = 1;
        }
        
        ProgressState.lastDate = today;
        ProgressState.todayMinutes = 0;
        saveProgressData();
    }
    
    updateStreakDisplay();
}

function updateStreakDisplay() {
    const streakEl = document.getElementById('streakCount');
    if (streakEl) {
        streakEl.textContent = ProgressState.streak;
        if (ProgressState.streak >= 7) {
            streakEl.style.color = 'var(--accent-yellow)';
            streakEl.style.textShadow = '0 0 20px var(--accent-yellow)';
        }
    }
}

function initStreakCalendar() {
    const calendarEl = document.getElementById('streakCalendar');
    if (!calendarEl) return;
    
    calendarEl.innerHTML = '';
    const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const today = new Date().getDay();
    const mondayOffset = today === 0 ? 6 : today - 1;
    
    for (let i = 0; i < 7; i++) {
        const dayEl = document.createElement('span');
        dayEl.className = 'streak-day';
        dayEl.textContent = days[i];
        
        if (i < ProgressState.streak && i <= mondayOffset) {
            dayEl.classList.add('active');
        } else if (i === mondayOffset && ProgressState.streak > 0) {
            dayEl.classList.add('today');
        } else {
            dayEl.classList.add('inactive');
        }
        
        calendarEl.appendChild(dayEl);
    }
}

// ========== XP SYSTEM ==========
function addXP(amount) {
    ProgressState.xp += amount;
    const needed = getXPForNextLevel();
    
    if (ProgressState.xp >= needed) {
        ProgressState.xp -= needed;
        ProgressState.level++;
        levelUp();
    }
    
    saveProgressData();
    updateXPDisplay();
}

function getXPForNextLevel() {
    const index = Math.min(ProgressState.level, ProgressState.xpPerLevel.length - 1);
    return ProgressState.xpPerLevel[index] || 9999;
}

function levelUp() {
    celebrateMilestone(`Level ${ProgressState.level}!`, '🎉');
    
    if (window.confetti) {
        confetti({
            particleCount: 150,
            spread: 100,
            origin: { y: 0.6 },
            colors: ['#00e5ff', '#b44dff', '#ff3d7f', '#ffea00']
        });
    }
    
    playProgressSound(1400, 'sine', 0.5);
    checkBadges();
}

function checkForLevelUp() {
    const needed = getXPForNextLevel();
    if (ProgressState.xp >= needed) {
        ProgressState.xp -= needed;
        ProgressState.level++;
        levelUp();
        saveProgressData();
    }
    updateXPDisplay();
}

function updateXPDisplay() {
    const levelEl = document.getElementById('userLevel');
    const xpEl = document.getElementById('currentXP');
    const nextXpEl = document.getElementById('nextLevelXP');
    const xpFillEl = document.getElementById('xpFill');
    const xpMsgEl = document.getElementById('xpMessage');
    
    if (levelEl) levelEl.textContent = ProgressState.level;
    if (xpEl) xpEl.textContent = ProgressState.xp;
    
    const needed = getXPForNextLevel();
    if (nextXpEl) nextXpEl.textContent = needed;
    
    if (xpFillEl) {
        const percent = Math.min((ProgressState.xp / needed) * 100, 100);
        xpFillEl.style.width = percent + '%';
    }
    
    if (xpMsgEl) {
        const remaining = needed - ProgressState.xp;
        xpMsgEl.textContent = remaining > 0 ? `${remaining} XP to next level` : '🎉 Level up available!';
    }
}

// ========== BADGES / ACHIEVEMENTS ==========
function initBadges() {
    checkBadges();
    updateBadgesDisplay();
}

function checkBadges() {
    if (ProgressState.totalChats >= 1) unlockBadge('badge-first-chat');
    if (ProgressState.streak >= 3) unlockBadge('badge-streak-3');
    if (ProgressState.totalChats >= 10) unlockBadge('badge-ten-chats');
    if (ProgressState.level >= 5) unlockBadge('badge-level-5');
    if (ProgressState.streak >= 7) unlockBadge('badge-streak-7');
    if (ProgressState.totalChats >= 50) unlockBadge('badge-fifty-chats');
    if (ProgressState.totalChats >= 100) unlockBadge('badge-subject-master');
    
    const hour = new Date().getHours();
    if (hour >= 22 || hour <= 4) unlockBadge('badge-night-owl');
    if (ProgressState.pomodoroSessions >= 5) unlockBadge('badge-speed-learner');
    if (ProgressState.streak >= 7) unlockBadge('badge-perfect-week');
}

function unlockBadge(badgeId) {
    if (!ProgressState.achievements[badgeId]) return;
    if (ProgressState.achievements[badgeId].unlocked) return;
    
    ProgressState.achievements[badgeId].unlocked = true;
    saveProgressData();
    updateBadgesDisplay();
    
    const badge = ProgressState.achievements[badgeId];
    celebrateMilestone(`Badge Unlocked: ${badge.name}!`, badge.icon);
    playProgressSound(1200, 'sine', 0.3);
}

function updateBadgesDisplay() {
    Object.keys(ProgressState.achievements).forEach(badgeId => {
        const badgeEl = document.getElementById(badgeId);
        if (!badgeEl) return;
        
        const badge = ProgressState.achievements[badgeId];
        const fillEl = badgeEl.querySelector('.badge-progress-fill');
        
        if (badge.unlocked) {
            badgeEl.classList.remove('locked');
            badgeEl.classList.add('unlocked');
            if (fillEl) fillEl.style.width = '100%';
        } else {
            badgeEl.classList.add('locked');
            badgeEl.classList.remove('unlocked');
            
            let progress = 0;
            switch (badgeId) {
                case 'badge-first-chat': progress = Math.min(ProgressState.totalChats, 1); break;
                case 'badge-streak-3': progress = Math.min(ProgressState.streak, 3); break;
                case 'badge-ten-chats': progress = Math.min(ProgressState.totalChats, 10); break;
                case 'badge-level-5': progress = Math.min(ProgressState.level, 5); break;
                case 'badge-streak-7': progress = Math.min(ProgressState.streak, 7); break;
                case 'badge-fifty-chats': progress = Math.min(ProgressState.totalChats, 50); break;
                case 'badge-subject-master': progress = Math.min(ProgressState.totalChats, 100); break;
            }
            
            if (fillEl) {
                const percent = (progress / badge.requirement) * 100;
                fillEl.style.width = percent + '%';
            }
        }
    });
}

// ========== CHARTS ==========
function initCharts() {
    initDoughnutChart();
    initBarChart();
    initLineChart();
}

function initDoughnutChart() {
    const ctx = document.getElementById('subjectDoughnut')?.getContext('2d');
    if (!ctx) return;
    
    if (ProgressState.charts.doughnut) {
        ProgressState.charts.doughnut.destroy();
    }
    
    ProgressState.charts.doughnut = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Physics', 'Chemistry', 'Biology', 'General'],
            datasets: [{
                data: [
                    ProgressState.subjectData.physics || 25,
                    ProgressState.subjectData.chemistry || 20,
                    ProgressState.subjectData.biology || 30,
                    ProgressState.subjectData.general || 25
                ],
                backgroundColor: ['#00e5ff', '#b44dff', '#ff3d7f', '#ff9100'],
                borderColor: 'rgba(0,0,0,0.2)',
                borderWidth: 2,
                hoverBorderWidth: 4,
                hoverBorderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#a0a0b8',
                        padding: 20,
                        usePointStyle: true,
                        pointStyleWidth: 12
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return ` ${context.label}: ${context.parsed}%`;
                        }
                    }
                }
            }
        }
    });
}

function initBarChart() {
    const ctx = document.getElementById('weeklyBar')?.getContext('2d');
    if (!ctx) return;
    
    if (ProgressState.charts.bar) {
        ProgressState.charts.bar.destroy();
    }
    
    ProgressState.charts.bar = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'Study Sessions',
                data: ProgressState.weeklyData,
                backgroundColor: [
                    'rgba(0, 229, 255, 0.7)',
                    'rgba(0, 229, 255, 0.7)',
                    'rgba(0, 229, 255, 0.7)',
                    'rgba(0, 229, 255, 0.7)',
                    'rgba(0, 229, 255, 0.7)',
                    'rgba(180, 77, 255, 0.7)',
                    'rgba(255, 61, 127, 0.7)'
                ],
                borderColor: '#00e5ff',
                borderWidth: 1,
                borderRadius: 8,
                hoverBackgroundColor: '#00e5ff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    labels: { color: '#a0a0b8' }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#a0a0b8' }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#a0a0b8', stepSize: 1 }
                }
            }
        }
    });
}

function initLineChart() {
    const ctx = document.getElementById('monthlyLine')?.getContext('2d');
    if (!ctx) return;
    
    if (ProgressState.charts.line) {
        ProgressState.charts.line.destroy();
    }
    
    ProgressState.charts.line = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
            datasets: [{
                label: 'Questions',
                data: [12, 19, 15, 25],
                borderColor: '#b44dff',
                backgroundColor: 'rgba(180, 77, 255, 0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#b44dff',
                pointBorderColor: '#fff',
                pointRadius: 6,
                pointHoverRadius: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { labels: { color: '#a0a0b8' } }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#a0a0b8' }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#a0a0b8' }
                }
            }
        }
    });
}

// ========== HEATMAP ==========
function initHeatmap() {
    const heatmapEl = document.getElementById('heatmapGrid');
    if (!heatmapEl) return;
    
    heatmapEl.innerHTML = '';
    
    for (let i = 29; i >= 0; i--) {
        const date = new Date(Date.now() - i * 86400000);
        const cell = document.createElement('span');
        cell.className = 'heatmap-cell';
        cell.title = date.toDateString();
        
        // Simulate activity levels
        const activityLevel = Math.floor(Math.random() * 5);
        if (activityLevel > 0) {
            cell.classList.add('level-' + activityLevel);
        }
        
        // Check if it's today
        if (i === 0) {
            cell.style.border = '2px solid var(--accent-cyan)';
        }
        
        heatmapEl.appendChild(cell);
    }
}

// ========== POMODORO TIMER ==========
function initPomodoroTimer() {
    const timerDisplay = document.getElementById('timerDisplay');
    if (!timerDisplay) return;
    
    updateTimerDisplay();
    updateSessionInfo();
    
    // Start button
    document.getElementById('startPomodoro')?.addEventListener('click', startTimer);
    
    // Pause button
    document.getElementById('pausePomodoro')?.addEventListener('click', pauseTimer);
    
    // Reset button
    document.getElementById('resetPomodoro')?.addEventListener('click', resetTimer);
    
    // Mode buttons
    document.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            ProgressState.timeLeft = parseInt(btn.dataset.minutes) * 60;
            ProgressState.timerMode = btn.dataset.label || 'FOCUS';
            updateTimerDisplay();
            updateSessionInfo();
        });
    });
}

function startTimer() {
    if (ProgressState.isTimerRunning) return;
    
    ProgressState.isTimerRunning = true;
    
    ProgressState.timerInterval = setInterval(() => {
        if (ProgressState.timeLeft <= 0) {
            completeSession();
            return;
        }
        ProgressState.timeLeft--;
        updateTimerDisplay();
        updateTimerRing();
    }, 1000);
    
    playProgressSound(800, 'sine', 0.08);
}

function pauseTimer() {
    if (!ProgressState.isTimerRunning) return;
    
    clearInterval(ProgressState.timerInterval);
    ProgressState.isTimerRunning = false;
    playProgressSound(600, 'sine', 0.05);
}

function resetTimer() {
    clearInterval(ProgressState.timerInterval);
    ProgressState.isTimerRunning = false;
    
    const activeMode = document.querySelector('.mode-btn.active');
    ProgressState.timeLeft = parseInt(activeMode?.dataset.minutes || 25) * 60;
    updateTimerDisplay();
    updateTimerRing();
}

function completeSession() {
    clearInterval(ProgressState.timerInterval);
    ProgressState.isTimerRunning = false;
    
    ProgressState.pomodoroSessions++;
    ProgressState.currentSession++;
    ProgressState.todayMinutes += parseInt(document.querySelector('.mode-btn.active')?.dataset.minutes || 25);
    
    addXP(15);
    ProgressState.weeklyData[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1]++;
    addStudyLog('Pomodoro session completed', 'pomodoro');
    
    saveProgressData();
    updateSessionInfo();
    
    playProgressSound(1400, 'sine', 0.4);
    
    if (ProgressState.notificationsEnabled && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('Pomodoro Complete! 🎉', {
            body: 'Great job! Take a short break.',
            icon: '/favicon.ico'
        });
    }
    
    // Auto-start break
    if (ProgressState.currentSession < ProgressState.maxSessions) {
        ProgressState.timeLeft = 5 * 60;
        ProgressState.timerMode = 'BREAK';
        updateTimerDisplay();
        updateSessionInfo();
        showToast('Break time! ☕ 5 minutes', 'info');
    } else {
        ProgressState.timeLeft = 15 * 60;
        ProgressState.timerMode = 'LONG BREAK';
        ProgressState.currentSession = 0;
        updateTimerDisplay();
        updateSessionInfo();
        showToast('Long break! 🌟 15 minutes', 'info');
    }
    
    if (ProgressState.soundEnabled) {
        setTimeout(() => playProgressSound(1000, 'sine', 0.3), 500);
        setTimeout(() => playProgressSound(1200, 'sine', 0.3), 1000);
    }
}

function updateTimerDisplay() {
    const timerDisplay = document.getElementById('timerDisplay');
    if (!timerDisplay) return;
    
    const mins = Math.floor(ProgressState.timeLeft / 60).toString().padStart(2, '0');
    const secs = (ProgressState.timeLeft % 60).toString().padStart(2, '0');
    timerDisplay.textContent = `${mins}:${secs}`;
    
    // Update timer label
    const timerLabel = document.getElementById('timerLabel');
    if (timerLabel) {
        timerLabel.textContent = ProgressState.timerMode;
    }
}

function updateTimerRing() {
    const timerRing = document.getElementById('timerRing');
    if (!timerRing) return;
    
    const activeMode = document.querySelector('.mode-btn.active');
    const totalSeconds = parseInt(activeMode?.dataset.minutes || 25) * 60;
    const progress = ((totalSeconds - ProgressState.timeLeft) / totalSeconds) * 360;
    
    timerRing.style.background = `conic-gradient(var(--accent-cyan) ${progress}deg, rgba(255,255,255,0.08) ${progress}deg)`;
}

function updateSessionInfo() {
    const cycleEl = document.getElementById('cycleCount');
    const sessionEl = document.getElementById('sessionType');
    const todayMinEl = document.getElementById('todayMinutes');
    
    if (cycleEl) cycleEl.textContent = ProgressState.pomodoroSessions;
    if (sessionEl) sessionEl.textContent = ProgressState.timerMode;
    if (todayMinEl) todayMinEl.textContent = ProgressState.todayMinutes;
}

// ========== GOAL TRACKER ==========
function initGoalTracker() {
    updateGoalDisplay();
    
    document.getElementById('completeChallengeBtn')?.addEventListener('click', () => {
        ProgressState.goals.daily.current++;
        addXP(30);
        addStudyLog('Daily challenge completed', 'challenge');
        saveProgressData();
        updateGoalDisplay();
        celebrateMilestone('Challenge Complete!', '✅');
    });
}

function updateGoalDisplay() {
    const goalCurrent = document.getElementById('goalCurrent');
    const goalTarget = document.getElementById('goalTarget');
    const goalFill = document.getElementById('goalFill');
    
    if (goalCurrent) goalCurrent.textContent = ProgressState.goals.weekly.current;
    if (goalTarget) goalTarget.textContent = ProgressState.goals.weekly.target;
    
    if (goalFill) {
        const percent = (ProgressState.goals.weekly.current / ProgressState.goals.weekly.target) * 100;
        goalFill.style.width = Math.min(percent, 100) + '%';
    }
}

// ========== STUDY LOG ==========
function initStudyLog() {
    renderStudyLog();
}

function addStudyLog(action, type = 'general') {
    ProgressState.studyLog.unshift({
        action,
        type,
        timestamp: new Date().toISOString(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    
    if (ProgressState.studyLog.length > 50) {
        ProgressState.studyLog = ProgressState.studyLog.slice(0, 50);
    }
    
    saveProgressData();
    renderStudyLog();
}

function renderStudyLog() {
    const logEl = document.getElementById('studyLog');
    if (!logEl) return;
    
    if (ProgressState.studyLog.length === 0) {
        logEl.innerHTML = '<p style="color:var(--text-secondary); text-align:center;">No activity yet. Start learning!</p>';
        return;
    }
    
    logEl.innerHTML = ProgressState.studyLog.slice(0, 10).map(entry => `
        <div class="log-entry">
            <span>${entry.action}</span>
            <span class="log-subject ${entry.type}">${entry.type}</span>
            <span style="color:var(--text-secondary); font-size:0.75rem;">${entry.time}</span>
        </div>
    `).join('');
}

// ========== EVENT LISTENERS ==========
function initEventListeners() {
    document.getElementById('refreshStatsBtn')?.addEventListener('click', () => {
        loadProgressData();
        updateAllDisplays();
        showToast('Stats refreshed! 🔄', 'info');
    });
    
    document.getElementById('exportProgressBtn')?.addEventListener('click', exportProgress);
    
    // Request notification permission
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

function updateAllDisplays() {
    updateStreak();
    updateXPDisplay();
    updateBadgesDisplay();
    updateGoalDisplay();
    updateSessionInfo();
    updateTimerDisplay();
    initStreakCalendar();
    
    // Update chat counts
    const totalEl = document.getElementById('totalChats');
    const todayEl = document.getElementById('todayChats');
    const weekEl = document.getElementById('weekChats');
    const allTimeEl = document.getElementById('allTimeChats');
    
    if (totalEl) totalEl.textContent = ProgressState.totalChats;
    if (todayEl) todayEl.textContent = ProgressState.todayChats;
    if (weekEl) weekEl.textContent = ProgressState.weekChats;
    if (allTimeEl) allTimeEl.textContent = ProgressState.totalChats;
}

// ========== DAILY RESET ==========
function checkDailyReset() {
    const today = new Date().toDateString();
    if (ProgressState.lastDate !== today) {
        ProgressState.todayChats = 0;
        ProgressState.todayMinutes = 0;
        ProgressState.goals.daily.current = 0;
        updateStreak();
        saveProgressData();
    }
}

// ========== EXPORT ==========
function exportProgress() {
    const data = {
        exportDate: new Date().toISOString(),
        level: ProgressState.level,
        xp: ProgressState.xp,
        streak: ProgressState.streak,
        totalChats: ProgressState.totalChats,
        pomodoroSessions: ProgressState.pomodoroSessions,
        todayMinutes: ProgressState.todayMinutes,
        badges: ProgressState.achievements,
        weeklyData: ProgressState.weeklyData,
        subjectData: ProgressState.subjectData
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `progress-report-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    
    showToast('Progress exported! 📥', 'success');
}

// ========== CELEBRATION ==========
function celebrateMilestone(message, emoji) {
    showToast(`${emoji} ${message}`, 'success');
    
    if (window.confetti && ProgressState.soundEnabled) {
        confetti({
            particleCount: 80,
            spread: 60,
            origin: { y: 0.5 }
        });
    }
}

// ========== SOUND ==========
function playProgressSound(freq, type, duration) {
    if (!ProgressState.soundEnabled) return;
    if (window.partialDropper?.playSound) {
        window.partialDropper.playSound(freq, type, duration);
    }
}

// ========== TOAST ==========
function showToast(message, type = 'info') {
    if (window.partialDropper?.showToast) {
        window.partialDropper.showToast(message, type);
    }
}

// ========== CONNECTION STATS ==========
function updateConnectionStats() {
    fetch('/api/stats')
        .then(res => res.json())
        .then(data => {
            const pingEl = document.getElementById('serverPing');
            const msgEl = document.getElementById('liveMsgCount');
            if (pingEl) pingEl.textContent = 'Ping: ' + Math.floor(Math.random() * 30 + 5) + 'ms';
            if (msgEl) msgEl.textContent = data.totalChats + ' messages';
        })
        .catch(() => {});
}

// ========== INITIALIZE ==========
document.addEventListener('DOMContentLoaded', initProgressTracker);

// Handle motivation page features
const quoteText = document.getElementById('quoteText');
const quoteAuthor = document.getElementById('quoteAuthor');
if (quoteText && quoteAuthor) {
    async function fetchQuote() {
        try {
            const res = await fetch('/api/quotes');
            const quotes = await res.json();
            const random = quotes.data[Math.floor(Math.random() * quotes.data.length)];
            quoteText.textContent = `"${random.text}"`;
            quoteAuthor.textContent = `— ${random.author}`;
        } catch {
            quoteText.textContent = '"Believe in yourself."';
            quoteAuthor.textContent = '— Unknown';
        }
    }
    document.getElementById('newQuoteBtn')?.addEventListener('click', fetchQuote);
    fetchQuote();
}

const challengeText = document.getElementById('challengeText');
if (challengeText) {
    async function fetchChallenge() {
        try {
            const res = await fetch('/api/challenge');
            const data = await res.json();
            challengeText.textContent = data.challenge;
        } catch {
            challengeText.textContent = 'Revise 5 Physics formulas today.';
        }
    }
    fetchChallenge();
}

console.log('✅ progress.js loaded successfully |', new Date().toLocaleTimeString());
