# Contributing to JIT Tool Synthesis

Contributions are welcome! Please follow these guidelines.

## Development Setup

```bash
git clone https://github.com/EyeSeeThru/jit-tool-synthesis.git
cd jit-tool-synthesis
npm install
npm test
```

## Running Demos

```bash
npm run demo        # Basic demo
npm run demo:complex # Complex multi-tool scenario
npm run visual-demo # Generate HTML visual demo
npm run cli         # CLI interface
```

## Adding New Features

1. Create a new file in `src/` (e.g., `src/MyNewFeature.ts`)
2. Add unit tests in `src/MyNewFeature.test.ts`
3. Export the feature from `src/index.ts`
4. Update README.md with documentation
5. Update CHANGELOG.md with your changes

## Testing

```bash
npm test              # Run all tests
npm run test:coverage # Generate coverage report
```

## Code Style

- Use TypeScript with strict mode
- Add JSDoc comments for public APIs
- Include unit tests for new features
- Keep tests focused and descriptive

## Commit Messages

Use conventional commit format:
- `feat: add new feature`
- `fix: resolve bug`
- `docs: update documentation`
- `test: add unit tests`
