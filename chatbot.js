// ============================================
// PARTIAL DROPPER – ADVANCED CHATBOT CLIENT
// Version 3.0 – 500+ lines of interactive magic
// ============================================

// ========== DOM ELEMENT REFERENCES ==========
const chatMessages = document.getElementById('chatMessages');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const typingIndicator = document.getElementById('typingIndicator');
const historyList = document.getElementById('historyList');
const micBtn = document.getElementById('micBtn');
const exportChatBtn = document.getElementById('exportChatBtn');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const muteToggleBtn = document.getElementById('muteToggleBtn');
const feedbackBtn = document.getElementById('feedbackBtn');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const subjectTags = document.querySelectorAll('.subject-tag');
const suggestionPills = document.querySelectorAll('.suggestion-pill');

// ========== APPLICATION STATE ==========
const state = {
    chatHistory: [],
    currentSubject: 'all',
    isTyping: false,
    isMuted: false,
    isListening: false,
    messageCount: 0,
    soundEnabled: true,
    connectionStatus: 'connected',
    lastBotMessageTimestamp: null,
    lastUserMessageTimestamp: null,
    recognition: null,
    retryCount: 0,
    maxRetries: 3,
    apiEndpoint: '/api/chat',
    requestTimeout: 10000, // 10 seconds
    autoScrollEnabled: true,
    keyboardShortcutsEnabled: true,
    suggestionsVisible: true,
    darkThemeEnabled: true,
    fontSize: 'medium',
    quickReplies: [
        'What is mitosis?',
        'Explain Ohm\'s law',
        'Define ionic bond',
        'Newton\'s first law',
        'What is photosynthesis?',
        'Define pH scale',
        'What is DNA replication?',
        'Explain the Doppler effect',
        'What is Avogadro\'s number?',
        'Define natural selection'
    ],
    emojiMap: {
        'physics': '⚛️',
        'chemistry': '🧪',
        'biology': '🧬',
        'general': '📚',
        'error': '⚠️',
        'success': '✅',
        'loading': '⏳',
        'greeting': '👋'
    },
    stats: {
        physicsQuestions: 0,
        chemistryQuestions: 0,
        biologyQuestions: 0,
        generalQuestions: 0,
        totalResponses: 0,
        averageResponseTime: 0,
        responseTimes: []
    }
};

// ========== INITIALIZATION ==========
function initChatbot() {
    loadChatHistory();
    loadUserPreferences();
    setupEventListeners();
    setupKeyboardShortcuts();
    setupVoiceRecognition();
    checkConnectionStatus();
    displayWelcomeMessage();
    updateHistorySidebar();
    updateConnectionIndicator();
    
    // Periodic connection check
    setInterval(checkConnectionStatus, 30000);
    
    // Auto-clean old history
    setInterval(cleanOldHistory, 3600000); // Every hour
    
    console.log('🤖 Partial Dropper Chatbot initialized');
    console.log('   Subject:', state.currentSubject);
    console.log('   Messages:', state.chatHistory.length);
    console.log('   Sound:', state.soundEnabled ? 'ON' : 'OFF');
    console.log('   Voice:', state.recognition ? 'Supported' : 'Not supported');
}

// ========== LOAD PERSISTED DATA ==========
function loadChatHistory() {
    try {
        const saved = localStorage.getItem('chatHistory');
        if (saved) {
            state.chatHistory = JSON.parse(saved);
            // Trim to last 200 messages
            if (state.chatHistory.length > 200) {
                state.chatHistory = state.chatHistory.slice(-200);
            }
        }
    } catch (error) {
        console.error('Failed to load chat history:', error);
        state.chatHistory = [];
    }
}

function loadUserPreferences() {
    try {
        const soundPref = localStorage.getItem('soundEnabled');
        if (soundPref !== null) {
            state.soundEnabled = soundPref === 'true';
        }
        const subjectPref = localStorage.getItem('currentSubject');
        if (subjectPref) {
            state.currentSubject = subjectPref;
        }
        const fontSizePref = localStorage.getItem('fontSize');
        if (fontSizePref) {
            state.fontSize = fontSizePref;
            applyFontSize();
        }
    } catch (error) {
        console.error('Failed to load preferences:', error);
    }
}

function saveChatHistory() {
    try {
        const trimmed = state.chatHistory.slice(-200);
        localStorage.setItem('chatHistory', JSON.stringify(trimmed));
    } catch (error) {
        console.error('Failed to save chat history:', error);
        // Attempt to clear old data if storage is full
        if (error.name === 'QuotaExceededError') {
            state.chatHistory = state.chatHistory.slice(-50);
            localStorage.setItem('chatHistory', JSON.stringify(state.chatHistory));
        }
    }
}

function saveUserPreferences() {
    try {
        localStorage.setItem('soundEnabled', state.soundEnabled.toString());
        localStorage.setItem('currentSubject', state.currentSubject);
        localStorage.setItem('fontSize', state.fontSize);
    } catch (error) {
        console.error('Failed to save preferences:', error);
    }
}

// ========== EVENT LISTENERS SETUP ==========
function setupEventListeners() {
    // Send button click
    sendBtn?.addEventListener('click', handleSendMessage);
    
    // Enter key press
    userInput?.addEventListener('keypress', (event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            handleSendMessage();
        }
    });
    
    // Input change for typing indicator
    userInput?.addEventListener('input', handleInputChange);
    
    // Subject filter tags
    subjectTags.forEach(tag => {
        tag.addEventListener('click', () => {
            const subject = tag.dataset.subject;
            setActiveSubject(subject);
        });
    });
    
    // Quick suggestion pills
    suggestionPills.forEach(pill => {
        pill.addEventListener('click', () => {
            userInput.value = pill.textContent.trim();
            handleSendMessage();
        });
    });
    
    // Mic button
    micBtn?.addEventListener('click', toggleVoiceRecognition);
    
    // Export button
    exportChatBtn?.addEventListener('click', exportChatHistory);
    
    // Clear history button
    clearHistoryBtn?.addEventListener('click', clearChatHistory);
    
    // Mute toggle
    muteToggleBtn?.addEventListener('click', toggleMute);
    
    // Feedback button
    feedbackBtn?.addEventListener('click', showFeedbackDialog);
    
    // Fullscreen button
    fullscreenBtn?.addEventListener('click', toggleFullscreen);
    
    // Scroll listener for auto-scroll
    chatMessages?.addEventListener('scroll', handleScroll);
    
    // Click on history items
    historyList?.addEventListener('click', (event) => {
        const listItem = event.target.closest('li');
        if (listItem && listItem.dataset.message) {
            userInput.value = listItem.dataset.message;
            handleSendMessage();
        }
    });
    
    // Window focus for notification
    window.addEventListener('focus', () => {
        document.title = 'NCERT Chatbot | Partial Dropper';
    });
}

// ========== KEYBOARD SHORTCUTS ==========
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (event) => {
        if (!state.keyboardShortcutsEnabled) return;
        
        // Ctrl/Cmd + K: Focus input
        if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
            event.preventDefault();
            userInput?.focus();
        }
        
        // Ctrl/Cmd + L: Clear input
        if ((event.ctrlKey || event.metaKey) && event.key === 'l') {
            event.preventDefault();
            if (userInput) userInput.value = '';
        }
        
        // Escape: Blur input
        if (event.key === 'Escape') {
            userInput?.blur();
        }
        
        // Ctrl/Cmd + M: Toggle mute
        if ((event.ctrlKey || event.metaKey) && event.key === 'm') {
            event.preventDefault();
            toggleMute();
        }
        
        // Ctrl/Cmd + E: Export chat
        if ((event.ctrlKey || event.metaKey) && event.key === 'e') {
            event.preventDefault();
            exportChatHistory();
        }
    });
}

// ========== VOICE RECOGNITION ==========
function setupVoiceRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
        state.recognition = new SpeechRecognition();
        state.recognition.lang = 'en-US';
        state.recognition.interimResults = false;
        state.recognition.maxAlternatives = 1;
        state.recognition.continuous = false;
        
        state.recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            userInput.value = transcript;
            state.isListening = false;
            updateMicButton();
            
            // Auto-send after voice input
            setTimeout(() => {
                handleSendMessage();
            }, 500);
        };
        
        state.recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            state.isListening = false;
            updateMicButton();
            
            switch (event.error) {
                case 'not-allowed':
                    showToast('Microphone access denied. Please enable it in browser settings.', 'error');
                    break;
                case 'no-speech':
                    showToast('No speech detected. Please try again.', 'warning');
                    break;
                case 'network':
                    showToast('Network error. Voice recognition requires internet.', 'error');
                    break;
                default:
                    showToast('Voice recognition error: ' + event.error, 'error');
            }
        };
        
        state.recognition.onend = () => {
            state.isListening = false;
            updateMicButton();
        };
        
        state.recognition.onstart = () => {
            state.isListening = true;
            updateMicButton();
        };
    } else {
        if (micBtn) {
            micBtn.style.display = 'none';
        }
    }
}

function toggleVoiceRecognition() {
    if (!state.recognition) {
        showToast('Voice recognition is not supported in this browser.', 'warning');
        return;
    }
    
    if (state.isListening) {
        state.recognition.stop();
    } else {
        try {
            state.recognition.start();
        } catch (error) {
            console.error('Failed to start recognition:', error);
            state.isListening = false;
            updateMicButton();
        }
    }
}

function updateMicButton() {
    if (!micBtn) return;
    
    const icon = micBtn.querySelector('i');
    if (state.isListening) {
        icon.className = 'fas fa-microphone-alt';
        micBtn.style.color = 'var(--accent-pink)';
        micBtn.style.animation = 'pulse 1s infinite';
    } else {
        icon.className = 'fas fa-microphone';
        micBtn.style.color = '';
        micBtn.style.animation = '';
    }
}

// ========== MESSAGE HANDLING ==========
function handleSendMessage() {
    const message = userInput.value.trim();
    
    if (!message) return;
    
    if (message.length > 500) {
        showToast('Message is too long. Please keep it under 500 characters.', 'warning');
        return;
    }
    
    // Add user message
    addMessage(message, true);
    state.lastUserMessageTimestamp = Date.now();
    
    // Clear input
    userInput.value = '';
    
    // Show typing indicator
    showTypingIndicator();
    
    // Send to API
    sendToAPI(message);
    
    // Update question count
    incrementQuestionCount();
    
    // Track analytics
    trackMessageAnalytics(message);
}

function addMessage(text, isUser = false, metadata = {}) {
    const messageDiv = document.createElement('div');
    messageDiv.className = isUser ? 'user-message' : 'bot-message';
    
    const timestamp = new Date();
    const timeString = timestamp.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    const formattedText = isUser ? escapeHTML(text) : formatBotMessage(text);
    
    if (isUser) {
        messageDiv.innerHTML = `
            <div class="message-wrapper">
                <div class="message-content">${formattedText}</div>
                <span class="timestamp">${timeString}</span>
            </div>
        `;
    } else {
        const subjectEmoji = state.emojiMap[metadata.subject] || state.emojiMap.general;
        const subjectBadge = metadata.subject && metadata.subject !== 'general' 
            ? `<span class="subject-badge ${metadata.subject}">${subjectEmoji} ${capitalize(metadata.subject)}</span>`
            : '';
        
        messageDiv.innerHTML = `
            <i class="fas fa-robot bot-avatar"></i>
            <div class="message-wrapper">
                <div class="message-content">${subjectBadge}${formattedText}</div>
                ${metadata.confidence ? `<span class="confidence">Confidence: ${metadata.confidence}%</span>` : ''}
                <span class="timestamp">${timeString}</span>
            </div>
            <div class="message-actions">
                <button class="btn-icon-only copy-btn" title="Copy message" onclick="copyMessage(this, '${escapeHTML(text)}')">
                    <i class="fas fa-copy"></i>
                </button>
                <button class="btn-icon-only speak-btn" title="Read aloud" onclick="speakMessage('${escapeHTML(text)}')">
                    <i class="fas fa-volume-up"></i>
                </button>
            </div>
        `;
    }
    
    // Add animation class
    messageDiv.style.animation = 'fadeInUp 0.3s ease forwards';
    
    chatMessages.appendChild(messageDiv);
    
    // Update state
    state.messageCount++;
    if (!isUser) {
        state.lastBotMessageTimestamp = timestamp;
    }
    
    // Add to history
    state.chatHistory.push({
        role: isUser ? 'user' : 'bot',
        text: text,
        timestamp: timestamp.toISOString(),
        subject: metadata.subject || state.currentSubject,
        confidence: metadata.confidence || null
    });
    
    // Save and update UI
    saveChatHistory();
    updateHistorySidebar();
    
    // Auto-scroll
    if (state.autoScrollEnabled) {
        scrollToBottom();
    }
    
    // Notification sound
    if (!isUser && state.soundEnabled) {
        playNotificationSound();
    }
    
    // Desktop notification (only for bot messages when tab not focused)
    if (!isUser && !document.hasFocus()) {
        showDesktopNotification(text);
    }
    
    return messageDiv;
}

function sendToAPI(message) {
    const startTime = Date.now();
    
    // Create AbortController for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), state.requestTimeout);
    
    fetch(state.apiEndpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest'
        },
        body: JSON.stringify({ 
            message: message,
            subject: state.currentSubject,
            timestamp: new Date().toISOString()
        }),
        signal: controller.signal
    })
    .then(response => {
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return response.json();
    })
    .then(data => {
        hideTypingIndicator();
        
        // Track response time
        const responseTime = Date.now() - startTime;
        state.stats.responseTimes.push(responseTime);
        state.stats.totalResponses++;
        state.stats.averageResponseTime = calculateAverageResponseTime();
        
        // Update subject stats
        updateSubjectStats(data.subject);
        
        // Add bot message
        const metadata = {
            subject: data.subject || 'general',
            confidence: data.confidence || null,
            responseTime: responseTime
        };
        
        if (data.reply) {
            addMessage(data.reply, false, metadata);
        } else if (data.suggestions) {
            const suggestionText = data.reply + '\n\n' + 
                data.suggestions.map((s, i) => `${i + 1}. ${s}`).join('\n');
            addMessage(suggestionText, false, metadata);
            updateQuickSuggestions(data.suggestions);
        } else {
            addMessage(data.reply || 'I received your message but could not generate a response.', false, metadata);
        }
        
        // Reset retry count on success
        state.retryCount = 0;
        
        // Update connection status
        state.connectionStatus = 'connected';
        updateConnectionIndicator();
    })
    .catch(error => {
        clearTimeout(timeoutId);
        hideTypingIndicator();
        
        console.error('API Error:', error);
        
        // Handle different error types
        if (error.name === 'AbortError') {
            addMessage('⏰ Request timed out. The server is taking too long to respond. Please try again.', false, { subject: 'error' });
        } else if (!navigator.onLine) {
            addMessage('📡 You appear to be offline. Please check your internet connection and try again.', false, { subject: 'error' });
            state.connectionStatus = 'offline';
        } else {
            state.retryCount++;
            if (state.retryCount <= state.maxRetries) {
                addMessage(`⚠️ Connection error. Retrying (${state.retryCount}/${state.maxRetries})...`, false, { subject: 'error' });
                setTimeout(() => sendToAPI(message), 2000 * state.retryCount);
            } else {
                addMessage('❌ Unable to connect to the server. Please try again later or check if the server is running.', false, { subject: 'error' });
                state.retryCount = 0;
            }
        }
        
        state.connectionStatus = 'error';
        updateConnectionIndicator();
    });
    
    // Update subject stats for user message
    state.stats[`${state.currentSubject}Questions`] = (state.stats[`${state.currentSubject}Questions`] || 0) + 1;
}

// ========== TYPING INDICATOR ==========
function showTypingIndicator() {
    state.isTyping = true;
    if (typingIndicator) {
        typingIndicator.style.display = 'flex';
        scrollToBottom();
    }
    // Disable input while bot is "typing"
    if (userInput) {
        userInput.disabled = true;
        userInput.placeholder = 'Bot is typing...';
    }
    if (sendBtn) sendBtn.disabled = true;
}

function hideTypingIndicator() {
    state.isTyping = false;
    if (typingIndicator) {
        typingIndicator.style.display = 'none';
    }
    if (userInput) {
        userInput.disabled = false;
        userInput.placeholder = 'Ask your NCERT question...';
        userInput.focus();
    }
    if (sendBtn) sendBtn.disabled = false;
}

// ========== HISTORY MANAGEMENT ==========
function updateHistorySidebar() {
    if (!historyList) return;
    
    historyList.innerHTML = '';
    
    const recentHistory = state.chatHistory
        .filter(entry => entry.role === 'user')
        .slice(-15)
        .reverse();
    
    if (recentHistory.length === 0) {
        historyList.innerHTML = '<li class="empty-history">No questions yet</li>';
        return;
    }
    
    recentHistory.forEach(entry => {
        const li = document.createElement('li');
        li.dataset.message = entry.text;
        li.title = entry.text;
        
        const truncatedText = entry.text.length > 40 
            ? entry.text.substring(0, 40) + '...' 
            : entry.text;
        
        const timeAgo = getTimeAgo(new Date(entry.timestamp));
        
        li.innerHTML = `
            <span class="history-text">${escapeHTML(truncatedText)}</span>
            <span class="history-time">${timeAgo}</span>
        `;
        
        historyList.appendChild(li);
    });
}

function clearChatHistory() {
    if (confirm('Are you sure you want to clear your chat history? This cannot be undone.')) {
        state.chatHistory = [];
        saveChatHistory();
        
        // Clear messages from UI
        if (chatMessages) {
            chatMessages.innerHTML = '';
            displayWelcomeMessage();
        }
        
        updateHistorySidebar();
        showToast('Chat history cleared successfully.', 'success');
    }
}

function exportChatHistory() {
    if (state.chatHistory.length === 0) {
        showToast('No chat history to export.', 'warning');
        return;
    }
    
    const exportData = {
        exportDate: new Date().toISOString(),
        totalMessages: state.chatHistory.length,
        subject: state.currentSubject,
        messages: state.chatHistory,
        stats: state.stats
    };
    
    const jsonStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `partial-dropper-chat-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Chat history exported successfully!', 'success');
    
    // Also offer text export
    setTimeout(() => {
        if (confirm('Would you also like to export as a readable text file?')) {
            const textContent = state.chatHistory
                .map(entry => `[${entry.role.toUpperCase()}] ${new Date(entry.timestamp).toLocaleString()}\n${entry.text}\n`)
                .join('\n---\n\n');
            
            const textBlob = new Blob([textContent], { type: 'text/plain' });
            const textUrl = URL.createObjectURL(textBlob);
            const a2 = document.createElement('a');
            a2.href = textUrl;
            a2.download = `partial-dropper-chat-${new Date().toISOString().split('T')[0]}.txt`;
            document.body.appendChild(a2);
            a2.click();
            document.body.removeChild(a2);
            URL.revokeObjectURL(textUrl);
        }
    }, 500);
}

// ========== SUBJECT MANAGEMENT ==========
function setActiveSubject(subject) {
    state.currentSubject = subject;
    saveUserPreferences();
    
    // Update UI
    subjectTags.forEach(tag => {
        tag.classList.toggle('active', tag.dataset.subject === subject);
    });
    
    // Update suggestions based on subject
    updateSuggestionsBySubject(subject);
    
    // Play sound
    playClickSound();
    
    // Show subject change notification
    const subjectNames = {
        'all': 'All Subjects',
        'physics': '⚛️ Physics',
        'chemistry': '🧪 Chemistry',
        'biology': '🧬 Biology'
    };
    
    showToast(`Switched to ${subjectNames[subject] || subject}`, 'info');
}

function updateSuggestionsBySubject(subject) {
    const suggestionsContainer = document.querySelector('.quick-suggestions');
    if (!suggestionsContainer) return;
    
    const subjectSuggestions = {
        'all': [
            'What is mitosis?',
            'Explain Ohm\'s law',
            'Define ionic bond',
            'Newton\'s first law',
            'What is photosynthesis?'
        ],
        'physics': [
            'State Ohm\'s law',
            'What is refraction?',
            'Define electric potential',
            'Explain Doppler effect',
            'What is gravitational force?'
        ],
        'chemistry': [
            'What is an ionic bond?',
            'Define pH scale',
            'What is a catalyst?',
            'Explain mole concept',
            'Define electronegativity'
        ],
        'biology': [
            'What is mitosis?',
            'Define meiosis',
            'What is photosynthesis?',
            'Explain DNA replication',
            'What are enzymes?'
        ]
    };
    
    const suggestions = subjectSuggestions[subject] || subjectSuggestions['all'];
    
    suggestionsContainer.innerHTML = suggestions
        .map(s => `<span class="suggestion-pill">${s}</span>`)
        .join('');
    
    // Reattach event listeners
    suggestionsContainer.querySelectorAll('.suggestion-pill').forEach(pill => {
        pill.addEventListener('click', () => {
            userInput.value = pill.textContent.trim();
            handleSendMessage();
        });
    });
}

function updateQuickSuggestions(newSuggestions) {
    const suggestionsContainer = document.querySelector('.quick-suggestions');
    if (!suggestionsContainer || !newSuggestions || newSuggestions.length === 0) return;
    
    const currentPills = suggestionsContainer.querySelectorAll('.suggestion-pill');
    const existingTexts = Array.from(currentPills).map(p => p.textContent.trim());
    
    const uniqueNew = newSuggestions.filter(s => !existingTexts.includes(s));
    
    if (uniqueNew.length > 0) {
        const pillHTML = uniqueNew
            .slice(0, 3)
            .map(s => `<span class="suggestion-pill new-suggestion">${s}</span>`)
            .join('');
        
        suggestionsContainer.insertAdjacentHTML('beforeend', pillHTML);
        
        // Attach events to new pills
        suggestionsContainer.querySelectorAll('.new-suggestion').forEach(pill => {
            pill.addEventListener('click', () => {
                userInput.value = pill.textContent.trim();
                handleSendMessage();
            });
            pill.classList.remove('new-suggestion');
        });
    }
}

// ========== UTILITY FUNCTIONS ==========
function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function formatBotMessage(text) {
    // Convert markdown-like syntax
    let formatted = text
        // Bold
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        // Italic
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        // Code
        .replace(/`(.*?)`/g, '<code>$1</code>')
        // Line breaks
        .replace(/\n/g, '<br>')
        // Links
        .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    
    return formatted;
}

function scrollToBottom() {
    if (chatMessages) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

function getTimeAgo(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);
    
    if (diffSec < 60) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString();
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function calculateAverageResponseTime() {
    if (state.stats.responseTimes.length === 0) return 0;
    const sum = state.stats.responseTimes.reduce((a, b) => a + b, 0);
    return Math.round(sum / state.stats.responseTimes.length);
}

// ========== SOUND EFFECTS ==========
function playNotificationSound() {
    if (!state.soundEnabled) return;
    if (window.partialDropper?.playSound) {
        window.partialDropper.playSound(800, 'sine', 0.1, 0.3);
    }
}

function playSendSound() {
    if (!state.soundEnabled) return;
    if (window.partialDropper?.playSound) {
        window.partialDropper.playSound(600, 'square', 0.06, 0.2);
    }
}

function playClickSound() {
    if (!state.soundEnabled) return;
    if (window.partialDropper?.playSound) {
        window.partialDropper.playSound(1000, 'sine', 0.05, 0.1);
    }
}

function playErrorSound() {
    if (!state.soundEnabled) return;
    if (window.partialDropper?.playSound) {
        window.partialDropper.playSound(200, 'sawtooth', 0.15, 0.2);
    }
}

function toggleMute() {
    state.soundEnabled = !state.soundEnabled;
    saveUserPreferences();
    
    if (muteToggleBtn) {
        const icon = muteToggleBtn.querySelector('i');
        const span = muteToggleBtn.querySelector('span');
        
        if (state.soundEnabled) {
            icon.className = 'fas fa-volume-up';
            if (span) span.textContent = 'Sound ON';
            muteToggleBtn.classList.remove('muted');
        } else {
            icon.className = 'fas fa-volume-mute';
            if (span) span.textContent = 'Sound OFF';
            muteToggleBtn.classList.add('muted');
        }
    }
    
    showToast(state.soundEnabled ? 'Sound enabled' : 'Sound muted', 'info');
}

// ========== NOTIFICATIONS ==========
function showToast(message, type = 'info') {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-icon">
            ${type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️'}
        </span>
        <span class="toast-message">${message}</span>
    `;
    
    document.body.appendChild(toast);
    
    // Animate in
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Remove after delay
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function showDesktopNotification(text) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Partial Dropper Bot', {
            body: text.substring(0, 100),
            icon: '/favicon.ico'
        });
    } else if ('Notification' in window && Notification.permission !== 'denied') {
        Notification.requestPermission();
    }
}

function showFeedbackDialog() {
    const rating = prompt('How helpful was this response? (1-5 stars) ⭐');
    if (rating && !isNaN(rating) && rating >= 1 && rating <= 5) {
        const comment = prompt('Any additional comments? (optional)') || '';
        
        fetch('/api/feedback', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                rating: parseInt(rating),
                message: comment,
                category: state.currentSubject,
                timestamp: new Date().toISOString()
            })
        })
        .then(() => showToast('Thank you for your feedback! 🌟', 'success'))
        .catch(() => showToast('Failed to submit feedback.', 'error'));
    }
}

// ========== CONNECTION STATUS ==========
function checkConnectionStatus() {
    fetch('/api/health')
        .then(response => {
            if (response.ok) {
                state.connectionStatus = 'connected';
            } else {
                state.connectionStatus = 'error';
            }
            updateConnectionIndicator();
        })
        .catch(() => {
            state.connectionStatus = 'offline';
            updateConnectionIndicator();
        });
}

function updateConnectionIndicator() {
    const statusDot = document.querySelector('.status-dot');
    const statusText = document.getElementById('connectionText');
    
    if (statusDot) {
        switch (state.connectionStatus) {
            case 'connected':
                statusDot.style.background = 'var(--accent-green)';
                statusDot.style.boxShadow = '0 0 10px var(--accent-green)';
                break;
            case 'error':
                statusDot.style.background = 'var(--accent-orange)';
                statusDot.style.boxShadow = '0 0 10px var(--accent-orange)';
                break;
            case 'offline':
                statusDot.style.background = 'var(--accent-pink)';
                statusDot.style.boxShadow = '0 0 10px var(--accent-pink)';
                break;
        }
    }
    
    if (statusText) {
        const statusMessages = {
            'connected': 'Connected to server',
            'error': 'Connection issues detected',
            'offline': 'Server unreachable'
        };
        statusText.textContent = statusMessages[state.connectionStatus] || 'Unknown status';
    }
}

// ========== DISPLAY WELCOME MESSAGE ==========
function displayWelcomeMessage() {
    if (state.chatHistory.length === 0) {
        const welcomeMessages = [
            `👋 Hello! I'm your NCERT expert. I can help you with Physics, Chemistry, and Biology questions from Class 9 to 12.`,
            `🎯 Try asking me about:\n• Newton's laws of motion\n• Chemical bonding\n• Cell division (mitosis/meiosis)\n• Ohm's law\n• Photosynthesis`,
            `💡 Tips:\n• Click the speaker icon for voice input\n• Use subject filters above\n• Press Ctrl+K to quickly focus the input`
        ];
        
        welcomeMessages.forEach((msg, index) => {
            setTimeout(() => {
                addMessage(msg, false, { subject: 'general' });
            }, index * 500);
        });
    }
}

// ========== ANALYTICS TRACKING ==========
function trackMessageAnalytics(message) {
    // Local analytics
    const analyticsData = {
        messageLength: message.length,
        subject: state.currentSubject,
        timestamp: new Date().toISOString(),
        wordCount: message.split(/\s+/).length,
        containsQuestion: message.includes('?'),
        hourOfDay: new Date().getHours()
    };
    
    // Store in localStorage for later analysis
    try {
        const stored = JSON.parse(localStorage.getItem('messageAnalytics') || '[]');
        stored.push(analyticsData);
        if (stored.length > 1000) {
            stored.splice(0, stored.length - 1000);
        }
        localStorage.setItem('messageAnalytics', JSON.stringify(stored));
    } catch (error) {
        console.error('Analytics storage error:', error);
    }
}

function updateSubjectStats(subject) {
    const key = `${subject}Questions`;
    if (state.stats[key] !== undefined) {
        state.stats[key]++;
    }
}

function incrementQuestionCount() {
    try {
        let count = parseInt(localStorage.getItem('questionsCount') || '0');
        count++;
        localStorage.setItem('questionsCount', count.toString());
        
        // Update display if on progress page
        const totalChatsEl = document.getElementById('totalChats');
        if (totalChatsEl) {
            totalChatsEl.textContent = count;
        }
    } catch (error) {
        console.error('Failed to increment question count:', error);
    }
}

// ========== MESSAGE ACTIONS ==========
window.copyMessage = function(button, text) {
    navigator.clipboard.writeText(text).then(() => {
        const icon = button.querySelector('i');
        icon.className = 'fas fa-check';
        setTimeout(() => {
            icon.className = 'fas fa-copy';
        }, 2000);
        showToast('Message copied to clipboard!', 'success');
    }).catch(() => {
        showToast('Failed to copy message.', 'error');
    });
};

window.speakMessage = function(text) {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.rate = 1;
        utterance.pitch = 1;
        speechSynthesis.speak(utterance);
    } else {
        showToast('Text-to-speech not supported in this browser.', 'warning');
    }
};

// ========== SCROLL HANDLER ==========
function handleScroll() {
    if (!chatMessages) return;
    
    const { scrollTop, scrollHeight, clientHeight } = chatMessages;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 50;
    
    state.autoScrollEnabled = isNearBottom;
}

// ========== INPUT CHANGE HANDLER ==========
let inputTimeout;
function handleInputChange() {
    clearTimeout(inputTimeout);
    
    // Show typing indicator in suggestions area
    const suggestionsContainer = document.querySelector('.quick-suggestions');
    
    inputTimeout = setTimeout(() => {
        const value = userInput.value.trim().toLowerCase();
        
        if (value.length > 2 && suggestionsContainer) {
            // Filter suggestions based on input
            const allPills = suggestionsContainer.querySelectorAll('.suggestion-pill');
            allPills.forEach(pill => {
                if (pill.textContent.toLowerCase().includes(value)) {
                    pill.style.display = '';
                } else {
                    pill.style.display = 'none';
                }
            });
        } else if (suggestionsContainer) {
            // Show all suggestions
            const allPills = suggestionsContainer.querySelectorAll('.suggestion-pill');
            allPills.forEach(pill => {
                pill.style.display = '';
            });
        }
    }, 300);
}

// ========== FULLSCREEN ==========
function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
            console.error('Fullscreen error:', err);
        });
    } else {
        document.exitFullscreen();
    }
}

// ========== FONT SIZE ==========
function applyFontSize() {
    const sizes = {
        'small': '14px',
        'medium': '16px',
        'large': '18px'
    };
    document.documentElement.style.fontSize = sizes[state.fontSize] || '16px';
}

// ========== CLEANUP ==========
function cleanOldHistory() {
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const oldCount = state.chatHistory.length;
    
    state.chatHistory = state.chatHistory.filter(entry => {
        const entryTime = new Date(entry.timestamp).getTime();
        return entryTime > oneWeekAgo;
    });
    
    if (state.chatHistory.length < oldCount) {
        saveChatHistory();
        updateHistorySidebar();
        console.log(`Cleaned ${oldCount - state.chatHistory.length} old messages`);
    }
}

// ========== INITIALIZE ON DOM LOAD ==========
document.addEventListener('DOMContentLoaded', initChatbot);

// ========== EXPORT FOR EXTERNAL USE ==========
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        state,
        addMessage,
        sendToAPI,
        clearChatHistory,
        exportChatHistory,
        setActiveSubject,
        toggleMute,
        toggleVoiceRecognition
    };
}

console.log('✅ chatbot.js loaded successfully |', new Date().toLocaleTimeString());
