/**
 * Playwright Test Script Generator
 * Generates Playwright test scripts from recorded steps
 */

class PlaywrightGenerator {
  constructor(options = {}) {
    this.options = {
      typescript: false,
      usePageObjectModel: false,
      addComments: true,
      addAssertions: true,
      timeout: 30000,
      ...options
    };
  }

  /**
   * Generate Playwright test script from test data
   * @param {Object} testData - Test data including name, steps, etc.
   * @returns {string} Generated Playwright test script
   */
  generate(testData) {
    const { name, steps, url, description } = testData;

    let script = '';

    // Import statement
    script += this.generateImports();
    script += '\n';

    // Test description/comment
    if (description && this.options.addComments) {
      script += `// ${description}\n`;
    }

    // Test suite
    script += `test.describe('${this.escapeString(name)}', () => {\n`;

    // Before each hook (optional)
    if (this.options.addSetup) {
      script += this.generateBeforeEach();
    }

    // Main test
    script += `  test('${this.escapeString(name)}', async ({ page }) => {\n`;

    // Set timeout if specified
    if (this.options.timeout) {
      script += `    test.setTimeout(${this.options.timeout});\n\n`;
    }

    // Generate steps
    steps.forEach((step, index) => {
      script += this.generateStep(step, index);
    });

    // Close test
    script += `  });\n`;

    // Close describe
    script += `});\n`;

    return script;
  }

  /**
   * Generate import statements
   */
  generateImports() {
    if (this.options.typescript) {
      return `import { test, expect, Page } from '@playwright/test';\n`;
    }
    return `import { test, expect } from '@playwright/test';\n`;
  }

  /**
   * Generate beforeEach hook
   */
  generateBeforeEach() {
    return `  test.beforeEach(async ({ page }) => {\n` +
           `    // Setup code here\n` +
           `  });\n\n`;
  }

  /**
   * Generate code for a single step
   */
  generateStep(step, index) {
    const indent = '    ';
    let code = '';

    // Add comment for step
    if (this.options.addComments) {
      code += `${indent}// Step ${index + 1}: ${this.getStepDescription(step)}\n`;
    }

    switch (step.type) {
      case 'navigate':
        code += this.generateNavigate(step, indent);
        break;

      case 'click':
        code += this.generateClick(step, indent);
        break;

      case 'input':
      case 'fill':
        code += this.generateInput(step, indent);
        break;

      case 'change':
        code += this.generateChange(step, indent);
        break;

      case 'keypress':
        code += this.generateKeyPress(step, indent);
        break;

      case 'submit':
        code += this.generateSubmit(step, indent);
        break;

      case 'scroll':
        code += this.generateScroll(step, indent);
        break;

      case 'hover':
        code += this.generateHover(step, indent);
        break;

      case 'drag':
        code += this.generateDrag(step, indent);
        break;

      case 'select':
        code += this.generateSelect(step, indent);
        break;

      case 'focus':
        code += this.generateFocus(step, indent);
        break;

      case 'wait':
        code += this.generateWait(step, indent);
        break;

      default:
        if (this.options.addComments) {
          code += `${indent}// Unknown step type: ${step.type}\n`;
        }
    }

    // Add auto-generated assertion if enabled
    if (this.options.addAssertions && this.shouldAddAssertion(step)) {
      code += this.generateAssertion(step, indent);
    }

    code += '\n';
    return code;
  }

  generateNavigate(step, indent) {
    return `${indent}await page.goto('${step.url}');\n`;
  }

  generateClick(step, indent) {
    const selector = this.getSelector(step.element);
    return `${indent}await page.click('${selector}');\n`;
  }

  generateInput(step, indent) {
    const selector = this.getSelector(step.element);
    const value = this.escapeString(step.value || '');
    return `${indent}await page.fill('${selector}', '${value}');\n`;
  }

  generateChange(step, indent) {
    const selector = this.getSelector(step.element);

    if (step.element?.type === 'checkbox' || step.element?.type === 'radio') {
      if (step.checked) {
        return `${indent}await page.check('${selector}');\n`;
      } else {
        return `${indent}await page.uncheck('${selector}');\n`;
      }
    }

    if (step.element?.tagName === 'SELECT') {
      const value = this.escapeString(step.value || '');
      return `${indent}await page.selectOption('${selector}', '${value}');\n`;
    }

    return this.generateInput(step, indent);
  }

  generateKeyPress(step, indent) {
    return `${indent}await page.keyboard.press('${step.key}');\n`;
  }

  generateSubmit(step, indent) {
    const selector = this.getSelector(step.element);
    return `${indent}await page.locator('${selector}').press('Enter');\n`;
  }

  generateScroll(step, indent) {
    if (step.element?.selector === 'window' || !step.element) {
      return `${indent}await page.evaluate(() => window.scrollTo(${step.scrollX || 0}, ${step.scrollY || 0}));\n`;
    } else {
      const selector = this.getSelector(step.element);
      return `${indent}await page.locator('${selector}').scrollIntoViewIfNeeded();\n`;
    }
  }

  generateHover(step, indent) {
    const selector = this.getSelector(step.element);
    return `${indent}await page.hover('${selector}');\n`;
  }

  generateDrag(step, indent) {
    const sourceSelector = this.getSelector(step.source);
    const targetSelector = this.getSelector(step.target);

    return `${indent}await page.dragAndDrop('${sourceSelector}', '${targetSelector}');\n`;
  }

  generateSelect(step, indent) {
    const selector = this.getSelector(step.element);
    const value = this.escapeString(step.value || '');
    return `${indent}await page.selectOption('${selector}', '${value}');\n`;
  }

  generateFocus(step, indent) {
    const selector = this.getSelector(step.element);
    return `${indent}await page.focus('${selector}');\n`;
  }

  generateWait(step, indent) {
    if (step.waitType === 'timeout') {
      return `${indent}await page.waitForTimeout(${step.duration || 1000});\n`;
    } else if (step.waitType === 'selector') {
      const selector = this.getSelector(step.element);
      return `${indent}await page.waitForSelector('${selector}', { state: 'visible' });\n`;
    } else if (step.waitType === 'networkidle') {
      return `${indent}await page.waitForLoadState('networkidle');\n`;
    }

    return `${indent}await page.waitForTimeout(1000);\n`;
  }

  generateAssertion(step, indent) {
    let assertion = '';

    switch (step.type) {
      case 'navigate':
        assertion = `${indent}await expect(page).toHaveURL('${step.url}');\n`;
        break;

      case 'click':
      case 'input':
        if (step.element) {
          const selector = this.getSelector(step.element);
          assertion = `${indent}await expect(page.locator('${selector}')).toBeVisible();\n`;
        }
        break;

      case 'change':
        if (step.element && step.value) {
          const selector = this.getSelector(step.element);
          const value = this.escapeString(step.value);
          assertion = `${indent}await expect(page.locator('${selector}')).toHaveValue('${value}');\n`;
        }
        break;
    }

    return assertion;
  }

  shouldAddAssertion(step) {
    const assertableTypes = ['navigate', 'click', 'input', 'change', 'submit'];
    return assertableTypes.includes(step.type);
  }

  /**
   * Get best selector for element
   */
  getSelector(element) {
    if (!element) return '';

    // Priority order for selectors
    if (element.dataTestId || element.attributes?.['data-testid']) {
      return `[data-testid="${element.dataTestId || element.attributes['data-testid']}"]`;
    }

    if (element.id && !this.isDynamicId(element.id)) {
      return `#${element.id}`;
    }

    if (element.ariaLabel || element.attributes?.['aria-label']) {
      const ariaLabel = element.ariaLabel || element.attributes['aria-label'];
      return `[aria-label="${this.escapeString(ariaLabel)}"]`;
    }

    if (element.name) {
      return `${element.tagName?.toLowerCase() || 'input'}[name="${element.name}"]`;
    }

    if (element.cssSelector) {
      return element.cssSelector;
    }

    if (element.text && this.isTextBasedElement(element.tagName)) {
      return `text="${this.escapeString(element.text.substring(0, 30))}"`;
    }

    if (element.className) {
      return `.${element.className.split(' ')[0]}`;
    }

    return element.tagName?.toLowerCase() || 'div';
  }

  getStepDescription(step) {
    switch (step.type) {
      case 'navigate':
        return `Navigate to ${step.url}`;
      case 'click':
        return `Click on ${step.element?.tagName || 'element'}`;
      case 'input':
        return `Type into ${step.element?.tagName || 'input'}`;
      case 'change':
        return `Change value of ${step.element?.tagName || 'element'}`;
      case 'keypress':
        return `Press ${step.key}`;
      case 'submit':
        return 'Submit form';
      case 'scroll':
        return 'Scroll page';
      case 'hover':
        return `Hover over ${step.element?.tagName || 'element'}`;
      case 'drag':
        return 'Drag and drop';
      default:
        return step.type;
    }
  }

  isDynamicId(id) {
    const dynamicPatterns = [
      /^\d+$/,
      /^[a-f0-9]{8,}$/i,
      /^react-/,
      /^ember/,
      /^vue-/
    ];
    return dynamicPatterns.some(pattern => pattern.test(id));
  }

  isTextBasedElement(tagName) {
    const textElements = ['A', 'BUTTON', 'LABEL', 'SPAN', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6'];
    return textElements.includes(tagName?.toUpperCase());
  }

  escapeString(str) {
    if (!str) return '';
    return str.replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\n/g, '\\n');
  }
}

module.exports = PlaywrightGenerator;
