# Contributing to Automation Tester

Thank you for your interest in contributing! This document provides guidelines for contributing to the Automation Tester project.

## Code of Conduct

- Be respectful and inclusive
- Welcome newcomers
- Focus on constructive feedback
- Collaborate openly

## How to Contribute

### Reporting Bugs

1. Check if the bug has already been reported in Issues
2. Create a new issue with:
   - Clear, descriptive title
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots if applicable
   - Environment details (OS, browser, Node version)

### Suggesting Features

1. Check existing issues for similar requests
2. Create a new issue labeled "enhancement"
3. Describe the feature and its use case
4. Explain why it would be valuable

### Submitting Code

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes
4. Write or update tests
5. Ensure all tests pass
6. Commit with clear messages
7. Push to your fork
8. Open a Pull Request

## Development Setup

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/TheGreatAutomater.git
cd TheGreatAutomater

# Install dependencies
npm run install:all

# Build all components
npm run build:all
```

## Project Structure

```
automation-tester/
├── extension/          # Browser extension
├── desktop-app/        # Electron desktop app
├── web-dashboard/      # Web-based dashboard
├── cli-tool/           # CLI for CI/CD
└── shared/             # Shared utilities
```

## Coding Standards

### JavaScript/Node.js

- Use ES6+ features
- Follow Airbnb style guide
- Use meaningful variable names
- Add JSDoc comments for public functions
- Keep functions small and focused

### Code Example

```javascript
/**
 * Generate test script from recorded steps
 * @param {Object} testData - Test data including steps
 * @param {string} format - Output format (playwright, selenium, cypress)
 * @returns {string} Generated test script
 */
function generateTestScript(testData, format) {
  // Implementation
}
```

### Testing

- Write tests for new features
- Maintain test coverage
- Use descriptive test names

```javascript
describe('SelectorEngine', () => {
  it('should generate stable CSS selectors', () => {
    const element = { id: 'submit-btn' };
    const selector = engine.generateSelector(element);
    expect(selector).toBe('#submit-btn');
  });
});
```

### Commit Messages

Follow conventional commits:

- `feat: Add new feature`
- `fix: Fix bug`
- `docs: Update documentation`
- `test: Add tests`
- `refactor: Refactor code`
- `chore: Update dependencies`

## Pull Request Process

1. Update README.md if needed
2. Add tests for new functionality
3. Ensure all tests pass: `npm test`
4. Update CHANGELOG.md
5. Request review from maintainers

## Release Process

1. Update version in package.json files
2. Update CHANGELOG.md
3. Create release tag: `git tag v1.0.0`
4. Push tag: `git push origin v1.0.0`
5. Create GitHub release with notes

## Areas for Contribution

### High Priority

- AI-powered selector optimization
- Mobile app testing support
- Visual regression testing
- Performance testing integration
- Additional test framework support

### Good First Issues

- Documentation improvements
- Example test suites
- Bug fixes
- UI/UX enhancements
- Additional CI/CD platform integrations

### Advanced Features

- Distributed test execution
- Cloud-based test runners
- Machine learning for flaky test detection
- Custom assertion library
- Advanced reporting features

## Questions?

- Open a discussion in GitHub Discussions
- Join our community chat
- Email: support@automationtester.dev

Thank you for contributing! 🙏
