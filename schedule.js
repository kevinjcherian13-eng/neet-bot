// ============================================
// PARTIAL DROPPER – ADVANCED SCHEDULE MANAGER
// Version 3.0 – 500+ lines of planning power
// ============================================

// ========== GLOBAL STATE ==========
const ScheduleState = {
    slots: [],
    currentDay: 'monday',
    currentView: 'blocks',
    currentWeekStart: null,
    daysOfWeek: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
    dayNames: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    dayShorts: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    colors: {
        physics: { bg: 'rgba(0, 229, 255, 0.2)', border: '#00e5ff', text: '#00e5ff' },
        chemistry: { bg: 'rgba(180, 77, 255, 0.2)', border: '#b44dff', text: '#b44dff' },
        biology: { bg: 'rgba(255, 61, 127, 0.2)', border: '#ff3d7f', text: '#ff3d7f' },
        mathematics: { bg: 'rgba(255, 145, 0, 0.2)', border: '#ff9100', text: '#ff9100' },
        revision: { bg: 'rgba(0, 230, 118, 0.2)', border: '#00e676', text: '#00e676' },
        default: { bg: 'rgba(255, 255, 255, 0.08)', border: 'rgba(255,255,255,0.2)', text: '#a0a0b8' }
    },
    priorities: {
        high: { color: '#ff3d7f', label: 'High', weight: 3 },
        medium: { color: '#ff9100', label: 'Medium', weight: 2 },
        low: { color: '#00e676', label: 'Low', weight: 1 }
    },
    templates: [
        { subject: 'Physics', startTime: '09:00', endTime: '10:30', priority: 'high', task: 'NCERT Chapter Revision' },
        { subject: 'Chemistry', startTime: '11:00', endTime: '12:30', priority: 'medium', task: 'Chemical Equations Practice' },
        { subject: 'Biology', startTime: '14:00', endTime: '15:30', priority: 'low', task: 'Diagrams & Labeling' },
        { subject: 'Mathematics', startTime: '16:00', endTime: '17:30', priority: 'high', task: 'Problem Solving' },
        { subject: 'Revision', startTime: '19:00', endTime: '20:30', priority: 'medium', task: 'Flashcard Review' },
        { subject: 'Self-Test', startTime: '21:00', endTime: '22:00', priority: 'high', task: 'MCQ Practice' }
    ],
    stats: {
        totalPlanned: 0,
        totalCompleted: 0,
        totalHours: 0,
        subjectCount: {},
        priorityCount: { high: 0, medium: 0, low: 0 }
    },
    sortableInstance: null,
    isDragging: false,
    editingSlotId: null,
    undoStack: [],
    redoStack: [],
    maxUndoStack: 30,
    autoSaveTimeout: null
};

// ========== INITIALIZATION ==========
function initScheduleManager() {
    console.log('📅 Initializing Schedule Manager...');
    
    loadScheduleData();
    setCurrentWeekStart();
    renderDayTabs();
    renderAllViews();
    updateStats();
    initEventListeners();
    setupDragAndDrop();
    setupAutoSave();
    updateEmptyState();
    
    console.log('✅ Schedule Manager initialized');
    console.log('   Slots:', ScheduleState.slots.length);
    console.log('   Day:', ScheduleState.currentDay);
    console.log('   View:', ScheduleState.currentView);
}

// ========== DATA PERSISTENCE ==========
function loadScheduleData() {
    try {
        const saved = localStorage.getItem('studySlots');
        if (saved) {
            ScheduleState.slots = JSON.parse(saved);
            // Ensure all slots have required properties
            ScheduleState.slots = ScheduleState.slots.map(slot => ({
                id: slot.id || Date.now() + Math.random(),
                subject: slot.subject || '',
                startTime: slot.startTime || '09:00',
                endTime: slot.endTime || '10:00',
                task: slot.task || '',
                priority: slot.priority || 'medium',
                completed: slot.completed || false,
                day: slot.day || 'monday',
                notes: slot.notes || '',
                color: slot.color || null,
                createdAt: slot.createdAt || new Date().toISOString(),
                updatedAt: slot.updatedAt || new Date().toISOString()
            }));
        }
    } catch (error) {
        console.error('Failed to load schedule:', error);
        ScheduleState.slots = [];
    }
}

function saveScheduleData() {
    try {
        localStorage.setItem('studySlots', JSON.stringify(ScheduleState.slots));
    } catch (error) {
        if (error.name === 'QuotaExceededError') {
            showScheduleToast('Storage full! Please clear some old data.', 'error');
        }
    }
}

function setupAutoSave() {
    // Auto-save on changes with debounce
    const originalPush = ScheduleState.slots.push;
    ScheduleState.slots.push = function(...args) {
        const result = originalPush.apply(this, args);
        debounceSave();
        return result;
    };
}

function debounceSave() {
    clearTimeout(ScheduleState.autoSaveTimeout);
    ScheduleState.autoSaveTimeout = setTimeout(saveScheduleData, 500);
}

// ========== WEEK MANAGEMENT ==========
function setCurrentWeekStart() {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const mondayOffset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    ScheduleState.currentWeekStart = new Date(today);
    ScheduleState.currentWeekStart.setDate(today.getDate() - mondayOffset);
    ScheduleState.currentWeekStart.setHours(0, 0, 0, 0);
    
    const todayIndex = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    ScheduleState.currentDay = ScheduleState.daysOfWeek[todayIndex];
}

function getWeekDates() {
    const dates = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date(ScheduleState.currentWeekStart);
        date.setDate(date.getDate() + i);
        dates.push(date);
    }
    return dates;
}

// ========== SLOT MANAGEMENT ==========
function getSlotsForDay(day) {
    return ScheduleState.slots.filter(s => (s.day || 'monday') === day);
}

function addSlot(slotData = {}) {
    const newSlot = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        subject: slotData.subject || '',
        startTime: slotData.startTime || '09:00',
        endTime: slotData.endTime || '10:00',
        task: slotData.task || '',
        priority: slotData.priority || 'medium',
        completed: false,
        day: slotData.day || ScheduleState.currentDay,
        notes: slotData.notes || '',
        color: slotData.color || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    // Save for undo
    pushToUndo('add', newSlot);
    
    ScheduleState.slots.push(newSlot);
    saveScheduleData();
    renderAllViews();
    updateStats();
    updateEmptyState();
    
    playScheduleSound(1200, 'sine', 0.1);
    showScheduleToast('Slot added successfully! ✅', 'success');
    
    return newSlot;
}

function updateSlot(slotId, updates) {
    const index = ScheduleState.slots.findIndex(s => s.id === slotId);
    if (index === -1) return null;
    
    // Save original for undo
    pushToUndo('update', { ...ScheduleState.slots[index] });
    
    ScheduleState.slots[index] = {
        ...ScheduleState.slots[index],
        ...updates,
        updatedAt: new Date().toISOString()
    };
    
    saveScheduleData();
    renderAllViews();
    updateStats();
    
    return ScheduleState.slots[index];
}

function deleteSlot(slotId) {
    const index = ScheduleState.slots.findIndex(s => s.id === slotId);
    if (index === -1) return;
    
    // Save for undo
    pushToUndo('delete', { ...ScheduleState.slots[index] });
    
    ScheduleState.slots.splice(index, 1);
    saveScheduleData();
    renderAllViews();
    updateStats();
    updateEmptyState();
    
    playScheduleSound(300, 'triangle', 0.1);
    showScheduleToast('Slot deleted', 'info');
}

function toggleSlotComplete(slotId) {
    const slot = ScheduleState.slots.find(s => s.id === slotId);
    if (!slot) return;
    
    slot.completed = !slot.completed;
    slot.updatedAt = new Date().toISOString();
    
    saveScheduleData();
    renderAllViews();
    updateStats();
    
    if (slot.completed) {
        playScheduleSound(1000, 'sine', 0.08);
        if (window.partialDropper?.state) {
            // Award XP for completing a slot
            const progressState = window.partialDropper.state;
        }
    }
}

function moveSlotToDay(slotId, newDay) {
    const slot = ScheduleState.slots.find(s => s.id === slotId);
    if (!slot) return;
    
    pushToUndo('update', { ...slot });
    
    slot.day = newDay;
    slot.updatedAt = new Date().toISOString();
    
    saveScheduleData();
    renderAllViews();
    updateStats();
    
    showScheduleToast(`Moved to ${capitalizeDay(newDay)}`, 'info');
}

// ========== UNDO/REDO ==========
function pushToUndo(action, slot) {
    ScheduleState.undoStack.push({ action, slot, timestamp: Date.now() });
    if (ScheduleState.undoStack.length > ScheduleState.maxUndoStack) {
        ScheduleState.undoStack.shift();
    }
    ScheduleState.redoStack = [];
}

function undo() {
    if (ScheduleState.undoStack.length === 0) {
        showScheduleToast('Nothing to undo', 'info');
        return;
    }
    
    const lastAction = ScheduleState.undoStack.pop();
    ScheduleState.redoStack.push(lastAction);
    
    switch (lastAction.action) {
        case 'add':
            ScheduleState.slots = ScheduleState.slots.filter(s => s.id !== lastAction.slot.id);
            break;
        case 'delete':
            ScheduleState.slots.push(lastAction.slot);
            break;
        case 'update':
            const index = ScheduleState.slots.findIndex(s => s.id === lastAction.slot.id);
            if (index !== -1) {
                ScheduleState.slots[index] = lastAction.slot;
            }
            break;
    }
    
    saveScheduleData();
    renderAllViews();
    updateStats();
    updateEmptyState();
    showScheduleToast('Undo successful ↩️', 'info');
    playScheduleSound(600, 'sine', 0.05);
}

function redo() {
    if (ScheduleState.redoStack.length === 0) {
        showScheduleToast('Nothing to redo', 'info');
        return;
    }
    
    const lastUndo = ScheduleState.redoStack.pop();
    ScheduleState.undoStack.push(lastUndo);
    
    switch (lastUndo.action) {
        case 'add':
            ScheduleState.slots.push(lastUndo.slot);
            break;
        case 'delete':
            ScheduleState.slots = ScheduleState.slots.filter(s => s.id !== lastUndo.slot.id);
            break;
        case 'update':
            const index = ScheduleState.slots.findIndex(s => s.id === lastUndo.slot.id);
            if (index !== -1) {
                // Apply the update that was undone
            }
            break;
    }
    
    saveScheduleData();
    renderAllViews();
    updateStats();
    showScheduleToast('Redo successful ↪️', 'info');
    playScheduleSound(700, 'sine', 0.05);
}

// ========== RENDER VIEWS ==========
function renderAllViews() {
    renderDayTabs();
    renderTimeBlocks();
    renderCardView();
    updateEmptyState();
}

function renderDayTabs() {
    const dayTabsEl = document.getElementById('dayTabs');
    if (!dayTabsEl) return;
    
    const weekDates = getWeekDates();
    const today = new Date();
    
    dayTabsEl.innerHTML = '';
    
    ScheduleState.daysOfWeek.forEach((day, i) => {
        const tab = document.createElement('span');
        tab.className = 'day-tab';
        if (day === ScheduleState.currentDay) tab.classList.add('active');
        
        const daySlots = getSlotsForDay(day);
        if (daySlots.length > 0) tab.classList.add('has-slots');
        
        // Check if this day is today
        const date = weekDates[i];
        const isToday = date.toDateString() === today.toDateString();
        if (isToday) tab.classList.add('today');
        
        tab.innerHTML = `
            <span class="day-name">${ScheduleState.dayShorts[i]}</span>
            <span class="day-date">${date.getDate()}</span>
            ${daySlots.length > 0 ? `<span class="slot-count">${daySlots.length}</span>` : ''}
        `;
        
        tab.addEventListener('click', () => {
            ScheduleState.currentDay = day;
            renderAllViews();
            updateStats();
        });
        
        dayTabsEl.appendChild(tab);
    });
}

function renderTimeBlocks() {
    const timeBlocksEl = document.getElementById('timeBlocks');
    const dayLabelEl = document.getElementById('currentDayLabel');
    if (!timeBlocksEl) return;
    
    const daySlots = getSlotsForDay(ScheduleState.currentDay);
    
    if (dayLabelEl) {
        const dayIndex = ScheduleState.daysOfWeek.indexOf(ScheduleState.currentDay);
        dayLabelEl.textContent = ScheduleState.dayNames[dayIndex] + '\'s Schedule';
    }
    
    timeBlocksEl.innerHTML = '';
    
    const startHour = 6;
    const endHour = 24;
    const totalMinutes = (endHour - startHour) * 60;
    const containerHeight = Math.max(600, daySlots.length * 120 + 100);
    timeBlocksEl.style.height = containerHeight + 'px';
    
    // Hour markers
    for (let h = startHour; h <= endHour; h++) {
        const topPercent = ((h - startHour) / (endHour - startHour)) * 100;
        
        const marker = document.createElement('div');
        marker.className = 'time-marker';
        marker.style.top = topPercent + '%';
        timeBlocksEl.appendChild(marker);
        
        const label = document.createElement('span');
        label.className = 'time-label';
        label.style.top = topPercent + '%';
        label.textContent = h + ':00';
        timeBlocksEl.appendChild(label);
    }
    
    // Slot blocks
    daySlots.forEach(slot => {
        const block = createTimeBlock(slot, startHour, endHour, totalMinutes);
        timeBlocksEl.appendChild(block);
    });
    
    // Current time indicator
    const now = new Date();
    const todayIndex = now.getDay() === 0 ? 6 : now.getDay() - 1;
    if (ScheduleState.currentDay === ScheduleState.daysOfWeek[todayIndex]) {
        const currentMins = now.getHours() * 60 + now.getMinutes();
        if (currentMins >= startHour * 60 && currentMins <= endHour * 60) {
            const nowTop = ((currentMins - startHour * 60) / totalMinutes) * 100;
            const nowLine = document.createElement('div');
            nowLine.style.cssText = `
                position: absolute;
                left: 0;
                width: 100%;
                height: 2px;
                background: var(--accent-pink);
                top: ${nowTop}%;
                z-index: 10;
                box-shadow: 0 0 10px var(--accent-pink);
            `;
            const nowDot = document.createElement('div');
            nowDot.style.cssText = `
                position: absolute;
                left: -5px;
                top: ${nowTop}%;
                width: 12px;
                height: 12px;
                background: var(--accent-pink);
                border-radius: 50%;
                transform: translate(-50%, -50%);
                z-index: 11;
                box-shadow: 0 0 15px var(--accent-pink);
            `;
            timeBlocksEl.appendChild(nowLine);
            timeBlocksEl.appendChild(nowDot);
        }
    }
}

function createTimeBlock(slot, startHour, endHour, totalMinutes) {
    const block = document.createElement('div');
    block.className = 'schedule-block';
    
    const colorSet = ScheduleState.colors[slot.subject?.toLowerCase()] || ScheduleState.colors.default;
    block.style.background = colorSet.bg;
    block.style.borderColor = colorSet.border;
    
    const [sh, sm] = (slot.startTime || '09:00').split(':').map(Number);
    const [eh, em] = (slot.endTime || '10:00').split(':').map(Number);
    const startMins = sh * 60 + sm;
    const endMins = eh * 60 + em;
    const topPercent = ((startMins - startHour * 60) / totalMinutes) * 100;
    const heightPercent = Math.max(((endMins - startMins) / totalMinutes) * 100, 3);
    
    block.style.top = Math.max(0, topPercent) + '%';
    block.style.height = Math.max(3, heightPercent) + '%';
    
    if (slot.completed) {
        block.style.opacity = '0.5';
        block.style.textDecoration = 'line-through';
    }
    
    if (slot.priority === 'high') {
        block.classList.add('priority-high');
        block.style.borderLeft = '3px solid var(--priority-high)';
    } else if (slot.priority === 'medium') {
        block.classList.add('priority-medium');
        block.style.borderLeft = '3px solid var(--priority-medium)';
    } else {
        block.classList.add('priority-low');
        block.style.borderLeft = '3px solid var(--priority-low)';
    }
    
    block.innerHTML = `
        <div class="block-subject">${slot.subject || 'Untitled'}</div>
        <div class="block-task">${slot.task || ''}</div>
        <div class="block-time">${slot.startTime || '--'} → ${slot.endTime || '--'}</div>
        ${slot.completed ? '<div class="block-check">✓</div>' : ''}
    `;
    
    block.addEventListener('click', () => {
        toggleSlotComplete(slot.id);
    });
    
    block.addEventListener('dblclick', () => {
        openSlotEditor(slot);
    });
    
    return block;
}

function renderCardView() {
    const cardsView = document.getElementById('slotCardsView');
    if (!cardsView) return;
    
    const daySlots = getSlotsForDay(ScheduleState.currentDay);
    cardsView.innerHTML = '';
    
    if (daySlots.length === 0) {
        cardsView.innerHTML = `
            <div style="text-align:center; padding:40px; color:var(--text-secondary); grid-column:1/-1;">
                <i class="fas fa-calendar-plus" style="font-size:3rem; margin-bottom:12px; display:block;"></i>
                No slots for this day. Click "Add Slot" to create one!
            </div>
        `;
        return;
    }
    
    // Sort by start time
    daySlots.sort((a, b) => {
        const [ah, am] = (a.startTime || '00:00').split(':').map(Number);
        const [bh, bm] = (b.startTime || '00:00').split(':').map(Number);
        return (ah * 60 + am) - (bh * 60 + bm);
    });
    
    daySlots.forEach(slot => {
        const card = createSlotCard(slot);
        cardsView.appendChild(card);
    });
}

function createSlotCard(slot) {
    const card = document.createElement('div');
    card.className = 'schedule-card';
    if (slot.completed) card.classList.add('completed');
    card.dataset.slotId = slot.id;
    
    const priorityInfo = ScheduleState.priorities[slot.priority] || ScheduleState.priorities.medium;
    
    card.innerHTML = `
        <div class="card-header">
            <span class="priority-badge ${slot.priority}" style="background:${priorityInfo.color}20; color:${priorityInfo.color}; border:1px solid ${priorityInfo.color}40;">
                ${priorityInfo.label}
            </span>
            <span class="card-time">${slot.startTime || '--'} - ${slot.endTime || '--'}</span>
        </div>
        <h4 style="margin:8px 0;">
            <input type="text" value="${slot.subject || ''}" placeholder="Subject" 
                   class="card-input slot-subject" data-id="${slot.id}" data-field="subject">
        </h4>
        <div class="card-input-row">
            <input type="time" value="${slot.startTime || '09:00'}" 
                   class="card-input slot-time" data-id="${slot.id}" data-field="startTime">
            <span>→</span>
            <input type="time" value="${slot.endTime || '10:00'}" 
                   class="card-input slot-time" data-id="${slot.id}" data-field="endTime">
        </div>
        <div class="card-input-row" style="margin-top:6px;">
            <input type="text" value="${slot.task || ''}" placeholder="Task description" 
                   class="card-input slot-task" data-id="${slot.id}" data-field="task">
            <select class="card-input slot-priority" data-id="${slot.id}" data-field="priority">
                <option value="high" ${slot.priority === 'high' ? 'selected' : ''}>🔴 High</option>
                <option value="medium" ${slot.priority === 'medium' ? 'selected' : ''}>🟡 Medium</option>
                <option value="low" ${slot.priority === 'low' ? 'selected' : ''}>🟢 Low</option>
            </select>
        </div>
        <div class="card-actions-row">
            <button class="btn-tiny btn-complete" data-action="toggle" data-id="${slot.id}">
                <i class="fas fa-${slot.completed ? 'undo' : 'check'}"></i> ${slot.completed ? 'Undo' : 'Done'}
            </button>
            <button class="btn-tiny btn-move" data-action="move" data-id="${slot.id}">
                <i class="fas fa-arrow-right"></i> Move
            </button>
            <button class="btn-tiny btn-duplicate" data-action="duplicate" data-id="${slot.id}">
                <i class="fas fa-copy"></i>
            </button>
            <button class="btn-tiny btn-delete" data-action="delete" data-id="${slot.id}">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    // Attach event listeners after DOM insertion
    setTimeout(() => attachCardEvents(card, slot), 0);
    
    return card;
}

function attachCardEvents(card, slot) {
    // Input change events
    card.querySelectorAll('.card-input').forEach(input => {
        input.addEventListener('change', function() {
            const field = this.dataset.field;
            const id = parseInt(this.dataset.id);
            updateSlot(id, { [field]: this.value });
        });
    });
    
    // Action buttons
    card.querySelector('[data-action="toggle"]')?.addEventListener('click', () => {
        toggleSlotComplete(slot.id);
    });
    
    card.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
        if (confirm('Delete this study slot?')) {
            deleteSlot(slot.id);
        }
    });
    
    card.querySelector('[data-action="move"]')?.addEventListener('click', () => {
        showMoveDialog(slot);
    });
    
    card.querySelector('[data-action="duplicate"]')?.addEventListener('click', () => {
        duplicateSlot(slot);
    });
    
    // Drag handle
    card.addEventListener('dragstart', (e) => {
        ScheduleState.isDragging = true;
        e.dataTransfer.setData('text/plain', slot.id.toString());
        card.classList.add('dragging');
    });
    
    card.addEventListener('dragend', () => {
        ScheduleState.isDragging = false;
        card.classList.remove('dragging');
    });
}

function duplicateSlot(slot) {
    const newSlot = {
        ...slot,
        id: Date.now() + Math.floor(Math.random() * 1000),
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    ScheduleState.slots.push(newSlot);
    saveScheduleData();
    renderAllViews();
    updateStats();
    showScheduleToast('Slot duplicated! 📋', 'success');
}

function showMoveDialog(slot) {
    const dayNames = ScheduleState.dayNames;
    const currentDayIndex = ScheduleState.daysOfWeek.indexOf(slot.day);
    
    const options = dayNames
        .map((name, i) => `${i + 1}. ${name}${i === currentDayIndex ? ' (current)' : ''}`)
        .join('\n');
    
    const choice = prompt(`Move "${slot.subject || 'Untitled'}" to which day?\n\n${options}\n\nEnter day number (1-7):`);
    
    if (choice) {
        const index = parseInt(choice) - 1;
        if (index >= 0 && index < 7) {
            moveSlotToDay(slot.id, ScheduleState.daysOfWeek[index]);
        }
    }
}

function openSlotEditor(slot) {
    ScheduleState.editingSlotId = slot.id;
    // Could open a modal for detailed editing
    showScheduleToast('Editing: ' + (slot.subject || 'Untitled'), 'info');
}

// ========== DRAG AND DROP ==========
function setupDragAndDrop() {
    const scheduleGrid = document.getElementById('slotCardsView');
    if (!scheduleGrid || !window.Sortable) return;
    
    if (ScheduleState.sortableInstance) {
        ScheduleState.sortableInstance.destroy();
    }
    
    ScheduleState.sortableInstance = new Sortable(scheduleGrid, {
        animation: 200,
        handle: '.schedule-card',
        ghostClass: 'sortable-ghost',
        chosenClass: 'sortable-chosen',
        dragClass: 'sortable-drag',
        onEnd: function(evt) {
            const slotId = parseInt(evt.item.dataset.slotId);
            const fromIndex = evt.oldIndex;
            const toIndex = evt.newIndex;
            
            if (fromIndex !== toIndex) {
                const daySlots = getSlotsForDay(ScheduleState.currentDay);
                const movedSlot = daySlots.splice(fromIndex, 1)[0];
                daySlots.splice(toIndex, 0, movedSlot);
                
                // Reorder in main array
                const allSlots = [...ScheduleState.slots.filter(s => s.day !== ScheduleState.currentDay), ...daySlots];
                ScheduleState.slots = allSlots;
                saveScheduleData();
            }
        }
    });
}

// ========== STATS CALCULATION ==========
function updateStats() {
    const daySlots = getSlotsForDay(ScheduleState.currentDay);
    
    let totalMins = 0;
    let completed = 0;
    const subjects = new Set();
    const priorities = { high: 0, medium: 0, low: 0 };
    
    daySlots.forEach(slot => {
        const [sh, sm] = (slot.startTime || '00:00').split(':').map(Number);
        const [eh, em] = (slot.endTime || '00:00').split(':').map(Number);
        totalMins += Math.max(0, (eh * 60 + em) - (sh * 60 + sm));
        if (slot.completed) completed++;
        if (slot.subject) subjects.add(slot.subject.toLowerCase());
        if (slot.priority) priorities[slot.priority] = (priorities[slot.priority] || 0) + 1;
    });
    
    ScheduleState.stats.totalPlanned = daySlots.length;
    ScheduleState.stats.totalCompleted = completed;
    ScheduleState.stats.totalHours = totalMins;
    ScheduleState.stats.subjectCount = subjects.size;
    ScheduleState.stats.priorityCount = priorities;
    
    updateStatsDisplay();
}

function updateStatsDisplay() {
    const hoursEl = document.getElementById('totalHoursStat');
    const completedEl = document.getElementById('completedStat');
    const remainingEl = document.getElementById('remainingStat');
    const subjectsEl = document.getElementById('subjectsStat');
    const priorityEl = document.getElementById('priorityStat');
    
    if (hoursEl) hoursEl.textContent = Math.floor(ScheduleState.stats.totalHours / 60) + 'h ' + (ScheduleState.stats.totalHours % 60) + 'm';
    if (completedEl) completedEl.textContent = ScheduleState.stats.totalCompleted;
    if (remainingEl) remainingEl.textContent = ScheduleState.stats.totalPlanned - ScheduleState.stats.totalCompleted;
    if (subjectsEl) subjectsEl.textContent = ScheduleState.stats.subjectCount;
    if (priorityEl) {
        const highest = Object.entries(ScheduleState.stats.priorityCount)
            .filter(([_, count]) => count > 0)
            .sort(([_, a], [__, b]) => b - a)[0];
        priorityEl.textContent = highest ? ScheduleState.priorities[highest[0]]?.label || '--' : '--';
    }
}

// ========== EMPTY STATE ==========
function updateEmptyState() {
    const daySlots = getSlotsForDay(ScheduleState.currentDay);
    const emptyState = document.getElementById('emptyState');
    const timeBlocksView = document.getElementById('timeBlocksView');
    const slotCardsView = document.getElementById('slotCardsView');
    
    if (daySlots.length === 0) {
        if (emptyState) emptyState.style.display = 'block';
        if (timeBlocksView) timeBlocksView.style.display = ScheduleState.currentView === 'blocks' ? 'none' : 'block';
        if (slotCardsView) slotCardsView.style.display = ScheduleState.currentView === 'cards' ? 'none' : 'grid';
    } else {
        if (emptyState) emptyState.style.display = 'none';
        if (timeBlocksView) timeBlocksView.style.display = 'block';
        if (slotCardsView) slotCardsView.style.display = 'grid';
    }
}

// ========== EVENT LISTENERS ==========
function initEventListeners() {
    // Add slot button
    document.getElementById('addSlotBtn')?.addEventListener('click', () => addSlot());
    
    // Empty state add button
    document.getElementById('emptyAddBtn')?.addEventListener('click', () => addSlot());
    
    // Quick add template button
    document.getElementById('quickAddTemplateBtn')?.addEventListener('click', toggleTemplatePanel);
    
    // Template chips
    document.querySelectorAll('.template-chip').forEach(chip => {
        chip.addEventListener('click', function() {
            addSlot({
                subject: this.dataset.subject,
                startTime: this.dataset.start,
                endTime: this.dataset.end,
                priority: this.dataset.priority,
                day: ScheduleState.currentDay
            });
            // Hide panel after quick add
            document.getElementById('templatePanel').style.display = 'none';
        });
    });
    
    // View toggle
    document.getElementById('viewToggle')?.addEventListener('click', function(e) {
        if (e.target.tagName === 'BUTTON') {
            document.querySelectorAll('#viewToggle button').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            ScheduleState.currentView = e.target.dataset.view;
            
            const timeBlocksView = document.getElementById('timeBlocksView');
            const slotCardsView = document.getElementById('slotCardsView');
            
            if (ScheduleState.currentView === 'blocks') {
                if (timeBlocksView) timeBlocksView.style.display = 'block';
                if (slotCardsView) slotCardsView.classList.remove('visible');
                renderTimeBlocks();
            } else {
                if (timeBlocksView) timeBlocksView.style.display = 'none';
                if (slotCardsView) slotCardsView.classList.add('visible');
                renderCardView();
            }
            updateEmptyState();
        }
    });
    
    // Week navigation
    document.getElementById('prevWeekBtn')?.addEventListener('click', () => {
        ScheduleState.currentWeekStart.setDate(ScheduleState.currentWeekStart.getDate() - 7);
        const dayIndex = Math.max(0, ScheduleState.daysOfWeek.indexOf(ScheduleState.currentDay));
        ScheduleState.currentDay = ScheduleState.daysOfWeek[dayIndex];
        renderAllViews();
        updateStats();
    });
    
    document.getElementById('nextWeekBtn')?.addEventListener('click', () => {
        ScheduleState.currentWeekStart.setDate(ScheduleState.currentWeekStart.getDate() + 7);
        const dayIndex = Math.min(6, ScheduleState.daysOfWeek.indexOf(ScheduleState.currentDay));
        ScheduleState.currentDay = ScheduleState.daysOfWeek[dayIndex];
        renderAllViews();
        updateStats();
    });
    
    document.getElementById('todayBtn')?.addEventListener('click', () => {
        setCurrentWeekStart();
        renderAllViews();
        updateStats();
    });
    
    // Export
    document.getElementById('exportSlotsBtn')?.addEventListener('click', exportSchedule);
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

function toggleTemplatePanel() {
    const panel = document.getElementById('templatePanel');
    if (panel) {
        const isVisible = panel.style.display === 'block';
        panel.style.display = isVisible ? 'none' : 'block';
        if (!isVisible) {
            panel.scrollIntoView({ behavior: 'smooth' });
        }
    }
}

function handleKeyboardShortcuts(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        undo();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        redo();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        addSlot();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveScheduleData();
        showScheduleToast('Schedule saved! 💾', 'success');
    }
}

// ========== EXPORT ==========
function exportSchedule() {
    const allSlots = ScheduleState.slots;
    let content = 'PARTIAL DROPPER - STUDY SCHEDULE\n';
    content += '='.repeat(50) + '\n';
    content += `Exported: ${new Date().toLocaleString()}\n\n`;
    
    ScheduleState.daysOfWeek.forEach(day => {
        const daySlots = allSlots.filter(s => s.day === day);
        if (daySlots.length > 0) {
            content += `\n${capitalizeDay(day).toUpperCase()}\n`;
            content += '-'.repeat(30) + '\n';
            daySlots.forEach(slot => {
                content += `  ${slot.startTime}-${slot.endTime} | ${slot.subject} | ${slot.task} | [${slot.priority}] ${slot.completed ? '✓' : '○'}\n`;
            });
        }
    });
    
    content += '\n' + '='.repeat(50) + '\n';
    content += `Total Slots: ${allSlots.length}\n`;
    content += `Completed: ${allSlots.filter(s => s.completed).length}\n`;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `schedule-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    
    showScheduleToast('Schedule exported! 📥', 'success');
}

// ========== UTILITY FUNCTIONS ==========
function capitalizeDay(day) {
    return day.charAt(0).toUpperCase() + day.slice(1);
}

function showScheduleToast(message, type = 'info') {
    if (window.partialDropper?.showToast) {
        window.partialDropper.showToast(message, type);
    }
}

function playScheduleSound(freq, type, duration) {
    if (window.partialDropper?.playSound) {
        window.partialDropper.playSound(freq, type, duration);
    }
}

// ========== INITIALIZE ==========
document.addEventListener('DOMContentLoaded', initScheduleManager);

// Handle window resize for time blocks
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        if (ScheduleState.currentView === 'blocks') {
            renderTimeBlocks();
        }
    }, 250);
});

console.log('✅ schedule.js loaded successfully |', new Date().toLocaleTimeString());
