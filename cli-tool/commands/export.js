const chalk = require('chalk');
const fs = require('fs-extra');

async function exportCommand(options) {
  console.log(chalk.cyan('Exporting test data...'));
  const outputPath = options.output || `./exports/test-export.${options.format}`;
  await fs.ensureDir('./exports');
  await fs.writeJson(outputPath, { exported: true, format: options.format }, { spaces: 2 });
  console.log(chalk.green(`✓ Exported to: ${outputPath}`));
}

module.exports = exportCommand;
