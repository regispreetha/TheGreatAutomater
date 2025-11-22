/**
 * Automation Tester Desktop Application
 * Main Electron Process
 */

const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const Store = require('electron-store');
const { chromium } = require('playwright');

const store = new Store();

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true
    },
    title: 'Automation Tester',
    icon: path.join(__dirname, 'assets/icon.png')
  });

  // Load the app
  mainWindow.loadFile('src/index.html');

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers

// Get all tests
ipcMain.handle('get-tests', async () => {
  try {
    const tests = store.get('tests', []);
    return { success: true, tests };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Save test
ipcMain.handle('save-test', async (event, testData) => {
  try {
    const tests = store.get('tests', []);
    const test = {
      id: Date.now().toString(),
      ...testData,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    tests.push(test);
    store.set('tests', tests);

    return { success: true, test };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Delete test
ipcMain.handle('delete-test', async (event, testId) => {
  try {
    const tests = store.get('tests', []);
    const filtered = tests.filter(t => t.id !== testId);
    store.set('tests', filtered);

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Run test
ipcMain.handle('run-test', async (event, testData) => {
  let browser;

  try {
    // Launch browser
    browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();

    const results = [];

    // Execute steps
    for (const step of testData.steps) {
      try {
        await executeStep(page, step);
        results.push({ step, status: 'passed' });

        // Send progress update
        mainWindow.webContents.send('test-progress', {
          step: results.length,
          total: testData.steps.length,
          status: 'running'
        });
      } catch (error) {
        results.push({ step, status: 'failed', error: error.message });
        break;
      }
    }

    await browser.close();

    const passed = results.filter(r => r.status === 'passed').length;
    const failed = results.filter(r => r.status === 'failed').length;

    return {
      success: failed === 0,
      results,
      summary: { total: results.length, passed, failed }
    };
  } catch (error) {
    if (browser) await browser.close();
    return { success: false, error: error.message };
  }
});

// Export test
ipcMain.handle('export-test', async (event, testData, format) => {
  try {
    const { filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Test',
      defaultPath: `${testData.name}.${format}.js`,
      filters: [
        { name: 'JavaScript', extensions: ['js'] },
        { name: 'TypeScript', extensions: ['ts'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });

    if (!filePath) {
      return { success: false, cancelled: true };
    }

    // Generate test script (using shared generators)
    const { getGenerator } = require('../shared');
    const generator = getGenerator(format);
    const script = generator.generate(testData);

    await fs.writeFile(filePath, script, 'utf8');

    return { success: true, filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Import test
ipcMain.handle('import-test', async () => {
  try {
    const { filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Test',
      filters: [
        { name: 'JSON Files', extensions: ['json'] },
        { name: 'All Files', extensions: ['*'] }
      ],
      properties: ['openFile']
    });

    if (!filePaths || filePaths.length === 0) {
      return { success: false, cancelled: true };
    }

    const data = await fs.readFile(filePaths[0], 'utf8');
    const testData = JSON.parse(data);

    return { success: true, testData };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Get settings
ipcMain.handle('get-settings', async () => {
  try {
    const settings = store.get('settings', {
      defaultBrowser: 'chromium',
      headless: false,
      timeout: 30000,
      screenshotOnError: true
    });

    return { success: true, settings };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Save settings
ipcMain.handle('save-settings', async (event, settings) => {
  try {
    store.set('settings', settings);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Helper function to execute steps
async function executeStep(page, step) {
  switch (step.type) {
    case 'navigate':
      await page.goto(step.url);
      break;

    case 'click':
      await page.click(getSelector(step.element));
      break;

    case 'input':
      await page.fill(getSelector(step.element), step.value || '');
      break;

    case 'keypress':
      await page.keyboard.press(step.key);
      break;

    case 'scroll':
      await page.evaluate((coords) => {
        window.scrollTo(coords.x, coords.y);
      }, { x: step.scrollX || 0, y: step.scrollY || 0 });
      break;

    default:
      console.log(`Unknown step type: ${step.type}`);
  }

  await page.waitForTimeout(100);
}

function getSelector(element) {
  if (!element) return 'body';
  if (element.dataTestId) return `[data-testid="${element.dataTestId}"]`;
  if (element.id) return `#${element.id}`;
  if (element.cssSelector) return element.cssSelector;
  return element.tagName?.toLowerCase() || 'div';
}

console.log('[Automation Tester] Desktop app started');
