/**
 * Selenium WebDriver Test Script Generator
 */

class SeleniumGenerator {
  generate(testData) {
    const { name, steps } = testData;

    let script = `const { Builder, By, Key, until } = require('selenium-webdriver');\n\n`;
    script += `describe('${name}', function() {\n`;
    script += `  let driver;\n  this.timeout(30000);\n\n`;
    script += `  before(async function() {\n`;
    script += `    driver = await new Builder().forBrowser('chrome').build();\n`;
    script += `  });\n\n`;
    script += `  after(async function() {\n`;
    script += `    await driver.quit();\n`;
    script += `  });\n\n`;
    script += `  it('should execute test', async function() {\n`;

    steps.forEach(step => {
      script += this.generateStep(step);
    });

    script += `  });\n});\n`;
    return script;
  }

  generateStep(step) {
    const indent = '    ';

    switch (step.type) {
      case 'navigate':
        return `${indent}await driver.get('${step.url}');\n`;

      case 'click':
        return `${indent}await driver.findElement(${this.getLocator(step.element)}).click();\n`;

      case 'input':
        return `${indent}await driver.findElement(${this.getLocator(step.element)}).sendKeys('${step.value}');\n`;

      case 'keypress':
        return `${indent}await driver.findElement(${this.getLocator(step.element)}).sendKeys(Key.${step.key.toUpperCase()});\n`;

      default:
        return `${indent}// ${step.type}\n`;
    }
  }

  getLocator(element) {
    if (element?.id) return `By.id('${element.id}')`;
    if (element?.name) return `By.name('${element.name}')`;
    if (element?.className) return `By.className('${element.className.split(' ')[0]}')`;
    if (element?.text) return `By.linkText('${element.text}')`;
    if (element?.cssSelector) return `By.css('${element.cssSelector}')`;
    return `By.tagName('${element?.tagName?.toLowerCase() || 'div'}')`;
  }
}

module.exports = SeleniumGenerator;
