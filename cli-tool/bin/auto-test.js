#!/usr/bin/env node

/**
 * Automation Tester CLI
 * Command-line interface for test recording, playback, and generation
 */

const { Command } = require('commander');
const chalk = require('chalk');
const packageJson = require('../package.json');

const recordCommand = require('../commands/record');
const playCommand = require('../commands/play');
const generateCommand = require('../commands/generate');
const batchCommand = require('../commands/batch');
const reportCommand = require('../commands/report');
const exportCommand = require('../commands/export');
const importCommand = require('../commands/import');

const program = new Command();

// CLI Configuration
program
  .name('auto-test')
  .description('Automation Testing Framework CLI - Record, play, and generate test scripts')
  .version(packageJson.version);

// Record command
program
  .command('record')
  .description('Record a new test by capturing user interactions')
  .option('-u, --url <url>', 'URL to navigate to')
  .option('-n, --name <name>', 'Test name')
  .option('-b, --browser <browser>', 'Browser to use (chrome, firefox, safari)', 'chrome')
  .option('-o, --output <path>', 'Output directory for recorded test', './tests')
  .option('--headless', 'Run in headless mode', false)
  .action(recordCommand);

// Play command
program
  .command('play')
  .description('Play back a recorded test')
  .option('-t, --test <test>', 'Test name or path to test file')
  .option('-b, --browser <browser>', 'Browser to use (chrome, firefox, safari)', 'chrome')
  .option('--headless', 'Run in headless mode', true)
  .option('--video', 'Record video of test execution', false)
  .option('--screenshot', 'Take screenshots on failure', true)
  .option('--timeout <ms>', 'Test timeout in milliseconds', '30000')
  .action(playCommand);

// Generate command
program
  .command('generate')
  .description('Generate test script from recorded test')
  .option('-t, --test <test>', 'Test name or path to test file')
  .option('-f, --format <format>', 'Output format (playwright, selenium, cypress)', 'playwright')
  .option('-o, --output <path>', 'Output file path')
  .option('--typescript', 'Generate TypeScript code', false)
  .option('--pom', 'Use Page Object Model pattern', false)
  .action(generateCommand);

// Batch command
program
  .command('batch')
  .description('Run multiple tests in batch')
  .option('-d, --folder <folder>', 'Folder containing tests', './tests')
  .option('-p, --parallel <count>', 'Number of parallel executions', '1')
  .option('-b, --browser <browser>', 'Browser to use', 'chrome')
  .option('--headless', 'Run in headless mode', true)
  .option('--bail', 'Stop on first failure', false)
  .action(batchCommand);

// Report command
program
  .command('report')
  .description('Generate test execution report')
  .option('-f, --format <format>', 'Report format (html, json, junit)', 'html')
  .option('-o, --output <path>', 'Output file path', './reports')
  .option('-i, --input <path>', 'Input test results directory', './test-results')
  .action(reportCommand);

// Export command
program
  .command('export')
  .description('Export test data')
  .option('-t, --test <test>', 'Test name or "all"')
  .option('-f, --format <format>', 'Export format (json, yaml)', 'json')
  .option('-o, --output <path>', 'Output file path')
  .action(exportCommand);

// Import command
program
  .command('import')
  .description('Import test data')
  .option('-i, --input <path>', 'Input file path')
  .option('-f, --format <format>', 'Input format (json, yaml)', 'json')
  .action(importCommand);

// Error handling
program.configureOutput({
  writeErr: (str) => process.stderr.write(chalk.red(str))
});

// Show help if no command provided
if (process.argv.length === 2) {
  program.help();
}

// Parse commands
program.parse(process.argv);
