/**
 * Record Command
 * Records user interactions (requires browser extension integration)
 */

const chalk = require('chalk');

async function recordCommand(options) {
  console.log(chalk.yellow('\nNote: Recording requires the browser extension to be installed.'));
  console.log(chalk.gray('Please use the browser extension to record tests.'));
  console.log(chalk.gray('The extension will save recorded tests to the specified output directory.'));
  console.log(chalk.gray(`\nOutput directory: ${options.output}`));
}

module.exports = recordCommand;
