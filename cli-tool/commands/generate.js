/**
 * Generate Command
 * Generates test scripts from recorded tests
 */

const chalk = require('chalk');
const ora = require('ora');
const fs = require('fs-extra');
const path = require('path');
const { getGenerator } = require('../../shared');

async function generateCommand(options) {
  const spinner = ora('Generating test script...').start();

  try {
    // Load test data
    const testData = await loadTestData(options.test);

    if (!testData) {
      spinner.fail(chalk.red(`Test not found: ${options.test}`));
      process.exit(1);
    }

    // Get generator for specified format
    const generator = getGenerator(options.format);

    // Configure generator
    generator.options = {
      typescript: options.typescript,
      usePageObjectModel: options.pom,
      addComments: true,
      addAssertions: true
    };

    // Generate script
    const script = generator.generate(testData);

    // Determine output path
    const outputPath = options.output || generateOutputPath(testData.name, options.format);

    // Ensure output directory exists
    await fs.ensureDir(path.dirname(outputPath));

    // Write script to file
    await fs.writeFile(outputPath, script, 'utf8');

    spinner.succeed(chalk.green(`✓ Test script generated: ${outputPath}`));

    console.log(chalk.gray('\nGeneration Summary:'));
    console.log(chalk.gray(`  Format: ${options.format}`));
    console.log(chalk.gray(`  Steps: ${testData.steps.length}`));
    console.log(chalk.gray(`  Output: ${outputPath}`));

  } catch (error) {
    spinner.fail(chalk.red(`Error: ${error.message}`));
    process.exit(1);
  }
}

async function loadTestData(testPath) {
  const possiblePaths = [
    testPath,
    path.join('./tests', `${testPath}.json`),
    path.join('./tests', testPath),
    path.join(process.cwd(), testPath)
  ];

  for (const p of possiblePaths) {
    if (await fs.pathExists(p)) {
      return await fs.readJson(p);
    }
  }

  return null;
}

function generateOutputPath(testName, format) {
  const sanitizedName = testName.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const extension = format === 'playwright' ? 'spec.js' : 'test.js';
  return path.join('./generated-tests', `${sanitizedName}.${extension}`);
}

module.exports = generateCommand;
