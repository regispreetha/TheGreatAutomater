/**
 * Automation Tester - Element Inspector Module
 * Provides comprehensive element analysis and smart selector generation
 */

class ElementInspector {
  constructor() {
    this.isInspecting = false;
    this.hoveredElement = null;
    this.selectedElement = null;
    this.highlightOverlay = null;
    this.inspectorPanel = null;

    this.initializeMessageListener();
  }

  initializeMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.action) {
        case 'START_INSPECTOR':
          this.startInspecting();
          sendResponse({ success: true });
          break;
        case 'STOP_INSPECTOR':
          this.stopInspecting();
          sendResponse({ success: true });
          break;
        case 'GET_ELEMENT_INFO':
          sendResponse({ elementInfo: this.getSelectedElementInfo() });
          break;
      }
      return true;
    });
  }

  startInspecting() {
    this.isInspecting = true;
    this.createHighlightOverlay();
    this.createInspectorPanel();
    this.attachInspectorListeners();

    document.body.style.cursor = 'crosshair';
    console.log('[ElementInspector] Inspector mode activated');
  }

  stopInspecting() {
    this.isInspecting = false;
    this.detachInspectorListeners();
    this.removeHighlightOverlay();
    this.removeInspectorPanel();

    document.body.style.cursor = '';
    console.log('[ElementInspector] Inspector mode deactivated');
  }

  attachInspectorListeners() {
    document.addEventListener('mousemove', this.handleMouseMove, true);
    document.addEventListener('click', this.handleInspectorClick, true);
    document.addEventListener('keydown', this.handleKeyPress, true);
  }

  detachInspectorListeners() {
    document.removeEventListener('mousemove', this.handleMouseMove, true);
    document.removeEventListener('click', this.handleInspectorClick, true);
    document.removeEventListener('keydown', this.handleKeyPress, true);
  }

  handleMouseMove = (event) => {
    if (!this.isInspecting) return;

    event.preventDefault();
    event.stopPropagation();

    const element = event.target;

    // Ignore inspector overlay elements
    if (element.closest('.automation-inspector-overlay') ||
        element.closest('.automation-inspector-panel')) {
      return;
    }

    this.hoveredElement = element;
    this.highlightElement(element);
  }

  handleInspectorClick = (event) => {
    if (!this.isInspecting) return;

    event.preventDefault();
    event.stopPropagation();

    const element = event.target;

    // Ignore clicks on inspector UI
    if (element.closest('.automation-inspector-overlay') ||
        element.closest('.automation-inspector-panel')) {
      return;
    }

    this.selectElement(element);
  }

  handleKeyPress = (event) => {
    if (!this.isInspecting) return;

    // Press Escape to exit inspector mode
    if (event.key === 'Escape') {
      event.preventDefault();
      this.stopInspecting();
    }
  }

  createHighlightOverlay() {
    this.highlightOverlay = document.createElement('div');
    this.highlightOverlay.className = 'automation-inspector-overlay';
    this.highlightOverlay.style.cssText = `
      position: absolute;
      border: 2px solid #2196f3;
      background: rgba(33, 150, 243, 0.1);
      pointer-events: none;
      z-index: 999998;
      transition: all 0.1s ease;
    `;
    document.body.appendChild(this.highlightOverlay);
  }

  removeHighlightOverlay() {
    if (this.highlightOverlay) {
      this.highlightOverlay.remove();
      this.highlightOverlay = null;
    }
  }

  highlightElement(element) {
    if (!this.highlightOverlay) return;

    const rect = element.getBoundingClientRect();
    const scrollX = window.scrollX || window.pageXOffset;
    const scrollY = window.scrollY || window.pageYOffset;

    this.highlightOverlay.style.left = (rect.left + scrollX) + 'px';
    this.highlightOverlay.style.top = (rect.top + scrollY) + 'px';
    this.highlightOverlay.style.width = rect.width + 'px';
    this.highlightOverlay.style.height = rect.height + 'px';
  }

  createInspectorPanel() {
    this.inspectorPanel = document.createElement('div');
    this.inspectorPanel.className = 'automation-inspector-panel';
    this.inspectorPanel.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 400px;
      max-height: 600px;
      background: white;
      border: 1px solid #ddd;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      overflow: auto;
    `;

    this.inspectorPanel.innerHTML = `
      <div style="padding: 16px; border-bottom: 1px solid #eee; background: #f5f5f5; display: flex; justify-content: space-between; align-items: center;">
        <h3 style="margin: 0; font-size: 16px; font-weight: 600;">Element Inspector</h3>
        <button id="inspector-close" style="border: none; background: none; font-size: 20px; cursor: pointer; padding: 0; color: #666;">&times;</button>
      </div>
      <div id="inspector-content" style="padding: 16px; font-size: 13px;">
        <p style="color: #666; margin: 0;">Click on any element to inspect it</p>
      </div>
    `;

    document.body.appendChild(this.inspectorPanel);

    // Close button handler
    document.getElementById('inspector-close').addEventListener('click', () => {
      this.stopInspecting();
    });
  }

  removeInspectorPanel() {
    if (this.inspectorPanel) {
      this.inspectorPanel.remove();
      this.inspectorPanel = null;
    }
  }

  selectElement(element) {
    this.selectedElement = element;
    const elementInfo = this.analyzeElement(element);
    this.displayElementInfo(elementInfo);

    // Send to background for storage/further processing
    chrome.runtime.sendMessage({
      action: 'ELEMENT_INSPECTED',
      elementInfo: elementInfo
    });
  }

  analyzeElement(element) {
    const rect = element.getBoundingClientRect();
    const computedStyle = window.getComputedStyle(element);

    // Generate all possible selectors
    const selectors = this.generateSelectors(element);

    // Get element properties
    const properties = {
      basicProperties: {
        tagName: element.tagName,
        id: element.id || null,
        className: element.className || null,
        name: element.name || null,
        type: element.type || null,
        text: this.getElementText(element),
        value: element.value || null,
        href: element.href || null,
        src: element.src || null,
        alt: element.alt || null,
        title: element.title || null,
        placeholder: element.placeholder || null
      },

      selectors: selectors,

      attributes: this.getElementAttributes(element),

      accessibility: {
        ariaLabel: element.getAttribute('aria-label'),
        ariaLabelledby: element.getAttribute('aria-labelledby'),
        ariaDescribedby: element.getAttribute('aria-describedby'),
        role: element.getAttribute('role'),
        tabIndex: element.tabIndex,
        ariaHidden: element.getAttribute('aria-hidden'),
        ariaDisabled: element.getAttribute('aria-disabled')
      },

      position: {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        left: rect.left
      },

      styling: {
        display: computedStyle.display,
        visibility: computedStyle.visibility,
        opacity: computedStyle.opacity,
        color: computedStyle.color,
        backgroundColor: computedStyle.backgroundColor,
        fontSize: computedStyle.fontSize,
        fontFamily: computedStyle.fontFamily,
        fontWeight: computedStyle.fontWeight,
        textAlign: computedStyle.textAlign,
        border: computedStyle.border,
        padding: computedStyle.padding,
        margin: computedStyle.margin
      },

      state: {
        isVisible: this.isElementVisible(element),
        isEnabled: !element.disabled,
        isChecked: element.checked,
        isSelected: element.selected,
        isFocused: document.activeElement === element,
        hasChildren: element.children.length > 0,
        childCount: element.children.length
      },

      hierarchy: {
        parent: element.parentElement ? {
          tagName: element.parentElement.tagName,
          id: element.parentElement.id,
          className: element.parentElement.className
        } : null,
        children: Array.from(element.children).slice(0, 5).map(child => ({
          tagName: child.tagName,
          id: child.id,
          className: child.className,
          text: this.getElementText(child).substring(0, 50)
        })),
        siblings: this.getSiblings(element).slice(0, 5)
      },

      stability: this.assessSelectorStability(element, selectors)
    };

    return properties;
  }

  generateSelectors(element) {
    const selectors = {
      css: [],
      xpath: [],
      playwright: [],
      recommended: null
    };

    // CSS Selectors (in order of preference)

    // 1. ID selector
    if (element.id && !this.isDynamicId(element.id)) {
      selectors.css.push(`#${element.id}`);
      selectors.recommended = `#${element.id}`;
    }

    // 2. data-testid
    if (element.getAttribute('data-testid')) {
      const selector = `[data-testid="${element.getAttribute('data-testid')}"]`;
      selectors.css.push(selector);
      if (!selectors.recommended) {
        selectors.recommended = selector;
      }
    }

    // 3. aria-label
    if (element.getAttribute('aria-label')) {
      const selector = `[aria-label="${element.getAttribute('aria-label')}"]`;
      selectors.css.push(selector);
    }

    // 4. Name attribute
    if (element.name) {
      const selector = `${element.tagName.toLowerCase()}[name="${element.name}"]`;
      selectors.css.push(selector);
      if (!selectors.recommended && !this.isDynamicName(element.name)) {
        selectors.recommended = selector;
      }
    }

    // 5. Type attribute (for inputs)
    if (element.type) {
      selectors.css.push(`${element.tagName.toLowerCase()}[type="${element.type}"]`);
    }

    // 6. Class-based selectors
    if (element.className && typeof element.className === 'string') {
      const classes = element.className.split(' ')
        .filter(c => c && !this.isDynamicClass(c));

      if (classes.length > 0) {
        const classSelector = `${element.tagName.toLowerCase()}.${classes.join('.')}`;
        selectors.css.push(classSelector);
        if (!selectors.recommended) {
          selectors.recommended = classSelector;
        }
      }
    }

    // 7. Text-based selector (for buttons, links)
    const text = this.getElementText(element);
    if (text && ['A', 'BUTTON', 'SPAN', 'DIV'].includes(element.tagName)) {
      selectors.css.push(`${element.tagName.toLowerCase()}:contains("${text.substring(0, 30)}")`);
    }

    // 8. nth-child selector
    if (element.parentElement) {
      const index = Array.from(element.parentElement.children).indexOf(element) + 1;
      selectors.css.push(`${element.tagName.toLowerCase()}:nth-child(${index})`);
    }

    // XPath Selectors

    // 1. ID-based XPath
    if (element.id) {
      selectors.xpath.push(`//*[@id="${element.id}"]`);
    }

    // 2. Attribute-based XPath
    if (element.getAttribute('data-testid')) {
      selectors.xpath.push(`//*[@data-testid="${element.getAttribute('data-testid')}"]`);
    }

    if (element.name) {
      selectors.xpath.push(`//${element.tagName.toLowerCase()}[@name="${element.name}"]`);
    }

    // 3. Text-based XPath
    if (text) {
      selectors.xpath.push(`//${element.tagName.toLowerCase()}[contains(text(), "${text.substring(0, 30)}")]`);
    }

    // 4. Absolute XPath
    selectors.xpath.push(this.getAbsoluteXPath(element));

    // Playwright-specific selectors
    if (element.getAttribute('data-testid')) {
      selectors.playwright.push(`data-testid=${element.getAttribute('data-testid')}`);
    }

    if (text && ['A', 'BUTTON'].includes(element.tagName)) {
      selectors.playwright.push(`text=${text.substring(0, 30)}`);
    }

    if (element.getAttribute('aria-label')) {
      selectors.playwright.push(`aria-label=${element.getAttribute('aria-label')}`);
    }

    if (element.getAttribute('role')) {
      selectors.playwright.push(`role=${element.getAttribute('role')}`);
    }

    // Set default recommended if not set
    if (!selectors.recommended && selectors.css.length > 0) {
      selectors.recommended = selectors.css[0];
    }

    return selectors;
  }

  getAbsoluteXPath(element) {
    if (element === document.body) {
      return '/html/body';
    }

    let path = '';
    let current = element;

    while (current && current !== document.body) {
      let index = 1;
      let sibling = current.previousSibling;

      while (sibling) {
        if (sibling.nodeType === 1 && sibling.tagName === current.tagName) {
          index++;
        }
        sibling = sibling.previousSibling;
      }

      const tagName = current.tagName.toLowerCase();
      path = `/${tagName}[${index}]${path}`;
      current = current.parentElement;
    }

    return '/html/body' + path;
  }

  assessSelectorStability(element, selectors) {
    const scores = {};

    // Score each selector based on stability factors
    selectors.css.forEach(selector => {
      let score = 0;

      if (selector.startsWith('#')) {
        score = 0.95; // ID selectors are most stable
      } else if (selector.includes('data-testid')) {
        score = 0.90; // Test IDs are very stable
      } else if (selector.includes('aria-label')) {
        score = 0.85; // Accessibility attributes are stable
      } else if (selector.includes('[name=')) {
        score = 0.80; // Name attributes are fairly stable
      } else if (selector.includes('.')) {
        score = 0.60; // Class-based selectors are less stable
      } else if (selector.includes(':nth-child')) {
        score = 0.40; // Position-based selectors are fragile
      } else {
        score = 0.50; // Default score
      }

      scores[selector] = score;
    });

    // Find the best selector
    const bestSelector = Object.keys(scores).reduce((a, b) =>
      scores[a] > scores[b] ? a : b
    );

    return {
      scores: scores,
      recommendedSelector: bestSelector,
      reliability: scores[bestSelector],
      alternativeSelectors: Object.keys(scores)
        .filter(s => s !== bestSelector && scores[s] >= 0.70)
        .sort((a, b) => scores[b] - scores[a])
    };
  }

  isDynamicId(id) {
    // Check if ID looks dynamically generated
    const dynamicPatterns = [
      /^\d+$/,
      /^[a-f0-9]{8,}$/i,
      /^react-/,
      /^ember/,
      /^vue-/
    ];

    return dynamicPatterns.some(pattern => pattern.test(id));
  }

  isDynamicName(name) {
    return /^\d+$/.test(name);
  }

  isDynamicClass(className) {
    const dynamicPatterns = [
      /^\d+$/,
      /^[a-f0-9]{8,}$/i,
      /^css-/,
      /^makeStyles-/,
      /active|focus|hover|selected/i
    ];

    return dynamicPatterns.some(pattern => pattern.test(className));
  }

  getElementText(element) {
    const text = element.innerText || element.textContent || '';
    return text.trim();
  }

  getElementAttributes(element) {
    const attrs = {};
    for (let i = 0; i < element.attributes.length; i++) {
      const attr = element.attributes[i];
      attrs[attr.name] = attr.value;
    }
    return attrs;
  }

  isElementVisible(element) {
    const style = window.getComputedStyle(element);
    return style.display !== 'none' &&
           style.visibility !== 'hidden' &&
           style.opacity !== '0' &&
           element.offsetWidth > 0 &&
           element.offsetHeight > 0;
  }

  getSiblings(element) {
    if (!element.parentElement) return [];

    return Array.from(element.parentElement.children)
      .filter(child => child !== element)
      .map(sibling => ({
        tagName: sibling.tagName,
        id: sibling.id,
        className: sibling.className,
        text: this.getElementText(sibling).substring(0, 30)
      }));
  }

  displayElementInfo(elementInfo) {
    if (!this.inspectorPanel) return;

    const content = document.getElementById('inspector-content');
    if (!content) return;

    content.innerHTML = `
      <div style="font-size: 13px;">
        ${this.renderSection('Basic Properties', this.renderBasicProperties(elementInfo.basicProperties))}
        ${this.renderSection('Recommended Selector', this.renderRecommendedSelector(elementInfo.stability))}
        ${this.renderSection('CSS Selectors', this.renderSelectorList(elementInfo.selectors.css))}
        ${this.renderSection('XPath Selectors', this.renderSelectorList(elementInfo.selectors.xpath))}
        ${this.renderSection('Playwright Selectors', this.renderSelectorList(elementInfo.selectors.playwright))}
        ${this.renderSection('Attributes', this.renderKeyValue(elementInfo.attributes))}
        ${this.renderSection('Accessibility', this.renderKeyValue(elementInfo.accessibility))}
        ${this.renderSection('Position', this.renderKeyValue(elementInfo.position))}
        ${this.renderSection('State', this.renderKeyValue(elementInfo.state))}
      </div>
    `;
  }

  renderSection(title, content) {
    return `
      <div style="margin-bottom: 16px;">
        <h4 style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600; color: #333;">${title}</h4>
        ${content}
      </div>
    `;
  }

  renderBasicProperties(props) {
    return `
      <div style="background: #f9f9f9; padding: 8px; border-radius: 4px; font-family: monospace; font-size: 12px;">
        <div><strong>Tag:</strong> ${props.tagName}</div>
        ${props.id ? `<div><strong>ID:</strong> ${props.id}</div>` : ''}
        ${props.className ? `<div><strong>Class:</strong> ${props.className}</div>` : ''}
        ${props.text ? `<div><strong>Text:</strong> ${props.text}</div>` : ''}
        ${props.value !== null ? `<div><strong>Value:</strong> ${props.value}</div>` : ''}
      </div>
    `;
  }

  renderRecommendedSelector(stability) {
    const reliability = (stability.reliability * 100).toFixed(0);
    const color = reliability >= 80 ? '#4caf50' : reliability >= 60 ? '#ff9800' : '#f44336';

    return `
      <div style="background: #e3f2fd; padding: 8px; border-radius: 4px; border-left: 3px solid ${color};">
        <div style="font-family: monospace; font-size: 12px; margin-bottom: 4px;">
          ${stability.recommendedSelector}
        </div>
        <div style="font-size: 11px; color: #666;">
          Reliability: <strong style="color: ${color};">${reliability}%</strong>
        </div>
      </div>
    `;
  }

  renderSelectorList(selectors) {
    if (!selectors || selectors.length === 0) {
      return '<div style="color: #999; font-size: 12px;">None available</div>';
    }

    return `
      <div style="max-height: 150px; overflow-y: auto;">
        ${selectors.map(selector => `
          <div style="background: #f5f5f5; padding: 6px; margin-bottom: 4px; border-radius: 3px; font-family: monospace; font-size: 11px; cursor: pointer; word-break: break-all;"
               onclick="navigator.clipboard.writeText('${selector.replace(/'/g, "\\'")}'); this.style.background='#c8e6c9'; setTimeout(() => this.style.background='#f5f5f5', 500);"
               title="Click to copy">
            ${selector}
          </div>
        `).join('')}
      </div>
    `;
  }

  renderKeyValue(obj) {
    const entries = Object.entries(obj).filter(([k, v]) => v !== null && v !== undefined && v !== '');

    if (entries.length === 0) {
      return '<div style="color: #999; font-size: 12px;">None</div>';
    }

    return `
      <div style="font-size: 12px;">
        ${entries.map(([key, value]) => `
          <div style="padding: 4px 0; border-bottom: 1px solid #eee;">
            <strong>${key}:</strong> ${typeof value === 'object' ? JSON.stringify(value) : value}
          </div>
        `).join('')}
      </div>
    `;
  }

  getSelectedElementInfo() {
    return this.selectedElement ? this.analyzeElement(this.selectedElement) : null;
  }
}

// Initialize inspector
const inspector = new ElementInspector();

// Expose to window for debugging
window.automationInspector = inspector;
