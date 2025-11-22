# Automation Tester Framework

A comprehensive automation testing framework that captures user interactions, generates reusable test scripts, and provides detailed element inspection - all with a single-click interface for maximum efficiency.

## Features

- **Intelligent Recording System**: Capture clicks, typing, scrolling, hover, drag-drop, and more
- **One-Click Element Inspector**: Comprehensive element analysis with smart selectors
- **Advanced Test Generation**: Output to Playwright, Selenium, or Cypress formats
- **Multi-Browser Execution**: Cross-browser automation with Playwright
- **CI/CD Integration**: CLI tool for seamless pipeline integration
- **Real-time Analytics**: Web dashboard for test execution monitoring and reporting

## Architecture

### Components

1. **Browser Extension** (`extension/`)
   - Chrome/Firefox compatible (Manifest V3)
   - Real-time DOM event capture
   - Element property extraction with smart selectors

2. **Desktop Application** (`desktop-app/`)
   - Electron-based GUI for test management
   - Playwright/Puppeteer integration
   - SQLite database for test storage

3. **Web Dashboard** (`web-dashboard/`)
   - React frontend with real-time updates
   - Express.js API backend
   - WebSocket for live test monitoring

4. **CLI Tool** (`cli-tool/`)
   - Command-line interface for CI/CD
   - Jenkins, GitHub Actions, Azure DevOps integration
   - Batch test execution support

5. **Shared Libraries** (`shared/`)
   - Common utilities and selector algorithms
   - Test format templates
   - Cross-component utilities

## Installation

### Prerequisites

- Node.js 18+ and npm 9+
- Chrome or Firefox browser (for extension)
- Git

### Quick Start

```bash
# Clone the repository
git clone https://github.com/regispreetha/TheGreatAutomater.git
cd TheGreatAutomater

# Install all dependencies
npm run install:all

# Build all components
npm run build:all
```

### Component-Specific Installation

#### Browser Extension

```bash
cd extension
npm install
npm run build

# Load in Chrome:
# 1. Open chrome://extensions
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select the extension/dist folder
```

#### Desktop Application

```bash
cd desktop-app
npm install
npm run dev  # Development mode
npm run build  # Production build
```

#### Web Dashboard

```bash
# Frontend
cd web-dashboard/frontend
npm install
npm run dev

# Backend (in a new terminal)
cd web-dashboard/backend
npm install
npm run dev
```

#### CLI Tool

```bash
cd cli-tool
npm install
npm link  # Install globally
```

## Usage

### Recording a Test

**Using Browser Extension:**

1. Click the extension icon
2. Click "Start Recording"
3. Perform actions on the webpage
4. Click "Stop Recording"
5. Save the test with a name

**Using CLI:**

```bash
auto-test record --url "https://example.com" --name "my-test"
```

### Element Inspector

1. Enable "Inspector Mode" in the extension
2. Click any element on the page
3. View comprehensive element properties:
   - CSS selectors (ID, class, attribute)
   - XPath (absolute and relative)
   - Element properties (text, value, style)
   - Accessibility attributes
   - Stability scoring

### Playing Back Tests

**Using Desktop App:**

1. Open the desktop application
2. Select a test from the library
3. Click "Run Test"
4. View real-time execution and results

**Using CLI:**

```bash
# Single test
auto-test play --test "my-test" --browser chrome

# Batch execution
auto-test batch --folder ./tests --parallel 3

# Headless mode for CI/CD
auto-test play --test "my-test" --browser chrome --headless
```

### Generating Test Scripts

```bash
# Playwright format
auto-test generate --test "my-test" --format playwright --output ./tests/

# Selenium format
auto-test generate --test "my-test" --format selenium --output ./tests/

# Cypress format
auto-test generate --test "my-test" --format cypress --output ./tests/
```

### CI/CD Integration

**GitHub Actions Example:**

```yaml
name: Automated Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install -g automation-tester-cli
      - run: auto-test play --test "smoke-tests" --browser chrome --headless
      - run: auto-test report --format json --output ./results.json
```

**Jenkins Pipeline:**

```groovy
pipeline {
    agent any
    stages {
        stage('Run Tests') {
            steps {
                sh 'auto-test batch --folder ./tests --parallel 5'
            }
        }
        stage('Generate Report') {
            steps {
                sh 'auto-test report --format html --output ./reports/'
            }
        }
    }
}
```

## Advanced Features

### Smart Interaction Detection

- Debounced typing (avoids character-by-character recording)
- Smart click detection (ignores accidental clicks)
- Form validation capture
- Dynamic content loading awareness
- Network request correlation

### Intelligent Selectors

The framework uses a priority-based selector strategy:

1. **ID-based selectors** (highest priority, most stable)
2. **Semantic attributes** (aria-labels, data-testid)
3. **Stable class-based selectors** (avoiding dynamic classes)
4. **Text-content based selectors** (for buttons/links)
5. **Position-based selectors** (fallback)

Each selector is scored for reliability (0-1 scale).

### Test Data Parameterization

```javascript
// Generated test with data parameterization
test.describe('Login tests', () => {
  const testData = [
    { email: 'user1@example.com', password: 'pass1' },
    { email: 'user2@example.com', password: 'pass2' }
  ];

  testData.forEach(({ email, password }) => {
    test(`Login with ${email}`, async ({ page }) => {
      // Test implementation
    });
  });
});
```

### Visual Regression Testing

```bash
# Capture baseline screenshots
auto-test play --test "my-test" --capture-baseline

# Run with visual comparison
auto-test play --test "my-test" --visual-regression
```

## API Reference

### Extension API

```javascript
// window.automationTester is injected into pages
window.automationTester.startRecording();
window.automationTester.stopRecording();
window.automationTester.inspectElement(element);
window.automationTester.getRecordedSteps();
```

### CLI Commands

```bash
auto-test record [options]       # Record a new test
auto-test play [options]         # Play back a test
auto-test generate [options]     # Generate test script
auto-test batch [options]        # Run multiple tests
auto-test report [options]       # Generate test report
auto-test export [options]       # Export test data
auto-test import [options]       # Import test data
```

### Web Dashboard API

```
GET    /api/tests              # List all tests
POST   /api/tests              # Create new test
GET    /api/tests/:id          # Get test details
PUT    /api/tests/:id          # Update test
DELETE /api/tests/:id          # Delete test
POST   /api/tests/:id/run      # Execute test
GET    /api/executions         # List test executions
GET    /api/reports            # Get analytics reports
```

## Configuration

### Desktop App Config (`desktop-app/config.json`)

```json
{
  "defaultBrowser": "chrome",
  "headless": false,
  "screenshotOnError": true,
  "videoRecording": true,
  "timeout": 30000,
  "retryFailedTests": 2,
  "parallelExecutions": 3
}
```

### CLI Config (`~/.auto-test/config.json`)

```json
{
  "apiEndpoint": "http://localhost:3000",
  "outputFormat": "playwright",
  "defaultBrowser": "chrome",
  "headless": true,
  "ciMode": true
}
```

## Project Structure

```
automation-tester/
├── extension/              # Browser extension
│   ├── manifest.json
│   ├── content-scripts/    # DOM interaction and recording
│   ├── background/         # Storage and communication
│   └── popup/              # Extension UI
├── desktop-app/            # Electron desktop application
│   ├── main.js
│   └── src/
│       ├── components/     # React components
│       ├── automation/     # Test execution engine
│       └── database/       # SQLite models
├── web-dashboard/          # Web-based dashboard
│   ├── frontend/           # React SPA
│   └── backend/            # Express.js API
├── cli-tool/               # CLI for CI/CD
│   ├── commands/           # Command implementations
│   └── integrations/       # CI/CD platform integrations
└── shared/                 # Shared utilities
    ├── test-formats/       # Output templates
    ├── selectors/          # Selector algorithms
    └── utils/              # Common utilities
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Testing

```bash
# Run all tests
npm test

# Run tests for specific component
cd desktop-app && npm test
cd cli-tool && npm test
```

## License

MIT License - see LICENSE file for details

## Support

- Documentation: [docs/](docs/)
- Issues: [GitHub Issues](https://github.com/regispreetha/TheGreatAutomater/issues)
- Email: support@example.com

## Roadmap

- [ ] Mobile app testing support (iOS/Android)
- [ ] AI-powered test maintenance
- [ ] Visual AI for element detection
- [ ] Performance testing integration
- [ ] API testing capabilities
- [ ] Database validation features
- [ ] Cloud-based test execution
- [ ] Team collaboration features

## Acknowledgments

Built with:
- [Playwright](https://playwright.dev/)
- [Electron](https://www.electronjs.org/)
- [React](https://react.dev/)
- [Express.js](https://expressjs.com/)
