/**
 * Automation Tester - Popup Script
 * Handles the extension popup UI and user interactions
 */

// UI Elements
const startRecordingBtn = document.getElementById('start-recording');
const pauseRecordingBtn = document.getElementById('pause-recording');
const stopRecordingBtn = document.getElementById('stop-recording');
const saveTestBtn = document.getElementById('save-test');
const startInspectorBtn = document.getElementById('start-inspector');
const stopInspectorBtn = document.getElementById('stop-inspector');
const recordingStatus = document.getElementById('recording-status');
const recordingStats = document.getElementById('recording-stats');
const recordingControls = document.getElementById('recording-controls');
const stepCount = document.getElementById('step-count');
const testCount = document.getElementById('test-count');
const testList = document.getElementById('test-list');

// State
let state = {
  isRecording: false,
  isPaused: false,
  isInspecting: false,
  currentStepCount: 0,
  savedTests: []
};

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadState();
  await loadTests();
  setupEventListeners();
  updateUI();
});

// Load current state from background
async function loadState() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'GET_STATE' });
    if (response.recording) {
      state.isRecording = response.recording.isRecording;
      state.isPaused = response.recording.isPaused;
      state.currentStepCount = response.recording.recordedSteps?.length || 0;
    }
    if (response.inspector) {
      state.isInspecting = response.inspector.isInspecting;
    }
  } catch (error) {
    console.error('Error loading state:', error);
  }
}

// Load saved tests
async function loadTests() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'GET_TESTS' });
    if (response.success) {
      state.savedTests = response.tests || [];
      renderTestList();
    }
  } catch (error) {
    console.error('Error loading tests:', error);
  }
}

// Setup event listeners
function setupEventListeners() {
  // Recording controls
  startRecordingBtn.addEventListener('click', handleStartRecording);
  pauseRecordingBtn.addEventListener('click', handlePauseRecording);
  stopRecordingBtn.addEventListener('click', handleStopRecording);
  saveTestBtn.addEventListener('click', handleSaveTest);

  // Inspector controls
  startInspectorBtn.addEventListener('click', handleStartInspector);
  stopInspectorBtn.addEventListener('click', handleStopInspector);

  // Listen for updates from background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.action) {
      case 'RECORDING_UPDATED':
        state.currentStepCount = message.stepCount;
        updateStepCount();
        break;

      case 'ELEMENT_INFO_UPDATED':
        // Could show element info in popup if needed
        break;
    }
  });
}

// Recording handlers
async function handleStartRecording() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // Send message to background to start recording
    await chrome.runtime.sendMessage({ action: 'START_RECORDING' });

    // Send message to content script
    await chrome.tabs.sendMessage(tab.id, { action: 'START_RECORDING' });

    state.isRecording = true;
    state.isPaused = false;
    state.currentStepCount = 0;

    updateUI();
  } catch (error) {
    console.error('Error starting recording:', error);
    alert('Error starting recording. Please refresh the page and try again.');
  }
}

async function handlePauseRecording() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (state.isPaused) {
      // Resume
      await chrome.runtime.sendMessage({ action: 'RESUME_RECORDING' });
      await chrome.tabs.sendMessage(tab.id, { action: 'RESUME_RECORDING' });
      state.isPaused = false;
    } else {
      // Pause
      await chrome.runtime.sendMessage({ action: 'PAUSE_RECORDING' });
      await chrome.tabs.sendMessage(tab.id, { action: 'PAUSE_RECORDING' });
      state.isPaused = true;
    }

    updateUI();
  } catch (error) {
    console.error('Error pausing/resuming recording:', error);
  }
}

async function handleStopRecording() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // Send message to background to stop recording
    const response = await chrome.runtime.sendMessage({ action: 'STOP_RECORDING' });

    // Send message to content script
    await chrome.tabs.sendMessage(tab.id, { action: 'STOP_RECORDING' });

    state.isRecording = false;
    state.isPaused = false;

    // Show save button if we have steps
    if (state.currentStepCount > 0) {
      saveTestBtn.classList.remove('hidden');
    }

    updateUI();
  } catch (error) {
    console.error('Error stopping recording:', error);
  }
}

async function handleSaveTest() {
  const testName = prompt('Enter a name for this test:');

  if (!testName) {
    return;
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const response = await chrome.runtime.sendMessage({
      action: 'SAVE_TEST',
      testData: {
        name: testName,
        url: tab.url
      }
    });

    if (response.success) {
      alert('Test saved successfully!');
      saveTestBtn.classList.add('hidden');
      state.currentStepCount = 0;
      await loadTests();
      updateUI();
    } else {
      alert('Error saving test: ' + response.error);
    }
  } catch (error) {
    console.error('Error saving test:', error);
    alert('Error saving test. Please try again.');
  }
}

// Inspector handlers
async function handleStartInspector() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    await chrome.runtime.sendMessage({ action: 'START_INSPECTOR' });
    await chrome.tabs.sendMessage(tab.id, { action: 'START_INSPECTOR' });

    state.isInspecting = true;
    updateUI();
  } catch (error) {
    console.error('Error starting inspector:', error);
    alert('Error starting inspector. Please refresh the page and try again.');
  }
}

async function handleStopInspector() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    await chrome.runtime.sendMessage({ action: 'STOP_INSPECTOR' });
    await chrome.tabs.sendMessage(tab.id, { action: 'STOP_INSPECTOR' });

    state.isInspecting = false;
    updateUI();
  } catch (error) {
    console.error('Error stopping inspector:', error);
  }
}

// Test management handlers
async function handleExportTest(testId, format = 'playwright') {
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'EXPORT_TEST',
      testId: testId,
      format: format
    });

    if (response.success) {
      // Create download
      const blob = new Blob([response.script], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${response.test.name}.spec.${format === 'playwright' ? 'js' : 'js'}`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      alert('Error exporting test: ' + response.error);
    }
  } catch (error) {
    console.error('Error exporting test:', error);
  }
}

async function handleDeleteTest(testId) {
  if (!confirm('Are you sure you want to delete this test?')) {
    return;
  }

  try {
    const response = await chrome.runtime.sendMessage({
      action: 'DELETE_TEST',
      testId: testId
    });

    if (response.success) {
      await loadTests();
    } else {
      alert('Error deleting test: ' + response.error);
    }
  } catch (error) {
    console.error('Error deleting test:', error);
  }
}

// UI updates
function updateUI() {
  // Recording section
  if (state.isRecording) {
    startRecordingBtn.classList.add('hidden');
    recordingControls.classList.remove('hidden');
    recordingStatus.classList.remove('hidden');
    recordingStats.classList.remove('hidden');

    const statusDot = recordingStatus.querySelector('.status-dot');
    const statusText = recordingStatus.querySelector('.status-text');

    if (state.isPaused) {
      statusDot.classList.remove('active');
      statusDot.classList.add('paused');
      statusText.textContent = 'Recording paused';
      pauseRecordingBtn.textContent = '▶ Resume';
    } else {
      statusDot.classList.add('active');
      statusDot.classList.remove('paused');
      statusText.textContent = 'Recording in progress...';
      pauseRecordingBtn.textContent = '⏸ Pause';
    }
  } else {
    startRecordingBtn.classList.remove('hidden');
    recordingControls.classList.add('hidden');
    recordingStatus.classList.add('hidden');

    if (state.currentStepCount === 0) {
      recordingStats.classList.add('hidden');
    }
  }

  // Inspector section
  if (state.isInspecting) {
    startInspectorBtn.classList.add('hidden');
    stopInspectorBtn.classList.remove('hidden');
  } else {
    startInspectorBtn.classList.remove('hidden');
    stopInspectorBtn.classList.add('hidden');
  }

  // Update counts
  updateStepCount();
  updateTestCount();
}

function updateStepCount() {
  stepCount.textContent = state.currentStepCount;
}

function updateTestCount() {
  testCount.textContent = state.savedTests.length;
}

function renderTestList() {
  if (state.savedTests.length === 0) {
    testList.innerHTML = '<div class="empty-state">No saved tests yet</div>';
    return;
  }

  testList.innerHTML = state.savedTests.map(test => `
    <div class="test-item">
      <div class="test-info">
        <div class="test-name">${escapeHtml(test.name)}</div>
        <div class="test-meta">${test.metadata.stepCount} steps • ${formatDate(test.createdAt)}</div>
      </div>
      <div class="test-actions">
        <button class="icon-button" onclick="handleExportTest('${test.id}', 'playwright')" title="Export as Playwright">
          💾
        </button>
        <button class="icon-button" onclick="handleDeleteTest('${test.id}')" title="Delete">
          🗑
        </button>
      </div>
    </div>
  `).join('');

  // Make delete/export functions available globally
  window.handleExportTest = handleExportTest;
  window.handleDeleteTest = handleDeleteTest;
}

// Utility functions
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString();
}
