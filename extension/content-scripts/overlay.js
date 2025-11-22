/**
 * Automation Tester - Overlay Module
 * Provides visual feedback during recording and inspection
 */

class AutomationOverlay {
  constructor() {
    this.overlayContainer = null;
    this.statusIndicator = null;
    this.stepCounter = null;
    this.controlPanel = null;

    this.initializeMessageListener();
  }

  initializeMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.action) {
        case 'SHOW_OVERLAY':
          this.show(message.mode);
          sendResponse({ success: true });
          break;
        case 'HIDE_OVERLAY':
          this.hide();
          sendResponse({ success: true });
          break;
        case 'UPDATE_STEP_COUNT':
          this.updateStepCount(message.count);
          sendResponse({ success: true });
          break;
        case 'STEP_RECORDED':
          this.updateStepCount(message.totalSteps);
          this.showStepNotification(message.step);
          break;
      }
      return true;
    });
  }

  show(mode = 'recording') {
    if (this.overlayContainer) {
      this.hide();
    }

    this.createOverlay(mode);
  }

  hide() {
    if (this.overlayContainer) {
      this.overlayContainer.remove();
      this.overlayContainer = null;
      this.statusIndicator = null;
      this.stepCounter = null;
      this.controlPanel = null;
    }
  }

  createOverlay(mode) {
    this.overlayContainer = document.createElement('div');
    this.overlayContainer.className = 'automation-overlay-container';
    this.overlayContainer.style.cssText = `
      position: fixed;
      top: 20px;
      left: 20px;
      z-index: 999997;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      user-select: none;
    `;

    // Create status indicator
    this.statusIndicator = document.createElement('div');
    this.statusIndicator.className = 'automation-status-indicator';
    this.statusIndicator.style.cssText = `
      display: flex;
      align-items: center;
      gap: 12px;
      background: ${mode === 'recording' ? '#f44336' : '#2196f3'};
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      font-size: 14px;
      font-weight: 500;
    `;

    // Recording indicator
    const recordingDot = document.createElement('span');
    recordingDot.style.cssText = `
      width: 12px;
      height: 12px;
      background: white;
      border-radius: 50%;
      animation: pulse 1.5s ease-in-out infinite;
    `;

    const statusText = document.createElement('span');
    statusText.textContent = mode === 'recording' ? 'Recording' : 'Inspecting';

    this.statusIndicator.appendChild(recordingDot);
    this.statusIndicator.appendChild(statusText);

    // Step counter (for recording mode)
    if (mode === 'recording') {
      this.stepCounter = document.createElement('div');
      this.stepCounter.className = 'automation-step-counter';
      this.stepCounter.style.cssText = `
        background: white;
        color: #333;
        padding: 8px 16px;
        border-radius: 6px;
        font-size: 13px;
        font-weight: 500;
        margin-top: 8px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      `;
      this.stepCounter.textContent = 'Steps: 0';
    }

    // Control panel
    this.controlPanel = document.createElement('div');
    this.controlPanel.className = 'automation-control-panel';
    this.controlPanel.style.cssText = `
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      margin-top: 12px;
      overflow: hidden;
    `;

    if (mode === 'recording') {
      this.controlPanel.innerHTML = `
        <button id="overlay-pause" style="width: 100%; padding: 10px 16px; border: none; background: #ff9800; color: white; font-size: 13px; font-weight: 500; cursor: pointer; border-bottom: 1px solid rgba(0,0,0,0.1);">
          ⏸ Pause
        </button>
        <button id="overlay-stop" style="width: 100%; padding: 10px 16px; border: none; background: #f44336; color: white; font-size: 13px; font-weight: 500; cursor: pointer;">
          ⏹ Stop Recording
        </button>
      `;

      // Event listeners
      setTimeout(() => {
        const pauseBtn = document.getElementById('overlay-pause');
        const stopBtn = document.getElementById('overlay-stop');

        if (pauseBtn) {
          pauseBtn.addEventListener('click', () => this.handlePause());
        }

        if (stopBtn) {
          stopBtn.addEventListener('click', () => this.handleStop());
        }
      }, 100);
    } else {
      this.controlPanel.innerHTML = `
        <button id="overlay-exit" style="width: 100%; padding: 10px 16px; border: none; background: #2196f3; color: white; font-size: 13px; font-weight: 500; cursor: pointer;">
          ✕ Exit Inspector
        </button>
        <div style="padding: 12px; border-top: 1px solid #eee; font-size: 12px; color: #666;">
          Press <kbd style="background: #f5f5f5; padding: 2px 6px; border-radius: 3px; font-family: monospace;">ESC</kbd> to exit
        </div>
      `;

      setTimeout(() => {
        const exitBtn = document.getElementById('overlay-exit');
        if (exitBtn) {
          exitBtn.addEventListener('click', () => this.handleExit());
        }
      }, 100);
    }

    // Assemble overlay
    this.overlayContainer.appendChild(this.statusIndicator);
    if (this.stepCounter) {
      this.overlayContainer.appendChild(this.stepCounter);
    }
    this.overlayContainer.appendChild(this.controlPanel);

    // Add pulse animation
    if (!document.getElementById('automation-overlay-styles')) {
      const style = document.createElement('style');
      style.id = 'automation-overlay-styles';
      style.textContent = `
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.1); }
        }

        @keyframes slideIn {
          from { transform: translateX(-100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }

        @keyframes slideOut {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(-100%); opacity: 0; }
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .automation-overlay-container * {
          box-sizing: border-box;
        }

        .automation-overlay-container button:hover {
          opacity: 0.9;
        }

        .automation-overlay-container button:active {
          transform: scale(0.98);
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(this.overlayContainer);
  }

  updateStepCount(count) {
    if (this.stepCounter) {
      this.stepCounter.textContent = `Steps: ${count}`;

      // Pulse effect
      this.stepCounter.style.animation = 'none';
      setTimeout(() => {
        this.stepCounter.style.animation = 'fadeIn 0.3s ease-out';
      }, 10);
    }
  }

  showStepNotification(step) {
    // Show a brief notification about the recorded step
    const notification = document.createElement('div');
    notification.className = 'automation-step-notification';
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: rgba(0, 0, 0, 0.85);
      color: white;
      padding: 12px 20px;
      border-radius: 6px;
      z-index: 999996;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 13px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      animation: fadeIn 0.3s ease-out, fadeOut 0.3s ease-out 2.7s;
      max-width: 300px;
    `;

    const stepTypeEmoji = {
      'click': '🖱',
      'input': '⌨️',
      'submit': '📤',
      'navigate': '🔗',
      'scroll': '📜',
      'keypress': '⌨️',
      'change': '✏️',
      'drag': '↔️',
      'focus': '🎯'
    };

    const emoji = stepTypeEmoji[step.type] || '📝';
    const stepDesc = this.getStepDescription(step);

    notification.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px;">
        <span style="font-size: 18px;">${emoji}</span>
        <div>
          <div style="font-weight: 600; margin-bottom: 2px;">${step.type.charAt(0).toUpperCase() + step.type.slice(1)}</div>
          <div style="font-size: 11px; opacity: 0.9;">${stepDesc}</div>
        </div>
      </div>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.remove();
    }, 3000);
  }

  getStepDescription(step) {
    switch (step.type) {
      case 'click':
        return `${step.element?.tagName || 'element'} ${step.element?.text ? `"${step.element.text.substring(0, 30)}"` : ''}`;
      case 'input':
        return `${step.element?.tagName || 'input'}: "${step.value?.substring(0, 30) || ''}"`;
      case 'navigate':
        return step.url;
      case 'submit':
        return 'Form submitted';
      case 'scroll':
        return `x: ${step.scrollX}, y: ${step.scrollY}`;
      case 'keypress':
        return `Key: ${step.key}`;
      default:
        return step.element?.tagName || 'element';
    }
  }

  handlePause() {
    const pauseBtn = document.getElementById('overlay-pause');
    if (!pauseBtn) return;

    const isPaused = pauseBtn.textContent.includes('Resume');

    if (isPaused) {
      chrome.runtime.sendMessage({ action: 'RESUME_RECORDING' });
      pauseBtn.textContent = '⏸ Pause';
      pauseBtn.style.background = '#ff9800';
    } else {
      chrome.runtime.sendMessage({ action: 'PAUSE_RECORDING' });
      pauseBtn.textContent = '▶ Resume';
      pauseBtn.style.background = '#4caf50';
    }
  }

  handleStop() {
    chrome.runtime.sendMessage({ action: 'STOP_RECORDING' });
    this.hide();
  }

  handleExit() {
    chrome.runtime.sendMessage({ action: 'STOP_INSPECTOR' });
    this.hide();
  }
}

// Initialize overlay
const overlay = new AutomationOverlay();

// Expose to window for debugging
window.automationOverlay = overlay;
