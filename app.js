/**
 * GlassNotes - Application Logic
 * Modern, responsive note-taking application using Local Storage
 */

// ==========================================================================
// Application State
// ==========================================================================
const state = {
  notes: [],
  activeCategory: 'All',
  searchQuery: '',
  currentTheme: 'dark',
  selectedColor: 'theme-default',
  editingNoteId: null
};

// Predefined Category Icons for Dynamic Mapping
const categoryIcons = {
  All: 'fa-border-all',
  Personal: 'fa-user',
  Work: 'fa-briefcase',
  Ideas: 'fa-lightbulb',
  Todo: 'fa-list-check',
  Study: 'fa-graduation-cap'
};

// ==========================================================================
// DOM Element Selectors
// ==========================================================================
const DOM = {
  // Navigation
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  themeIconDark: document.querySelector('.theme-icon-dark'),
  themeIconLight: document.querySelector('.theme-icon-light'),
  searchInput: document.getElementById('search-input'),
  searchClearBtn: document.getElementById('search-clear-btn'),
  globalNoteCount: document.getElementById('global-note-count').querySelector('.count-num'),

  // Filters & Content
  categoryFilterList: document.getElementById('category-filter-list'),
  pinnedSection: document.getElementById('pinned-section'),
  pinnedNotesGrid: document.getElementById('pinned-notes-grid'),
  allNotesGrid: document.getElementById('all-notes-grid'),
  notesGridTitle: document.getElementById('notes-grid-title'),
  emptyState: document.getElementById('empty-state'),
  emptyAddBtn: document.getElementById('empty-add-btn'),
  fabAddBtn: document.getElementById('fab-add-btn'),

  // Modal
  noteModal: document.getElementById('note-modal'),
  modalCard: document.querySelector('.modal-card'),
  modalHeadingTitle: document.getElementById('modal-heading-title'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  modalCancelBtn: document.getElementById('modal-cancel-btn'),
  noteForm: document.getElementById('note-form'),
  noteTitleInput: document.getElementById('note-title-input'),
  noteContentInput: document.getElementById('note-content-input'),
  charCounterText: document.getElementById('char-counter-text'),
  noteCategorySelect: document.getElementById('note-category-select'),
  notePinInput: document.getElementById('note-pin-input'),
  colorPickerList: document.getElementById('color-picker-list'),

  // Toast Container
  toastContainer: document.getElementById('toast-container')
};

// ==========================================================================
// Initialization & Startup
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  loadNotes();
  setupEventListeners();
  renderNotes();
});

// ==========================================================================
// Event Listeners Configuration
// ==========================================================================
function setupEventListeners() {
  // Theme Toggle
  DOM.themeToggleBtn.addEventListener('click', toggleTheme);

  // Search Inputs
  DOM.searchInput.addEventListener('input', handleSearch);
  DOM.searchClearBtn.addEventListener('click', clearSearch);

  // Category Filters
  DOM.categoryFilterList.addEventListener('click', handleCategoryFilter);

  // Floating Action Button
  DOM.fabAddBtn.addEventListener('click', () => openModal('create'));
  DOM.emptyAddBtn.addEventListener('click', () => {
    // If the empty state shows "no notes", open creation. If it shows "no matches", clear search and open creation.
    if (state.notes.length > 0) {
      clearSearch();
      state.activeCategory = 'All';
      updateActiveCategoryChip();
    }
    openModal('create');
  });

  // Modal Control Buttons
  DOM.modalCloseBtn.addEventListener('click', closeModal);
  DOM.modalCancelBtn.addEventListener('click', closeModal);
  DOM.noteModal.addEventListener('click', (e) => {
    // Close modal if user clicks on the overlay background
    if (e.target === DOM.noteModal) closeModal();
  });

  // Modal Form Submission
  DOM.noteForm.addEventListener('submit', handleFormSubmit);

  // Character Counter for textarea
  DOM.noteContentInput.addEventListener('input', updateCharCounter);

  // Color Picker dot selections
  DOM.colorPickerList.addEventListener('click', handleColorSelection);

  // Grid Action Buttons (Edit, Delete, Pin toggling via Event Delegation)
  DOM.allNotesGrid.addEventListener('click', handleCardActions);
  DOM.pinnedNotesGrid.addEventListener('click', handleCardActions);
}

// ==========================================================================
// Theme Management (Dark / Light Mode)
// ==========================================================================
function loadTheme() {
  const savedTheme = localStorage.getItem('__glass_notes_theme__');
  
  if (savedTheme) {
    state.currentTheme = savedTheme;
  } else {
    // Fallback to system preference
    const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    state.currentTheme = prefersLight ? 'light' : 'dark';
  }
  
  applyTheme(state.currentTheme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (theme === 'light') {
    DOM.themeIconDark.style.display = 'none';
    DOM.themeIconLight.style.display = 'block';
  } else {
    DOM.themeIconDark.style.display = 'block';
    DOM.themeIconLight.style.display = 'none';
  }
}

function toggleTheme() {
  state.currentTheme = state.currentTheme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('__glass_notes_theme__', state.currentTheme);
  applyTheme(state.currentTheme);
  
  const themeName = state.currentTheme.charAt(0).toUpperCase() + state.currentTheme.slice(1);
  showToast(`${themeName} mode enabled`, 'info');
}

// ==========================================================================
// Search Functionality
// ==========================================================================
function handleSearch(e) {
  state.searchQuery = e.target.value.trim().toLowerCase();
  
  if (state.searchQuery.length > 0) {
    DOM.searchClearBtn.style.display = 'flex';
  } else {
    DOM.searchClearBtn.style.display = 'none';
  }
  
  renderNotes();
}

function clearSearch() {
  DOM.searchInput.value = '';
  state.searchQuery = '';
  DOM.searchClearBtn.style.display = 'none';
  renderNotes();
  DOM.searchInput.focus();
}

// ==========================================================================
// Category Filtering
// ==========================================================================
function handleCategoryFilter(e) {
  const chip = e.target.closest('.category-chip');
  if (!chip) return;

  // Deactivate old active chip
  const activeChip = DOM.categoryFilterList.querySelector('.category-chip.active');
  if (activeChip) activeChip.classList.remove('active');

  // Activate selected chip
  chip.classList.add('active');
  state.activeCategory = chip.getAttribute('data-category');

  renderNotes();
}

function updateActiveCategoryChip() {
  const chips = DOM.categoryFilterList.querySelectorAll('.category-chip');
  chips.forEach(chip => {
    if (chip.getAttribute('data-category') === state.activeCategory) {
      chip.classList.add('active');
    } else {
      chip.classList.remove('active');
    }
  });
}

// ==========================================================================
// Modal Handlers & Logic
// ==========================================================================
function openModal(mode = 'create', noteId = null) {
  DOM.noteForm.reset();
  state.editingNoteId = noteId;
  
  if (mode === 'edit' && noteId) {
    const note = state.notes.find(n => n.id === noteId);
    if (!note) return;

    DOM.modalHeadingTitle.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Edit Note';
    DOM.noteTitleInput.value = note.title;
    DOM.noteContentInput.value = note.content;
    DOM.noteCategorySelect.value = note.category;
    DOM.notePinInput.checked = note.pinned;
    state.selectedColor = note.color || 'theme-default';
  } else {
    DOM.modalHeadingTitle.innerHTML = '<i class="fa-solid fa-plus"></i> New Note';
    state.selectedColor = 'theme-default';
    DOM.notePinInput.checked = false;
  }

  // Sync color dot visuals in picker
  updateColorPickerUI();
  updateCharCounter();

  // Trigger modal animations
  DOM.noteModal.style.display = 'flex';
  DOM.modalCard.className = 'modal-card animate__animated animate__zoomIn animate__fast';
  DOM.noteTitleInput.focus();
}

function closeModal() {
  DOM.modalCard.className = 'modal-card animate__animated animate__zoomOut animate__fast';
  
  // Wait for exit animation to finish before hiding DOM container
  DOM.modalCard.addEventListener('animationend', function handler() {
    DOM.noteModal.style.display = 'none';
    state.editingNoteId = null;
    DOM.modalCard.removeEventListener('animationend', handler);
  });
}

function updateCharCounter() {
  const length = DOM.noteContentInput.value.length;
  DOM.charCounterText.textContent = `${length} / 500 characters`;
  
  if (length >= 480) {
    DOM.charCounterText.style.color = 'var(--card-accent-red)';
  } else if (length >= 400) {
    DOM.charCounterText.style.color = 'var(--card-accent-yellow)';
  } else {
    DOM.charCounterText.style.color = 'var(--text-muted)';
  }
}

function handleColorSelection(e) {
  const dot = e.target.closest('.color-dot');
  if (!dot) return;

  const dots = DOM.colorPickerList.querySelectorAll('.color-dot');
  dots.forEach(d => d.classList.remove('active'));

  dot.classList.add('active');
  state.selectedColor = dot.getAttribute('data-color');
}

function updateColorPickerUI() {
  const dots = DOM.colorPickerList.querySelectorAll('.color-dot');
  dots.forEach(dot => {
    if (dot.getAttribute('data-color') === state.selectedColor) {
      dot.classList.add('active');
    } else {
      dot.classList.remove('active');
    }
  });
}

// ==========================================================================
// Notes Operations (CRUD)
// ==========================================================================
function loadNotes() {
  const localNotes = localStorage.getItem('__glass_notes__');
  try {
    state.notes = localNotes ? JSON.parse(localNotes) : [];
  } catch (err) {
    console.error("Could not parse saved notes from LocalStorage:", err);
    state.notes = [];
  }
}

function saveNotes() {
  localStorage.setItem('__glass_notes__', JSON.stringify(state.notes));
}

function handleFormSubmit(e) {
  e.preventDefault();
  
  const title = DOM.noteTitleInput.value.trim();
  const content = DOM.noteContentInput.value.trim();
  const category = DOM.noteCategorySelect.value;
  const pinned = DOM.notePinInput.checked;
  const color = state.selectedColor;
  
  if (!title || !content) return;

  const timestamp = new Date().toISOString();

  if (state.editingNoteId) {
    // Edit existing note
    const noteIndex = state.notes.findIndex(n => n.id === state.editingNoteId);
    if (noteIndex !== -1) {
      const isPinnedChanged = state.notes[noteIndex].pinned !== pinned;
      
      state.notes[noteIndex] = {
        ...state.notes[noteIndex],
        title,
        content,
        category,
        pinned,
        color,
        updatedAt: timestamp
      };
      
      saveNotes();
      renderNotes();
      closeModal();
      showToast('Note updated successfully', 'success');
    }
  } else {
    // Create new note
    const newNote = {
      id: 'note_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      title,
      content,
      category,
      pinned,
      color,
      createdAt: timestamp,
      updatedAt: timestamp
    };
    
    state.notes.unshift(newNote); // Add to beginning of array
    saveNotes();
    renderNotes();
    closeModal();
    showToast('Note created successfully', 'success');
  }
}

function handleCardActions(e) {
  const card = e.target.closest('.note-card');
  if (!card) return;
  
  const id = card.getAttribute('data-id');
  const note = state.notes.find(n => n.id === id);
  if (!note) return;

  // 1. Pin toggle
  if (e.target.closest('.note-pin-btn')) {
    note.pinned = !note.pinned;
    note.updatedAt = new Date().toISOString();
    saveNotes();
    renderNotes();
    showToast(note.pinned ? 'Note pinned to top' : 'Note unpinned', 'info');
    return;
  }

  // 2. Edit Action
  if (e.target.closest('.edit-btn')) {
    openModal('edit', id);
    return;
  }

  // 3. Delete Action
  if (e.target.closest('.delete-btn')) {
    if (confirm('Are you sure you want to delete this note?')) {
      state.notes = state.notes.filter(n => n.id !== id);
      saveNotes();
      renderNotes();
      showToast('Note deleted', 'error');
    }
    return;
  }
}

// ==========================================================================
// Rendering Logic
// ==========================================================================
function renderNotes() {
  // Clear lists
  DOM.pinnedNotesGrid.innerHTML = '';
  DOM.allNotesGrid.innerHTML = '';

  // Filter notes based on active category & search query
  const filteredNotes = state.notes.filter(note => {
    const matchesCategory = state.activeCategory === 'All' || note.category === state.activeCategory;
    const matchesSearch = note.title.toLowerCase().includes(state.searchQuery) || 
                          note.content.toLowerCase().includes(state.searchQuery) ||
                          note.category.toLowerCase().includes(state.searchQuery);
    return matchesCategory && matchesSearch;
  });

  // Split into pinned and normal notes
  const pinnedNotes = filteredNotes.filter(n => n.pinned);
  const normalNotes = filteredNotes.filter(n => !n.pinned);

  // Update navbar stats badge
  DOM.globalNoteCount.textContent = state.notes.length;

  // Handle rendering of pinned section
  if (pinnedNotes.length > 0) {
    DOM.pinnedSection.style.display = 'block';
    pinnedNotes.forEach(note => {
      DOM.pinnedNotesGrid.appendChild(createNoteCard(note));
    });
  } else {
    DOM.pinnedSection.style.display = 'none';
  }

  // Update normal notes section header title
  if (state.activeCategory !== 'All') {
    DOM.notesGridTitle.innerHTML = `<i class="fa-solid ${categoryIcons[state.activeCategory]} text-secondary"></i> ${state.activeCategory} Notes`;
  } else {
    DOM.notesGridTitle.innerHTML = `<i class="fa-solid fa-note-sticky text-secondary"></i> All Notes`;
  }

  // Handle normal section rendering & empty states
  if (normalNotes.length > 0) {
    DOM.emptyState.style.display = 'none';
    DOM.allNotesGrid.style.display = 'grid';
    normalNotes.forEach(note => {
      DOM.allNotesGrid.appendChild(createNoteCard(note));
    });
  } else {
    DOM.allNotesGrid.style.display = 'none';
    
    // Toggle Empty State illustration details based on application status
    if (filteredNotes.length === 0) {
      DOM.emptyState.style.display = 'flex';
      
      const emptyTitleEl = DOM.emptyState.querySelector('.empty-title');
      const emptyDescEl = DOM.emptyState.querySelector('.empty-description');
      const emptyAddBtnEl = document.getElementById('empty-add-btn');

      if (state.notes.length === 0) {
        // App is completely empty
        emptyTitleEl.textContent = 'Your thoughts are waiting...';
        emptyDescEl.textContent = 'Create your first note! Click the floating button at the bottom-right corner or below to capture ideas, build lists, or store knowledge.';
        emptyAddBtnEl.innerHTML = '<i class="fa-solid fa-plus"></i> Write Your First Note';
        emptyAddBtnEl.style.display = 'inline-flex';
      } else {
        // No match for current search/filters
        emptyTitleEl.textContent = 'No matching notes found';
        emptyDescEl.textContent = 'We couldn\'t find any notes matching your current filters. Try searching for other keywords, clearing your input, or switching categories.';
        emptyAddBtnEl.innerHTML = '<i class="fa-solid fa-arrows-rotate"></i> Reset Filters & Search';
        emptyAddBtnEl.style.display = 'inline-flex';
      }
    } else {
      // Pinned notes exist, but normal notes is empty (e.g. all filtered notes are pinned)
      DOM.emptyState.style.display = 'none';
    }
  }
}

function createNoteCard(note) {
  const card = document.createElement('div');
  // Entrance animation classes from animate.css combined with default note classes
  card.className = `note-card ${note.color || 'theme-default'} animate__animated animate__fadeIn animate__faster`;
  card.setAttribute('data-id', note.id);

  const formattedDate = formatCardDate(note.updatedAt || note.createdAt);
  const isEdited = note.updatedAt !== note.createdAt;

  card.innerHTML = `
    <div class="note-header">
      <span class="note-badge-category">
        <i class="fa-solid ${categoryIcons[note.category] || 'fa-tag'}"></i> ${note.category}
      </span>
      <button class="note-pin-btn ${note.pinned ? 'pinned' : ''}" title="${note.pinned ? 'Unpin note' : 'Pin note'}">
        <i class="fa-${note.pinned ? 'solid' : 'regular'} fa-thumbtack"></i>
      </button>
    </div>
    <div class="note-body">
      <h3 class="note-title">${escapeHTML(note.title)}</h3>
      <p class="note-description">${escapeHTML(note.content)}</p>
    </div>
    <div class="note-footer">
      <span class="note-date" title="${isEdited ? 'Edited: ' + formatCardDate(note.updatedAt) : 'Created: ' + formatCardDate(note.createdAt)}">
        <i class="fa-regular fa-clock"></i> ${formattedDate} ${isEdited ? '<span class="edited-flag">(edited)</span>' : ''}
      </span>
      <div class="note-actions">
        <button class="action-btn edit-btn" title="Edit Note">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button class="action-btn delete-btn" title="Delete Note">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    </div>
  `;

  return card;
}

// ==========================================================================
// Formatting & Security Helper Functions
// ==========================================================================
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

function formatCardDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  
  // Format to: "May 29, 2026 at 7:05 PM"
  const optionsDate = { month: 'short', day: 'numeric', year: 'numeric' };
  const optionsTime = { hour: 'numeric', minute: '2-digit', hour12: true };
  
  const datePart = date.toLocaleDateString('en-US', optionsDate);
  const timePart = date.toLocaleTimeString('en-US', optionsTime);
  
  return `${datePart} at ${timePart}`;
}

// ==========================================================================
// Toast Notification Engine
// ==========================================================================
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let iconClass = 'fa-circle-check';
  if (type === 'info') iconClass = 'fa-circle-info';
  if (type === 'warning') iconClass = 'fa-triangle-exclamation';
  if (type === 'error') iconClass = 'fa-circle-exclamation';
  
  toast.innerHTML = `
    <i class="fa-solid ${iconClass} toast-icon"></i>
    <div class="toast-message">${message}</div>
    <button class="toast-close" title="Close Notification"><i class="fa-solid fa-xmark"></i></button>
  `;
  
  DOM.toastContainer.appendChild(toast);
  
  // Add manual dismiss action
  const closeBtn = toast.querySelector('.toast-close');
  closeBtn.addEventListener('click', () => removeToast(toast));
  
  // Auto dismiss after 3.5 seconds
  setTimeout(() => {
    removeToast(toast);
  }, 3500);
}

function removeToast(toast) {
  if (toast.classList.contains('toast-out')) return;
  toast.classList.add('toast-out');
  toast.addEventListener('animationend', () => {
    toast.remove();
  });
}
