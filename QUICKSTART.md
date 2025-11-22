# Quick Start Guide

Get started with Automation Tester in 5 minutes!

## Installation

### Prerequisites

- Node.js 18+ and npm 9+
- Chrome or Firefox browser
- Git

### Install All Components

```bash
# Clone the repository
git clone https://github.com/regispreetha/TheGreatAutomater.git
cd TheGreatAutomater

# Install all dependencies
npm run install:all

# Build all components
npm run build:all
```

## Quick Setup

### 1. Browser Extension

```bash
cd extension

# Open Chrome
# Navigate to chrome://extensions
# Enable "Developer mode"
# Click "Load unpacked"
# Select the extension/ folder
```

### 2. CLI Tool

```bash
cd cli-tool
npm install
npm link  # Install globally
```

Test the CLI:
```bash
auto-test --help
```

### 3. Desktop Application

```bash
cd desktop-app
npm install
npm start
```

### 4. Web Dashboard

```bash
# Terminal 1 - Backend
cd web-dashboard/backend
npm install
npm run dev

# Terminal 2 - Frontend
cd web-dashboard/frontend
npm install
# Open frontend/index.html in your browser
# Or set up a local server with: python -m http.server 8080
```

## First Test Recording

### Using Browser Extension

1. Click the extension icon in your browser
2. Click "Start Recording"
3. Navigate to any website (e.g., https://example.com)
4. Perform some actions:
   - Click links
   - Fill out forms
   - Scroll the page
5. Click "Stop Recording"
6. Give your test a name
7. Click "Save Test"

### Using Element Inspector

1. Click the extension icon
2. Click "Start Inspector Mode"
3. Click any element on the page
4. View detailed element information:
   - CSS selectors
   - XPath
   - Element properties
   - Accessibility attributes
5. Press ESC or click "Stop Inspector" to exit

## Running Your First Test

### Using CLI

```bash
# Create a test directory
mkdir tests

# Save a test from the extension to tests/my-test.json

# Run the test
auto-test play --test tests/my-test.json --browser chrome

# Run in headless mode (for CI/CD)
auto-test play --test tests/my-test.json --browser chrome --headless
```

### Using Desktop App

1. Open the desktop application
2. Click "Import" and select your test file
3. Select the test from the sidebar
4. Click "Run Test"
5. Watch the test execute in real-time

## Generating Test Scripts

### Generate Playwright Script

```bash
auto-test generate --test tests/my-test.json --format playwright --output ./generated/my-test.spec.js
```

### Generate Selenium Script

```bash
auto-test generate --test tests/my-test.json --format selenium --output ./generated/my-test.test.js
```

### Generate Cypress Script

```bash
auto-test generate --test tests/my-test.json --format cypress --output ./generated/my-test.cy.js
```

## CI/CD Integration Example

### GitHub Actions

Create `.github/workflows/tests.yml`:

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

      - name: Install CLI
        run: |
          cd cli-tool
          npm install
          npm link

      - name: Run tests
        run: |
          auto-test play --test tests/smoke-test.json --browser chrome --headless

      - name: Generate report
        run: |
          auto-test report --format html --output ./reports
```

### Jenkins Pipeline

```groovy
pipeline {
    agent any
    stages {
        stage('Install') {
            steps {
                sh 'cd cli-tool && npm install && npm link'
            }
        }
        stage('Run Tests') {
            steps {
                sh 'auto-test batch --folder ./tests --parallel 3 --headless'
            }
        }
        stage('Report') {
            steps {
                sh 'auto-test report --format junit --output ./reports'
            }
        }
    }
}
```

## Web Dashboard

Access the web dashboard at `http://localhost:3000`

Features:
- View all tests
- Execute tests remotely
- Real-time test monitoring via WebSocket
- Test execution analytics
- Pass/fail rate tracking

## Common Commands

```bash
# Record a new test (opens browser with extension)
auto-test record --url https://example.com --name "My Test"

# Play a test
auto-test play --test my-test

# Generate Playwright script
auto-test generate --test my-test --format playwright

# Run all tests in a folder
auto-test batch --folder ./tests --parallel 3

# Generate HTML report
auto-test report --format html --output ./reports
```

## Tips & Tricks

### Better Selectors

When building your web application, add `data-testid` attributes:

```html
<button data-testid="submit-button">Submit</button>
<input data-testid="email-input" type="email" />
```

These generate the most reliable selectors.

### Debugging Failed Tests

```bash
# Run with screenshots on failure
auto-test play --test my-test --screenshot

# Run in headed mode to see what's happening
auto-test play --test my-test --headless=false
```

### Best Practices

1. **Use semantic test names**: "Login Flow" instead of "Test 1"
2. **Add data-testid attributes** to critical elements
3. **Keep tests focused**: One test per user flow
4. **Run tests in CI/CD**: Catch issues early
5. **Review generated selectors**: Ensure they're stable

## Troubleshooting

### Extension Not Loading

- Make sure Developer mode is enabled
- Check browser console for errors
- Reload the extension after changes

### CLI Command Not Found

```bash
cd cli-tool
npm link
```

### Test Failing

- Check element selectors are still valid
- Increase timeout: `--timeout 60000`
- Run in headed mode to debug
- Check if page structure changed

### Dashboard Not Connecting

- Ensure backend is running on port 3000
- Check CORS settings
- Verify API_URL in frontend code

## Next Steps

- Read the [full documentation](README.md)
- Explore [example tests](docs/examples/)
- Learn about [Page Object Model](docs/page-object-model.md)
- Set up [CI/CD integration](docs/ci-cd-integration.md)

## Getting Help

- GitHub Issues: https://github.com/regispreetha/TheGreatAutomater/issues
- Documentation: See README.md
- Examples: See docs/examples/

Happy Testing! 🎉
