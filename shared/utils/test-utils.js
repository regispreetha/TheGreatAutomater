/**
 * Common utility functions for test automation
 */

/**
 * Generate unique test ID
 */
function generateTestId() {
  return `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Format timestamp to readable date
 */
function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  return date.toISOString();
}

/**
 * Calculate test duration in milliseconds
 */
function calculateDuration(startTime, endTime) {
  return endTime - startTime;
}

/**
 * Format duration to human readable format
 */
function formatDuration(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
}

/**
 * Validate test data structure
 */
function validateTestData(testData) {
  const errors = [];

  if (!testData.name) {
    errors.push('Test name is required');
  }

  if (!testData.steps || !Array.isArray(testData.steps)) {
    errors.push('Test steps must be an array');
  }

  if (testData.steps && testData.steps.length === 0) {
    errors.push('Test must have at least one step');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Sanitize filename
 */
function sanitizeFilename(filename) {
  return filename
    .replace(/[^a-z0-9]/gi, '_')
    .toLowerCase()
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Extract domain from URL
 */
function extractDomain(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname;
  } catch (e) {
    return null;
  }
}

/**
 * Group steps by type
 */
function groupStepsByType(steps) {
  const grouped = {};

  steps.forEach(step => {
    if (!grouped[step.type]) {
      grouped[step.type] = [];
    }
    grouped[step.type].push(step);
  });

  return grouped;
}

/**
 * Calculate test complexity score
 */
function calculateComplexity(steps) {
  const weights = {
    navigate: 1,
    click: 1,
    input: 1,
    keypress: 1,
    submit: 2,
    scroll: 1,
    hover: 1,
    drag: 3,
    wait: 1
  };

  let score = 0;
  steps.forEach(step => {
    score += weights[step.type] || 1;
  });

  return {
    score,
    level: score < 10 ? 'simple' : score < 30 ? 'medium' : 'complex'
  };
}

/**
 * Find duplicate selectors in steps
 */
function findDuplicateSelectors(steps) {
  const selectorMap = new Map();
  const duplicates = [];

  steps.forEach((step, index) => {
    if (step.element?.cssSelector) {
      const selector = step.element.cssSelector;

      if (selectorMap.has(selector)) {
        duplicates.push({
          selector,
          occurrences: [selectorMap.get(selector), index]
        });
      } else {
        selectorMap.set(selector, index);
      }
    }
  });

  return duplicates;
}

/**
 * Merge test data
 */
function mergeTests(test1, test2) {
  return {
    name: `${test1.name} + ${test2.name}`,
    steps: [...test1.steps, ...test2.steps],
    metadata: {
      ...test1.metadata,
      ...test2.metadata,
      stepCount: test1.steps.length + test2.steps.length
    }
  };
}

module.exports = {
  generateTestId,
  formatTimestamp,
  calculateDuration,
  formatDuration,
  validateTestData,
  sanitizeFilename,
  extractDomain,
  groupStepsByType,
  calculateComplexity,
  findDuplicateSelectors,
  mergeTests
};
