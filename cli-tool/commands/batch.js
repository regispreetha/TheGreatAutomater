/**
 * Batch Command
 * Run multiple tests in batch mode
 */

const chalk = require('chalk');
const ora = require('ora');
const fs = require('fs-extra');
const path = require('path');
const playCommand = require('./play');

async function batchCommand(options) {
  const spinner = ora('Loading tests...').start();

  try {
    // Find all test files in folder
    const testFiles = await findTestFiles(options.folder);

    if (testFiles.length === 0) {
      spinner.fail(chalk.red(`No tests found in ${options.folder}`));
      process.exit(1);
    }

    spinner.succeed(chalk.green(`Found ${testFiles.length} tests`));

    const parallel = parseInt(options.parallel) || 1;
    const results = [];
    let passed = 0;
    let failed = 0;

    console.log(chalk.cyan(`\nRunning ${testFiles.length} tests with parallelism ${parallel}...\n`));

    // Run tests in batches
    for (let i = 0; i < testFiles.length; i += parallel) {
      const batch = testFiles.slice(i, i + parallel);

      await Promise.all(batch.map(async (testFile) => {
        try {
          await playCommand({
            test: testFile,
            browser: options.browser,
            headless: options.headless,
            screenshot: true,
            timeout: '30000'
          });

          passed++;
          results.push({ test: testFile, status: 'passed' });
        } catch (error) {
          failed++;
          results.push({ test: testFile, status: 'failed', error: error.message });

          if (options.bail) {
            throw error;
          }
        }
      }));
    }

    // Print summary
    console.log(chalk.cyan('\n' + '='.repeat(50)));
    console.log(chalk.cyan('Batch Test Results'));
    console.log(chalk.cyan('='.repeat(50)));
    console.log(chalk.green(`✓ Passed: ${passed}`));
    console.log(chalk.red(`✗ Failed: ${failed}`));
    console.log(chalk.gray(`  Total: ${testFiles.length}`));

    if (failed > 0) {
      process.exit(1);
    }

  } catch (error) {
    spinner.fail(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }
}

async function findTestFiles(folder) {
  const files = await fs.readdir(folder);
  return files
    .filter(file => file.endsWith('.json'))
    .map(file => path.join(folder, file));
}

module.exports = batchCommand;
