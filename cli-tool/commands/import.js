const chalk = require('chalk');
const fs = require('fs-extra');

async function importCommand(options) {
  console.log(chalk.cyan('Importing test data...'));

  if (!options.input || !await fs.pathExists(options.input)) {
    console.log(chalk.red('Error: Input file not found'));
    process.exit(1);
  }

  const data = await fs.readJson(options.input);
  console.log(chalk.green(`✓ Imported successfully from: ${options.input}`));
  console.log(chalk.gray(`  Format: ${options.format}`));
}

module.exports = importCommand;
