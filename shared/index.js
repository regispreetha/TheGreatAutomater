/**
 * Shared Utilities Index
 * Exports all shared modules for use across the automation testing framework
 */

const SelectorEngine = require('./selectors/selector-engine');
const PlaywrightGenerator = require('./test-formats/playwright-generator');
const SeleniumGenerator = require('./test-formats/selenium-generator');
const CypressGenerator = require('./test-formats/cypress-generator');
const testUtils = require('./utils/test-utils');

module.exports = {
  // Selector Engine
  SelectorEngine,

  // Test Generators
  PlaywrightGenerator,
  SeleniumGenerator,
  CypressGenerator,

  // Utilities
  ...testUtils,

  // Factory function for getting the right generator
  getGenerator(format) {
    const generators = {
      playwright: PlaywrightGenerator,
      selenium: SeleniumGenerator,
      cypress: CypressGenerator
    };

    const Generator = generators[format.toLowerCase()];
    if (!Generator) {
      throw new Error(`Unknown test format: ${format}`);
    }

    return new Generator();
  }
};
