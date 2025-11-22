/**
 * Smart Selector Engine
 * Generates reliable, stable selectors for web elements
 */

class SelectorEngine {
  constructor(options = {}) {
    this.options = {
      preferDataTestId: true,
      preferAriaLabels: true,
      avoidDynamicClasses: true,
      preferShortSelectors: true,
      ...options
    };

    // Patterns that indicate dynamic/unstable classes
    this.dynamicPatterns = [
      /^\d+$/,                          // Pure numbers
      /^[a-f0-9]{8,}$/i,               // Hash-like strings
      /^css-[a-z0-9]+$/i,              // CSS-in-JS (emotion, styled-components)
      /^makeStyles-/i,                  // Material-UI
      /^jss\d+$/i,                      // JSS
      /^sc-[a-z0-9]+$/i,               // Styled-components
      /^styles__[a-z0-9]+/i,           // CSS Modules hashes
      /active|focus|hover|selected/i,   // State classes
      /^_[a-f0-9]{5,}/i                // Webpack/build tool hashes
    ];
  }

  /**
   * Generate all possible selectors for an element
   * @param {Object} elementInfo - Element information
   * @returns {Object} Selectors object with CSS, XPath, and Playwright selectors
   */
  generateSelectors(elementInfo) {
    const selectors = {
      css: [],
      xpath: [],
      playwright: [],
      selenium: [],
      cypress: [],
      recommended: null,
      reliability: {}
    };

    // Generate CSS selectors
    selectors.css = this.generateCssSelectors(elementInfo);

    // Generate XPath selectors
    selectors.xpath = this.generateXPathSelectors(elementInfo);

    // Generate framework-specific selectors
    selectors.playwright = this.generatePlaywrightSelectors(elementInfo);
    selectors.selenium = this.generateSeleniumSelectors(elementInfo);
    selectors.cypress = this.generateCypressSelectors(elementInfo);

    // Calculate reliability scores
    selectors.reliability = this.calculateReliability(selectors, elementInfo);

    // Determine recommended selector
    selectors.recommended = this.getRecommendedSelector(selectors.css, selectors.reliability);

    return selectors;
  }

  /**
   * Generate CSS selectors in order of preference
   */
  generateCssSelectors(element) {
    const selectors = [];

    // 1. ID selector (highest priority if stable)
    if (element.id && !this.isDynamicId(element.id)) {
      selectors.push(`#${this.escapeSelector(element.id)}`);
    }

    // 2. data-testid attribute
    if (element.dataTestId || element.attributes?.['data-testid']) {
      const testId = element.dataTestId || element.attributes['data-testid'];
      selectors.push(`[data-testid="${testId}"]`);
    }

    // 3. data-test attribute (common alternative)
    if (element.attributes?.['data-test']) {
      selectors.push(`[data-test="${element.attributes['data-test']}"]`);
    }

    // 4. aria-label
    if (element.ariaLabel || element.attributes?.['aria-label']) {
      const ariaLabel = element.ariaLabel || element.attributes['aria-label'];
      selectors.push(`[aria-label="${this.escapeAttribute(ariaLabel)}"]`);
    }

    // 5. name attribute (for form inputs)
    if (element.name) {
      selectors.push(`${element.tagName.toLowerCase()}[name="${element.name}"]`);
    }

    // 6. Placeholder (for inputs)
    if (element.placeholder) {
      selectors.push(`${element.tagName.toLowerCase()}[placeholder="${this.escapeAttribute(element.placeholder)}"]`);
    }

    // 7. Type attribute (for inputs)
    if (element.type && ['INPUT', 'BUTTON'].includes(element.tagName)) {
      selectors.push(`${element.tagName.toLowerCase()}[type="${element.type}"]`);
    }

    // 8. Role attribute
    if (element.role || element.attributes?.role) {
      const role = element.role || element.attributes.role;
      selectors.push(`[role="${role}"]`);
    }

    // 9. Class-based selectors (filter dynamic classes)
    if (element.className && typeof element.className === 'string') {
      const stableClasses = this.getStableClasses(element.className);

      if (stableClasses.length > 0) {
        // Single class selectors
        stableClasses.forEach(cls => {
          selectors.push(`${element.tagName.toLowerCase()}.${cls}`);
        });

        // Combined class selector
        if (stableClasses.length > 1) {
          selectors.push(`${element.tagName.toLowerCase()}.${stableClasses.join('.')}`);
        }
      }
    }

    // 10. Text-based selector (for buttons, links, labels)
    if (element.text && this.isTextBasedElement(element.tagName)) {
      const trimmedText = element.text.trim().substring(0, 50);
      if (trimmedText.length > 0) {
        // Note: This is a pseudo-selector, real implementation would use :has-text or similar
        selectors.push(`${element.tagName.toLowerCase()}:has-text("${this.escapeAttribute(trimmedText)}")`);
      }
    }

    // 11. Href attribute (for links)
    if (element.href && element.tagName === 'A') {
      try {
        const url = new URL(element.href);
        selectors.push(`a[href="${url.pathname}"]`);
      } catch (e) {
        selectors.push(`a[href="${element.href}"]`);
      }
    }

    // 12. Src attribute (for images, scripts, etc.)
    if (element.src) {
      try {
        const url = new URL(element.src);
        selectors.push(`${element.tagName.toLowerCase()}[src*="${url.pathname.split('/').pop()}"]`);
      } catch (e) {
        // Invalid URL, skip
      }
    }

    // 13. nth-child selector (less stable, use as fallback)
    if (element.position?.nthChild) {
      selectors.push(`${element.tagName.toLowerCase()}:nth-child(${element.position.nthChild})`);
    }

    // Remove duplicates while preserving order
    return [...new Set(selectors)];
  }

  /**
   * Generate XPath selectors
   */
  generateXPathSelectors(element) {
    const selectors = [];

    // 1. ID-based XPath
    if (element.id && !this.isDynamicId(element.id)) {
      selectors.push(`//*[@id="${element.id}"]`);
    }

    // 2. data-testid
    if (element.dataTestId || element.attributes?.['data-testid']) {
      const testId = element.dataTestId || element.attributes['data-testid'];
      selectors.push(`//*[@data-testid="${testId}"]`);
    }

    // 3. name attribute
    if (element.name) {
      selectors.push(`//${element.tagName.toLowerCase()}[@name="${element.name}"]`);
    }

    // 4. Text-based XPath
    if (element.text && this.isTextBasedElement(element.tagName)) {
      const trimmedText = element.text.trim().substring(0, 50);
      selectors.push(`//${element.tagName.toLowerCase()}[contains(text(), "${this.escapeAttribute(trimmedText)}")]`);
      selectors.push(`//${element.tagName.toLowerCase()}[text()="${this.escapeAttribute(trimmedText)}"]`);
    }

    // 5. aria-label
    if (element.ariaLabel || element.attributes?.['aria-label']) {
      const ariaLabel = element.ariaLabel || element.attributes['aria-label'];
      selectors.push(`//*[@aria-label="${this.escapeAttribute(ariaLabel)}"]`);
    }

    // 6. Class-based XPath
    if (element.className) {
      const stableClasses = this.getStableClasses(element.className);
      if (stableClasses.length > 0) {
        selectors.push(`//${element.tagName.toLowerCase()}[@class="${element.className}"]`);
      }
    }

    // 7. Absolute XPath (least stable, use as last resort)
    if (element.xpath) {
      selectors.push(element.xpath);
    }

    return [...new Set(selectors)];
  }

  /**
   * Generate Playwright-specific selectors
   */
  generatePlaywrightSelectors(element) {
    const selectors = [];

    // data-testid
    if (element.dataTestId || element.attributes?.['data-testid']) {
      const testId = element.dataTestId || element.attributes['data-testid'];
      selectors.push(`data-testid=${testId}`);
    }

    // Text selector
    if (element.text && this.isTextBasedElement(element.tagName)) {
      const trimmedText = element.text.trim().substring(0, 50);
      selectors.push(`text=${trimmedText}`);
    }

    // Role selector
    if (element.role || element.attributes?.role) {
      const role = element.role || element.attributes.role;
      const name = element.ariaLabel || element.text || '';
      if (name) {
        selectors.push(`role=${role}[name="${name}"]`);
      } else {
        selectors.push(`role=${role}`);
      }
    }

    // aria-label
    if (element.ariaLabel || element.attributes?.['aria-label']) {
      const ariaLabel = element.ariaLabel || element.attributes['aria-label'];
      selectors.push(`aria-label=${ariaLabel}`);
    }

    // Placeholder
    if (element.placeholder) {
      selectors.push(`placeholder=${element.placeholder}`);
    }

    return selectors;
  }

  /**
   * Generate Selenium-compatible selectors
   */
  generateSeleniumSelectors(element) {
    const selectors = [];

    if (element.id && !this.isDynamicId(element.id)) {
      selectors.push({ type: 'id', value: element.id });
    }

    if (element.name) {
      selectors.push({ type: 'name', value: element.name });
    }

    if (element.className) {
      const stableClasses = this.getStableClasses(element.className);
      if (stableClasses.length > 0) {
        selectors.push({ type: 'className', value: stableClasses[0] });
      }
    }

    if (element.text && this.isTextBasedElement(element.tagName)) {
      selectors.push({ type: 'linkText', value: element.text.trim() });
      selectors.push({ type: 'partialLinkText', value: element.text.trim().substring(0, 30) });
    }

    return selectors;
  }

  /**
   * Generate Cypress-specific selectors
   */
  generateCypressSelectors(element) {
    const selectors = [];

    // data-testid
    if (element.dataTestId || element.attributes?.['data-testid']) {
      const testId = element.dataTestId || element.attributes['data-testid'];
      selectors.push(`[data-testid="${testId}"]`);
    }

    // ID
    if (element.id && !this.isDynamicId(element.id)) {
      selectors.push(`#${this.escapeSelector(element.id)}`);
    }

    // Contains text
    if (element.text && this.isTextBasedElement(element.tagName)) {
      const trimmedText = element.text.trim().substring(0, 50);
      selectors.push({ type: 'contains', value: trimmedText });
    }

    return selectors;
  }

  /**
   * Calculate reliability score for each selector
   */
  calculateReliability(selectors, element) {
    const scores = {};

    selectors.css.forEach(selector => {
      let score = 0.5; // Base score

      // Scoring based on selector type
      if (selector.includes('data-testid')) {
        score = 0.95; // Highest reliability
      } else if (selector.includes('data-test')) {
        score = 0.93;
      } else if (selector.startsWith('#') && !this.isDynamicId(element.id)) {
        score = 0.90; // Stable ID
      } else if (selector.includes('aria-label')) {
        score = 0.85;
      } else if (selector.includes('[name=')) {
        score = 0.82;
      } else if (selector.includes('[role=')) {
        score = 0.78;
      } else if (selector.includes('[placeholder=')) {
        score = 0.75;
      } else if (selector.includes('.') && !selector.includes(':nth-child')) {
        score = 0.65; // Class-based
      } else if (selector.includes(':has-text')) {
        score = 0.70; // Text-based
      } else if (selector.includes(':nth-child')) {
        score = 0.40; // Position-based, fragile
      } else if (selector.includes('[href')) {
        score = 0.72;
      }

      // Penalty for complex selectors
      const complexity = selector.split(/[ >+~]/).length;
      if (complexity > 3) {
        score -= 0.1 * (complexity - 3);
      }

      scores[selector] = Math.max(0, Math.min(1, score));
    });

    return scores;
  }

  /**
   * Get the most recommended selector
   */
  getRecommendedSelector(cssSelectors, reliabilityScores) {
    if (cssSelectors.length === 0) return null;

    let bestSelector = cssSelectors[0];
    let bestScore = reliabilityScores[bestSelector] || 0;

    for (const selector of cssSelectors) {
      const score = reliabilityScores[selector] || 0;
      if (score > bestScore) {
        bestScore = score;
        bestSelector = selector;
      }
    }

    return bestSelector;
  }

  /**
   * Filter out stable classes from className string
   */
  getStableClasses(className) {
    if (!className || typeof className !== 'string') {
      return [];
    }

    return className
      .split(/\s+/)
      .filter(cls => cls && !this.isDynamicClass(cls))
      .slice(0, 3); // Limit to 3 most stable classes
  }

  /**
   * Check if class name is dynamically generated
   */
  isDynamicClass(className) {
    return this.dynamicPatterns.some(pattern => pattern.test(className));
  }

  /**
   * Check if ID is dynamically generated
   */
  isDynamicId(id) {
    return this.dynamicPatterns.some(pattern => pattern.test(id));
  }

  /**
   * Check if element type typically has meaningful text content
   */
  isTextBasedElement(tagName) {
    const textElements = ['A', 'BUTTON', 'LABEL', 'SPAN', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'TD', 'TH', 'LI'];
    return textElements.includes(tagName?.toUpperCase());
  }

  /**
   * Escape special characters in CSS selectors
   */
  escapeSelector(value) {
    if (!value) return '';
    return value.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');
  }

  /**
   * Escape special characters in attribute values
   */
  escapeAttribute(value) {
    if (!value) return '';
    return value.replace(/"/g, '\\"').replace(/'/g, "\\'");
  }
}

module.exports = SelectorEngine;
