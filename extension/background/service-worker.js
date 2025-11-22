/**
 * Automation Tester - Background Service Worker
 * Handles extension lifecycle, storage, and communication
 */

// Extension state
let recordingState = {
  isRecording: false,
  isPaused: false,
  currentTabId: null,
  recordedSteps: [],
  testName: null
};

let inspectorState = {
  isInspecting: false,
  currentTabId: null
};

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('[AutomationTester] Extension installed');

  // Initialize storage
  chrome.storage.local.set({
    tests: [],
    settings: {
      autoCapture Screenshots: true,
      debounceTyping: 500,
      recordNetworkActivity: true,
      defaultOutputFormat: 'playwright'
    }
  });
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[Background] Received message:', message.action);

  switch (message.action) {
    case 'START_RECORDING':
      handleStartRecording(sender.tab?.id);
      sendResponse({ success: true });
      break;

    case 'STOP_RECORDING':
      handleStopRecording();
      sendResponse({ success: true, steps: recordingState.recordedSteps });
      break;

    case 'PAUSE_RECORDING':
      handlePauseRecording();
      sendResponse({ success: true });
      break;

    case 'RESUME_RECORDING':
      handleResumeRecording();
      sendResponse({ success: true });
      break;

    case 'STEP_RECORDED':
      handleStepRecorded(message.step);
      sendResponse({ success: true });
      break;

    case 'START_INSPECTOR':
      handleStartInspector(sender.tab?.id);
      sendResponse({ success: true });
      break;

    case 'STOP_INSPECTOR':
      handleStopInspector();
      sendResponse({ success: true });
      break;

    case 'ELEMENT_INSPECTED':
      handleElementInspected(message.elementInfo);
      sendResponse({ success: true });
      break;

    case 'GET_STATE':
      sendResponse({
        recording: recordingState,
        inspector: inspectorState
      });
      break;

    case 'SAVE_TEST':
      handleSaveTest(message.testData)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true; // Async response

    case 'GET_TESTS':
      handleGetTests()
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true; // Async response

    case 'DELETE_TEST':
      handleDeleteTest(message.testId)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true; // Async response

    case 'EXPORT_TEST':
      handleExportTest(message.testId, message.format)
        .then(result => sendResponse(result))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true; // Async response
  }

  return true;
});

// Recording handlers
function handleStartRecording(tabId) {
  recordingState = {
    isRecording: true,
    isPaused: false,
    currentTabId: tabId,
    recordedSteps: [],
    testName: null,
    startTime: Date.now()
  };

  // Send message to content script
  chrome.tabs.sendMessage(tabId, { action: 'START_RECORDING' });
  chrome.tabs.sendMessage(tabId, { action: 'SHOW_OVERLAY', mode: 'recording' });

  // Update extension icon
  chrome.action.setIcon({ path: 'icons/icon-recording.png' });
}

function handleStopRecording() {
  if (!recordingState.isRecording) return;

  const tabId = recordingState.currentTabId;

  // Send message to content script
  chrome.tabs.sendMessage(tabId, { action: 'STOP_RECORDING' });
  chrome.tabs.sendMessage(tabId, { action: 'HIDE_OVERLAY' });

  recordingState.isRecording = false;
  recordingState.isPaused = false;
  recordingState.endTime = Date.now();

  // Update extension icon
  chrome.action.setIcon({ path: 'icons/icon32.png' });
}

function handlePauseRecording() {
  if (!recordingState.isRecording) return;

  const tabId = recordingState.currentTabId;
  chrome.tabs.sendMessage(tabId, { action: 'PAUSE_RECORDING' });

  recordingState.isPaused = true;
}

function handleResumeRecording() {
  if (!recordingState.isRecording) return;

  const tabId = recordingState.currentTabId;
  chrome.tabs.sendMessage(tabId, { action: 'RESUME_RECORDING' });

  recordingState.isPaused = false;
}

function handleStepRecorded(step) {
  if (recordingState.isRecording && !recordingState.isPaused) {
    recordingState.recordedSteps.push(step);

    // Notify popup of update
    chrome.runtime.sendMessage({
      action: 'RECORDING_UPDATED',
      stepCount: recordingState.recordedSteps.length
    }).catch(() => {
      // Popup might not be open, ignore error
    });
  }
}

// Inspector handlers
function handleStartInspector(tabId) {
  inspectorState = {
    isInspecting: true,
    currentTabId: tabId
  };

  // Send message to content script
  chrome.tabs.sendMessage(tabId, { action: 'START_INSPECTOR' });
  chrome.tabs.sendMessage(tabId, { action: 'SHOW_OVERLAY', mode: 'inspector' });

  // Update extension icon
  chrome.action.setIcon({ path: 'icons/icon-inspector.png' });
}

function handleStopInspector() {
  if (!inspectorState.isInspecting) return;

  const tabId = inspectorState.currentTabId;

  // Send message to content script
  chrome.tabs.sendMessage(tabId, { action: 'STOP_INSPECTOR' });
  chrome.tabs.sendMessage(tabId, { action: 'HIDE_OVERLAY' });

  inspectorState.isInspecting = false;

  // Update extension icon
  chrome.action.setIcon({ path: 'icons/icon32.png' });
}

function handleElementInspected(elementInfo) {
  // Store last inspected element
  chrome.storage.local.set({
    lastInspectedElement: elementInfo
  });

  // Notify popup
  chrome.runtime.sendMessage({
    action: 'ELEMENT_INFO_UPDATED',
    elementInfo: elementInfo
  }).catch(() => {
    // Popup might not be open, ignore error
  });
}

// Storage handlers
async function handleSaveTest(testData) {
  try {
    const { tests = [] } = await chrome.storage.local.get('tests');

    const test = {
      id: generateId(),
      name: testData.name,
      url: testData.url,
      steps: testData.steps || recordingState.recordedSteps,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      metadata: {
        stepCount: testData.steps?.length || recordingState.recordedSteps.length,
        duration: testData.duration || (recordingState.endTime - recordingState.startTime),
        browser: getBrowserInfo()
      }
    };

    tests.push(test);
    await chrome.storage.local.set({ tests });

    // Reset recording state
    recordingState.recordedSteps = [];

    return { success: true, test };
  } catch (error) {
    console.error('[Background] Error saving test:', error);
    return { success: false, error: error.message };
  }
}

async function handleGetTests() {
  try {
    const { tests = [] } = await chrome.storage.local.get('tests');
    return { success: true, tests };
  } catch (error) {
    console.error('[Background] Error getting tests:', error);
    return { success: false, error: error.message };
  }
}

async function handleDeleteTest(testId) {
  try {
    const { tests = [] } = await chrome.storage.local.get('tests');
    const filteredTests = tests.filter(test => test.id !== testId);
    await chrome.storage.local.set({ tests: filteredTests });

    return { success: true };
  } catch (error) {
    console.error('[Background] Error deleting test:', error);
    return { success: false, error: error.message };
  }
}

async function handleExportTest(testId, format = 'playwright') {
  try {
    const { tests = [] } = await chrome.storage.local.get('tests');
    const test = tests.find(t => t.id === testId);

    if (!test) {
      return { success: false, error: 'Test not found' };
    }

    const script = generateTestScript(test, format);

    return { success: true, script, test };
  } catch (error) {
    console.error('[Background] Error exporting test:', error);
    return { success: false, error: error.message };
  }
}

// Test script generation
function generateTestScript(test, format) {
  const generators = {
    playwright: generatePlaywrightScript,
    selenium: generateSeleniumScript,
    cypress: generateCypressScript
  };

  const generator = generators[format] || generators.playwright;
  return generator(test);
}

function generatePlaywrightScript(test) {
  let script = `import { test, expect } from '@playwright/test';\n\n`;
  script += `test('${test.name}', async ({ page }) => {\n`;

  test.steps.forEach(step => {
    const indent = '  ';

    switch (step.type) {
      case 'navigate':
        script += `${indent}await page.goto('${step.url}');\n`;
        break;

      case 'click':
        const clickSelector = step.element?.cssSelector || step.element?.id ?
          `#${step.element.id}` : `text="${step.element?.text}"`;
        script += `${indent}await page.click('${clickSelector}');\n`;
        break;

      case 'input':
        const inputSelector = step.element?.cssSelector || `#${step.element?.id}`;
        script += `${indent}await page.fill('${inputSelector}', '${step.value}');\n`;
        break;

      case 'keypress':
        script += `${indent}await page.keyboard.press('${step.key}');\n`;
        break;

      case 'scroll':
        if (step.element?.selector === 'window') {
          script += `${indent}await page.evaluate(() => window.scrollTo(${step.scrollX}, ${step.scrollY}));\n`;
        }
        break;

      case 'submit':
        const formSelector = step.element?.cssSelector || 'form';
        script += `${indent}await page.locator('${formSelector}').press('Enter');\n`;
        break;
    }
  });

  script += `});\n`;

  return script;
}

function generateSeleniumScript(test) {
  let script = `const { Builder, By, Key, until } = require('selenium-webdriver');\n\n`;
  script += `describe('${test.name}', function() {\n`;
  script += `  let driver;\n\n`;
  script += `  before(async function() {\n`;
  script += `    driver = await new Builder().forBrowser('chrome').build();\n`;
  script += `  });\n\n`;
  script += `  after(async function() {\n`;
  script += `    await driver.quit();\n`;
  script += `  });\n\n`;
  script += `  it('should execute test', async function() {\n`;

  test.steps.forEach(step => {
    const indent = '    ';

    switch (step.type) {
      case 'navigate':
        script += `${indent}await driver.get('${step.url}');\n`;
        break;

      case 'click':
        if (step.element?.id) {
          script += `${indent}await driver.findElement(By.id('${step.element.id}')).click();\n`;
        } else if (step.element?.text) {
          script += `${indent}await driver.findElement(By.linkText('${step.element.text}')).click();\n`;
        }
        break;

      case 'input':
        if (step.element?.id) {
          script += `${indent}await driver.findElement(By.id('${step.element.id}')).sendKeys('${step.value}');\n`;
        }
        break;
    }
  });

  script += `  });\n`;
  script += `});\n`;

  return script;
}

function generateCypressScript(test) {
  let script = `describe('${test.name}', () => {\n`;
  script += `  it('should execute test', () => {\n`;

  test.steps.forEach(step => {
    const indent = '    ';

    switch (step.type) {
      case 'navigate':
        script += `${indent}cy.visit('${step.url}');\n`;
        break;

      case 'click':
        if (step.element?.id) {
          script += `${indent}cy.get('#${step.element.id}').click();\n`;
        } else if (step.element?.text) {
          script += `${indent}cy.contains('${step.element.text}').click();\n`;
        }
        break;

      case 'input':
        if (step.element?.id) {
          script += `${indent}cy.get('#${step.element.id}').type('${step.value}');\n`;
        }
        break;
    }
  });

  script += `  });\n`;
  script += `});\n`;

  return script;
}

// Utility functions
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function getBrowserInfo() {
  return {
    name: 'Chrome',
    version: navigator.userAgent
  };
}

// Handle tab updates
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && recordingState.isRecording && tabId === recordingState.currentTabId) {
    // Page navigated, record navigation step
    handleStepRecorded({
      type: 'navigate',
      url: tab.url,
      timestamp: Date.now(),
      sequence: recordingState.recordedSteps.length + 1
    });
  }
});

console.log('[AutomationTester] Background service worker loaded');
