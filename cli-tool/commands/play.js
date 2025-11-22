/**
 * Play Command
 * Executes recorded tests using Playwright
 */

const { chromium, firefox, webkit } = require('playwright');
const chalk = require('chalk');
const ora = require('ora');
const fs = require('fs-extra');
const path = require('path');

async function playCommand(options) {
  const spinner = ora('Initializing test playback...').start();

  try {
    // Load test data
    const testData = await loadTestData(options.test);

    if (!testData) {
      spinner.fail(chalk.red(`Test not found: ${options.test}`));
      process.exit(1);
    }

    spinner.text = `Running test: ${chalk.cyan(testData.name)}`;

    // Launch browser
    const browser = await launchBrowser(options.browser, options.headless);
    const context = await browser.newContext({
      recordVideo: options.video ? { dir: './videos' } : undefined
    });
    const page = await context.newPage();

    // Setup screenshot on failure
    if (options.screenshot) {
      await fs.ensureDir('./screenshots');
    }

    const startTime = Date.now();
    let failedStep = null;

    try {
      // Execute test steps
      for (let i = 0; i < testData.steps.length; i++) {
        const step = testData.steps[i];
        spinner.text = `Step ${i + 1}/${testData.steps.length}: ${getStepDescription(step)}`;

        try {
          await executeStep(page, step, parseInt(options.timeout));
        } catch (error) {
          failedStep = { index: i + 1, step, error };

          // Take screenshot on failure
          if (options.screenshot) {
            const screenshotPath = path.join('./screenshots', `failure-step-${i + 1}.png`);
            await page.screenshot({ path: screenshotPath, fullPage: true });
          }

          throw error;
        }
      }

      const duration = Date.now() - startTime;

      spinner.succeed(chalk.green(`✓ Test passed: ${testData.name} (${duration}ms)`));

      // Print summary
      console.log(chalk.gray('\nTest Summary:'));
      console.log(chalk.gray(`  Steps executed: ${testData.steps.length}`));
      console.log(chalk.gray(`  Duration: ${duration}ms`));
      console.log(chalk.gray(`  Browser: ${options.browser}`));

    } catch (error) {
      spinner.fail(chalk.red(`✗ Test failed at step ${failedStep?.index}: ${error.message}`));

      console.log(chalk.red('\nFailure Details:'));
      console.log(chalk.red(`  Step: ${failedStep?.index}`));
      console.log(chalk.red(`  Type: ${failedStep?.step?.type}`));
      console.log(chalk.red(`  Error: ${error.message}`));

      if (options.screenshot) {
        console.log(chalk.gray(`  Screenshot: ./screenshots/failure-step-${failedStep?.index}.png`));
      }

      process.exit(1);
    } finally {
      await context.close();
      await browser.close();
    }

  } catch (error) {
    spinner.fail(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }
}

async function loadTestData(testPath) {
  try {
    // Try to load from file
    if (fs.existsSync(testPath)) {
      return await fs.readJson(testPath);
    }

    // Try to load from tests directory
    const testsDir = './tests';
    const possiblePaths = [
      path.join(testsDir, `${testPath}.json`),
      path.join(testsDir, testPath),
      path.join(process.cwd(), testPath)
    ];

    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        return await fs.readJson(p);
      }
    }

    return null;
  } catch (error) {
    console.error(chalk.red(`Error loading test: ${error.message}`));
    return null;
  }
}

async function launchBrowser(browserType, headless) {
  const browsers = {
    chrome: chromium,
    chromium: chromium,
    firefox: firefox,
    webkit: webkit,
    safari: webkit
  };

  const browser = browsers[browserType.toLowerCase()] || chromium;

  return await browser.launch({
    headless: headless,
    args: headless ? ['--no-sandbox', '--disable-setuid-sandbox'] : []
  });
}

async function executeStep(page, step, timeout) {
  await page.setDefaultTimeout(timeout);

  switch (step.type) {
    case 'navigate':
      await page.goto(step.url, { waitUntil: 'networkidle' });
      break;

    case 'click':
      const clickSelector = getSelector(step.element);
      await page.click(clickSelector);
      break;

    case 'input':
    case 'fill':
      const inputSelector = getSelector(step.element);
      await page.fill(inputSelector, step.value || '');
      break;

    case 'change':
      const changeSelector = getSelector(step.element);

      if (step.element?.type === 'checkbox') {
        if (step.checked) {
          await page.check(changeSelector);
        } else {
          await page.uncheck(changeSelector);
        }
      } else if (step.element?.tagName === 'SELECT') {
        await page.selectOption(changeSelector, step.value || '');
      } else {
        await page.fill(changeSelector, step.value || '');
      }
      break;

    case 'keypress':
      await page.keyboard.press(step.key);
      break;

    case 'submit':
      const submitSelector = getSelector(step.element);
      await page.locator(submitSelector).press('Enter');
      break;

    case 'scroll':
      if (step.element?.selector === 'window' || !step.element) {
        await page.evaluate((coords) => {
          window.scrollTo(coords.x, coords.y);
        }, { x: step.scrollX || 0, y: step.scrollY || 0 });
      } else {
        const scrollSelector = getSelector(step.element);
        await page.locator(scrollSelector).scrollIntoViewIfNeeded();
      }
      break;

    case 'hover':
      const hoverSelector = getSelector(step.element);
      await page.hover(hoverSelector);
      break;

    case 'drag':
      const sourceSelector = getSelector(step.source);
      const targetSelector = getSelector(step.target);
      await page.dragAndDrop(sourceSelector, targetSelector);
      break;

    case 'wait':
      if (step.waitType === 'timeout') {
        await page.waitForTimeout(step.duration || 1000);
      } else if (step.waitType === 'selector') {
        const waitSelector = getSelector(step.element);
        await page.waitForSelector(waitSelector, { state: 'visible' });
      } else if (step.waitType === 'networkidle') {
        await page.waitForLoadState('networkidle');
      } else {
        await page.waitForTimeout(1000);
      }
      break;

    case 'focus':
      const focusSelector = getSelector(step.element);
      await page.focus(focusSelector);
      break;

    default:
      console.warn(chalk.yellow(`Warning: Unknown step type: ${step.type}`));
  }

  // Small delay between steps for stability
  await page.waitForTimeout(100);
}

function getSelector(element) {
  if (!element) return 'body';

  // Priority order for selectors
  if (element.dataTestId || element.attributes?.['data-testid']) {
    return `[data-testid="${element.dataTestId || element.attributes['data-testid']}"]`;
  }

  if (element.id && !isDynamicId(element.id)) {
    return `#${element.id}`;
  }

  if (element.ariaLabel || element.attributes?.['aria-label']) {
    const ariaLabel = element.ariaLabel || element.attributes['aria-label'];
    return `[aria-label="${ariaLabel}"]`;
  }

  if (element.name) {
    return `[name="${element.name}"]`;
  }

  if (element.cssSelector) {
    return element.cssSelector;
  }

  if (element.className) {
    return `.${element.className.split(' ')[0]}`;
  }

  return element.tagName?.toLowerCase() || 'div';
}

function isDynamicId(id) {
  const dynamicPatterns = [
    /^\d+$/,
    /^[a-f0-9]{8,}$/i,
    /^react-/,
    /^ember/,
    /^vue-/
  ];
  return dynamicPatterns.some(pattern => pattern.test(id));
}

function getStepDescription(step) {
  switch (step.type) {
    case 'navigate':
      return `Navigate to ${step.url}`;
    case 'click':
      return `Click ${step.element?.tagName || 'element'}`;
    case 'input':
      return `Type into ${step.element?.tagName || 'input'}`;
    case 'keypress':
      return `Press ${step.key}`;
    case 'submit':
      return 'Submit form';
    default:
      return step.type;
  }
}

module.exports = playCommand;
