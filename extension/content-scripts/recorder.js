/**
 * Automation Tester - Recorder Module
 * Captures user interactions and generates test steps
 */

class AutomationRecorder {
  constructor() {
    this.isRecording = false;
    this.isPaused = false;
    this.recordedSteps = [];
    this.lastTypingEvent = null;
    this.typingTimeout = null;
    this.typingDebounceMs = 500;
    this.networkRequests = [];
    this.screenshots = [];

    this.initializeEventListeners();
    this.setupNetworkMonitoring();
  }

  initializeEventListeners() {
    // Listen for messages from popup/background
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.action) {
        case 'START_RECORDING':
          this.startRecording();
          sendResponse({ success: true });
          break;
        case 'STOP_RECORDING':
          this.stopRecording();
          sendResponse({ success: true, steps: this.recordedSteps });
          break;
        case 'PAUSE_RECORDING':
          this.pauseRecording();
          sendResponse({ success: true });
          break;
        case 'RESUME_RECORDING':
          this.resumeRecording();
          sendResponse({ success: true });
          break;
        case 'GET_STEPS':
          sendResponse({ steps: this.recordedSteps });
          break;
        case 'CLEAR_STEPS':
          this.clearSteps();
          sendResponse({ success: true });
          break;
      }
      return true;
    });
  }

  setupNetworkMonitoring() {
    // Monitor XHR requests
    const originalXHROpen = XMLHttpRequest.prototype.open;
    const originalXHRSend = XMLHttpRequest.prototype.send;
    const self = this;

    XMLHttpRequest.prototype.open = function(method, url) {
      this._requestInfo = { method, url, startTime: Date.now() };
      return originalXHROpen.apply(this, arguments);
    };

    XMLHttpRequest.prototype.send = function() {
      const requestInfo = this._requestInfo;
      this.addEventListener('loadend', function() {
        if (self.isRecording && !self.isPaused) {
          self.networkRequests.push({
            type: 'xhr',
            method: requestInfo.method,
            url: requestInfo.url,
            status: this.status,
            duration: Date.now() - requestInfo.startTime,
            timestamp: Date.now()
          });
        }
      });
      return originalXHRSend.apply(this, arguments);
    };

    // Monitor fetch requests
    const originalFetch = window.fetch;
    window.fetch = function(...args) {
      const startTime = Date.now();
      const url = args[0];
      const options = args[1] || {};

      return originalFetch.apply(this, args).then(response => {
        if (self.isRecording && !self.isPaused) {
          self.networkRequests.push({
            type: 'fetch',
            method: options.method || 'GET',
            url: url,
            status: response.status,
            duration: Date.now() - startTime,
            timestamp: Date.now()
          });
        }
        return response;
      });
    };
  }

  startRecording() {
    this.isRecording = true;
    this.isPaused = false;
    this.recordedSteps = [];
    this.networkRequests = [];

    // Record initial navigation
    this.addStep({
      type: 'navigate',
      url: window.location.href,
      timestamp: Date.now()
    });

    // Attach event listeners
    this.attachEventListeners();

    console.log('[AutomationRecorder] Recording started');
    this.showNotification('Recording started', 'success');
  }

  stopRecording() {
    this.isRecording = false;
    this.detachEventListeners();

    console.log('[AutomationRecorder] Recording stopped. Steps:', this.recordedSteps.length);
    this.showNotification('Recording stopped', 'info');

    return this.recordedSteps;
  }

  pauseRecording() {
    this.isPaused = true;
    console.log('[AutomationRecorder] Recording paused');
    this.showNotification('Recording paused', 'warning');
  }

  resumeRecording() {
    this.isPaused = false;
    console.log('[AutomationRecorder] Recording resumed');
    this.showNotification('Recording resumed', 'success');
  }

  clearSteps() {
    this.recordedSteps = [];
    this.networkRequests = [];
    console.log('[AutomationRecorder] Steps cleared');
  }

  attachEventListeners() {
    // Click events
    document.addEventListener('click', this.handleClick, true);

    // Input events
    document.addEventListener('input', this.handleInput, true);
    document.addEventListener('change', this.handleChange, true);

    // Keyboard events
    document.addEventListener('keydown', this.handleKeyDown, true);

    // Form events
    document.addEventListener('submit', this.handleSubmit, true);

    // Mouse events
    document.addEventListener('mouseover', this.handleMouseOver, true);
    document.addEventListener('mouseout', this.handleMouseOut, true);
    document.addEventListener('mousedown', this.handleMouseDown, true);
    document.addEventListener('mouseup', this.handleMouseUp, true);

    // Scroll events
    document.addEventListener('scroll', this.handleScroll, true);

    // Drag and drop events
    document.addEventListener('dragstart', this.handleDragStart, true);
    document.addEventListener('drop', this.handleDrop, true);

    // Focus events
    document.addEventListener('focus', this.handleFocus, true);
    document.addEventListener('blur', this.handleBlur, true);
  }

  detachEventListeners() {
    document.removeEventListener('click', this.handleClick, true);
    document.removeEventListener('input', this.handleInput, true);
    document.removeEventListener('change', this.handleChange, true);
    document.removeEventListener('keydown', this.handleKeyDown, true);
    document.removeEventListener('submit', this.handleSubmit, true);
    document.removeEventListener('mouseover', this.handleMouseOver, true);
    document.removeEventListener('mouseout', this.handleMouseOut, true);
    document.removeEventListener('mousedown', this.handleMouseDown, true);
    document.removeEventListener('mouseup', this.handleMouseUp, true);
    document.removeEventListener('scroll', this.handleScroll, true);
    document.removeEventListener('dragstart', this.handleDragStart, true);
    document.removeEventListener('drop', this.handleDrop, true);
    document.removeEventListener('focus', this.handleFocus, true);
    document.removeEventListener('blur', this.handleBlur, true);
  }

  handleClick = (event) => {
    if (!this.isRecording || this.isPaused) return;

    const element = event.target;

    // Ignore clicks on overlay elements
    if (element.closest('.automation-overlay')) return;

    const elementInfo = this.getElementInfo(element);

    this.addStep({
      type: 'click',
      element: elementInfo,
      coordinates: {
        x: event.clientX,
        y: event.clientY
      },
      timestamp: Date.now()
    });
  }

  handleInput = (event) => {
    if (!this.isRecording || this.isPaused) return;

    const element = event.target;
    const elementInfo = this.getElementInfo(element);

    // Debounce typing events
    clearTimeout(this.typingTimeout);
    this.lastTypingEvent = {
      type: 'input',
      element: elementInfo,
      value: element.value,
      inputType: event.inputType,
      timestamp: Date.now()
    };

    this.typingTimeout = setTimeout(() => {
      if (this.lastTypingEvent) {
        this.addStep(this.lastTypingEvent);
        this.lastTypingEvent = null;
      }
    }, this.typingDebounceMs);
  }

  handleChange = (event) => {
    if (!this.isRecording || this.isPaused) return;

    const element = event.target;
    const elementInfo = this.getElementInfo(element);

    this.addStep({
      type: 'change',
      element: elementInfo,
      value: element.value,
      checked: element.checked,
      timestamp: Date.now()
    });
  }

  handleKeyDown = (event) => {
    if (!this.isRecording || this.isPaused) return;

    // Only record special keys (Enter, Tab, Escape, etc.)
    const specialKeys = ['Enter', 'Tab', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

    if (specialKeys.includes(event.key)) {
      const element = event.target;
      const elementInfo = this.getElementInfo(element);

      this.addStep({
        type: 'keypress',
        element: elementInfo,
        key: event.key,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        metaKey: event.metaKey,
        timestamp: Date.now()
      });
    }
  }

  handleSubmit = (event) => {
    if (!this.isRecording || this.isPaused) return;

    const form = event.target;
    const formInfo = this.getElementInfo(form);

    this.addStep({
      type: 'submit',
      element: formInfo,
      timestamp: Date.now()
    });
  }

  handleMouseOver = (event) => {
    // Only record intentional hovers (not quick mouseovers)
    // This will be implemented with a timeout similar to typing
  }

  handleMouseOut = (event) => {
    // Companion to handleMouseOver
  }

  handleMouseDown = (event) => {
    if (!this.isRecording || this.isPaused) return;

    this.mouseDownTime = Date.now();
    this.mouseDownElement = event.target;
  }

  handleMouseUp = (event) => {
    if (!this.isRecording || this.isPaused) return;

    // Detect long press
    if (this.mouseDownTime && Date.now() - this.mouseDownTime > 500) {
      const elementInfo = this.getElementInfo(event.target);

      this.addStep({
        type: 'longpress',
        element: elementInfo,
        duration: Date.now() - this.mouseDownTime,
        timestamp: Date.now()
      });
    }

    this.mouseDownTime = null;
    this.mouseDownElement = null;
  }

  handleScroll = (event) => {
    if (!this.isRecording || this.isPaused) return;

    // Debounce scroll events
    clearTimeout(this.scrollTimeout);

    this.scrollTimeout = setTimeout(() => {
      const element = event.target === document ? window : event.target;
      const elementInfo = element === window ? { selector: 'window' } : this.getElementInfo(element);

      this.addStep({
        type: 'scroll',
        element: elementInfo,
        scrollX: element.scrollX || element.scrollLeft,
        scrollY: element.scrollY || element.scrollTop,
        timestamp: Date.now()
      });
    }, 300);
  }

  handleDragStart = (event) => {
    if (!this.isRecording || this.isPaused) return;

    this.draggedElement = event.target;
  }

  handleDrop = (event) => {
    if (!this.isRecording || this.isPaused) return;

    const sourceInfo = this.getElementInfo(this.draggedElement);
    const targetInfo = this.getElementInfo(event.target);

    this.addStep({
      type: 'drag',
      source: sourceInfo,
      target: targetInfo,
      timestamp: Date.now()
    });

    this.draggedElement = null;
  }

  handleFocus = (event) => {
    if (!this.isRecording || this.isPaused) return;

    const elementInfo = this.getElementInfo(event.target);

    this.addStep({
      type: 'focus',
      element: elementInfo,
      timestamp: Date.now()
    });
  }

  handleBlur = (event) => {
    // Blur events are less important, only record for specific elements
  }

  getElementInfo(element) {
    if (!element || element === window || element === document) {
      return { selector: 'window', tagName: 'WINDOW' };
    }

    // Get comprehensive element information
    const rect = element.getBoundingClientRect();

    return {
      tagName: element.tagName,
      id: element.id || null,
      className: element.className || null,
      name: element.name || null,
      type: element.type || null,
      text: this.getElementText(element),
      value: element.value || null,
      href: element.href || null,
      src: element.src || null,
      placeholder: element.placeholder || null,
      ariaLabel: element.getAttribute('aria-label') || null,
      dataTestId: element.getAttribute('data-testid') || null,
      role: element.getAttribute('role') || null,
      position: {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height
      },
      xpath: this.getXPath(element),
      cssSelector: this.getCssSelector(element),
      attributes: this.getElementAttributes(element)
    };
  }

  getElementText(element) {
    // Get visible text content
    const text = element.innerText || element.textContent || '';
    return text.trim().substring(0, 100); // Limit to 100 chars
  }

  getXPath(element) {
    if (element.id) {
      return `//*[@id="${element.id}"]`;
    }

    if (element === document.body) {
      return '/html/body';
    }

    let index = 0;
    const siblings = element.parentNode ? element.parentNode.childNodes : [];

    for (let i = 0; i < siblings.length; i++) {
      const sibling = siblings[i];
      if (sibling === element) {
        return this.getXPath(element.parentNode) + '/' + element.tagName.toLowerCase() + '[' + (index + 1) + ']';
      }
      if (sibling.nodeType === 1 && sibling.tagName === element.tagName) {
        index++;
      }
    }
  }

  getCssSelector(element) {
    // Priority-based selector generation

    // 1. ID selector (most stable)
    if (element.id) {
      return `#${element.id}`;
    }

    // 2. Data-testid attribute
    if (element.getAttribute('data-testid')) {
      return `[data-testid="${element.getAttribute('data-testid')}"]`;
    }

    // 3. Aria-label
    if (element.getAttribute('aria-label')) {
      return `[aria-label="${element.getAttribute('aria-label')}"]`;
    }

    // 4. Name attribute for inputs
    if (element.name) {
      return `${element.tagName.toLowerCase()}[name="${element.name}"]`;
    }

    // 5. Class-based selector (filter out dynamic classes)
    if (element.className && typeof element.className === 'string') {
      const classes = element.className.split(' ')
        .filter(c => c && !this.isDynamicClass(c))
        .join('.');

      if (classes) {
        return `${element.tagName.toLowerCase()}.${classes}`;
      }
    }

    // 6. Fallback to nth-child
    const parent = element.parentElement;
    if (parent) {
      const index = Array.from(parent.children).indexOf(element) + 1;
      return `${this.getCssSelector(parent)} > ${element.tagName.toLowerCase()}:nth-child(${index})`;
    }

    return element.tagName.toLowerCase();
  }

  isDynamicClass(className) {
    // Filter out classes that look dynamically generated
    const dynamicPatterns = [
      /^\d+$/,                    // Pure numbers
      /^[a-f0-9]{8,}$/i,         // Hash-like strings
      /^css-[a-z0-9]+$/i,        // CSS-in-JS classes
      /active|focus|hover|selected/i  // State classes
    ];

    return dynamicPatterns.some(pattern => pattern.test(className));
  }

  getElementAttributes(element) {
    const attrs = {};
    for (let i = 0; i < element.attributes.length; i++) {
      const attr = element.attributes[i];
      attrs[attr.name] = attr.value;
    }
    return attrs;
  }

  addStep(step) {
    // Add sequence number
    step.sequence = this.recordedSteps.length + 1;

    // Add network requests that happened around this step
    const recentRequests = this.networkRequests.filter(req =>
      Math.abs(req.timestamp - step.timestamp) < 1000
    );

    if (recentRequests.length > 0) {
      step.networkActivity = recentRequests;
    }

    this.recordedSteps.push(step);

    // Send update to popup
    chrome.runtime.sendMessage({
      action: 'STEP_RECORDED',
      step: step,
      totalSteps: this.recordedSteps.length
    });

    console.log('[AutomationRecorder] Step recorded:', step);
  }

  showNotification(message, type = 'info') {
    // Show a temporary notification overlay
    const notification = document.createElement('div');
    notification.className = `automation-notification automation-notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 20px;
      background: ${type === 'success' ? '#4caf50' : type === 'warning' ? '#ff9800' : '#2196f3'};
      color: white;
      border-radius: 4px;
      z-index: 999999;
      font-family: Arial, sans-serif;
      font-size: 14px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      animation: slideIn 0.3s ease-out;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => notification.remove(), 300);
    }, 2000);
  }
}

// Initialize recorder
const recorder = new AutomationRecorder();

// Expose to window for debugging
window.automationRecorder = recorder;
