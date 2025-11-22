/**
 * Cypress Test Script Generator
 */

class CypressGenerator {
  generate(testData) {
    const { name, steps, url } = testData;

    let script = `describe('${name}', () => {\n`;
    script += `  it('should execute test', () => {\n`;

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
        return `${indent}cy.visit('${step.url}');\n`;

      case 'click':
        return `${indent}cy.get('${this.getSelector(step.element)}').click();\n`;

      case 'input':
        return `${indent}cy.get('${this.getSelector(step.element)}').type('${step.value}');\n`;

      case 'change':
        if (step.element?.tagName === 'SELECT') {
          return `${indent}cy.get('${this.getSelector(step.element)}').select('${step.value}');\n`;
        }
        return `${indent}cy.get('${this.getSelector(step.element)}').type('${step.value}');\n`;

      case 'submit':
        return `${indent}cy.get('${this.getSelector(step.element)}').submit();\n`;

      case 'scroll':
        return `${indent}cy.scrollTo(${step.scrollX || 0}, ${step.scrollY || 0});\n`;

      default:
        return `${indent}// ${step.type}\n`;
    }
  }

  getSelector(element) {
    if (element?.dataTestId) return `[data-testid="${element.dataTestId}"]`;
    if (element?.id) return `#${element.id}`;
    if (element?.name) return `[name="${element.name}"]`;
    if (element?.className) return `.${element.className.split(' ')[0]}`;
    return element?.tagName?.toLowerCase() || 'div';
  }
}

module.exports = CypressGenerator;
