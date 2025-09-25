# Code Quality Configuration

This document explains the code quality rules and tools configured for this project.

## 🔧 Configured Tools

### TypeScript Configuration

The project uses strict TypeScript configuration with enhanced rules for better code quality:

**Key Features:**
- **Strict Mode**: All strict checks enabled
- **Unused Variables Detection**: `noUnusedLocals` and `noUnusedParameters`
- **Dead Code Detection**: `allowUnreachableCode: false`, `noImplicitReturns`
- **Null Safety**: `strictNullChecks`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`
- **Type Safety**: `noImplicitAny`, `noImplicitOverride`, `strictPropertyInitialization`

### ESLint Configuration

Comprehensive ESLint rules for code quality, dead code detection, and best practices:

**Rule Categories:**
1. **TypeScript Rules** - Type safety and modern TypeScript patterns
2. **Unused Code Detection** - Automatic removal of unused imports/variables
3. **Code Complexity** - Limits on function length, complexity, and nesting
4. **Best Practices** - Consistent coding patterns and error prevention
5. **Performance** - Rules to avoid common performance pitfalls

## 🚨 Key Quality Checks

### Unused Variables & Dead Code
- ✅ **Unused imports**: Automatically detected and can be auto-fixed
- ✅ **Unused variables**: Error on unused local variables and parameters
- ✅ **Unreachable code**: TypeScript prevents unreachable code
- ✅ **Dead code elimination**: Unused exports and modules detection

### Code Complexity
- ✅ **Function length**: Max 50 lines per function
- ✅ **Cyclomatic complexity**: Max 15 complexity score
- ✅ **Nesting depth**: Max 4 levels of nesting
- ✅ **File length**: Max 500 lines per file

### Type Safety
- ✅ **Strict null checks**: Prevents null/undefined errors
- ✅ **No any types**: Warns on explicit `any` usage
- ✅ **No non-null assertions**: Prevents dangerous `!` operator
- ✅ **Optional chaining**: Enforces safe property access
- ✅ **Nullish coalescing**: Prefers `??` over `||` for null checks

### Code Style & Best Practices
- ✅ **Arrow functions**: Prefers arrow functions over function expressions
- ✅ **Template literals**: Prefers template strings over concatenation
- ✅ **Object shorthand**: Enforces object property shorthand
- ✅ **Const assertions**: Prefers `const` over `let` where possible
- ✅ **Consistent returns**: Functions must consistently return values
- ✅ **No magic numbers**: Numbers should be named constants

## 🎯 Usage

### Available Scripts

```bash
# Run all linting
npm run lint

# Auto-fix lint issues
npm run lint:fix

# Strict linting (no warnings allowed)
npm run lint:strict

# TypeScript type checking
npm run type-check

# Watch mode for type checking
npm run type-check:watch

# Complete quality check
npm run quality-check
```

### IDE Integration

The project includes VS Code settings for:
- ✅ Auto-fix on save
- ✅ Organize imports on save
- ✅ Remove unused imports on save
- ✅ Show unused variables/imports
- ✅ Type checking integration

### CI/CD Integration

GitHub Actions workflow runs:
- ✅ TypeScript type checking
- ✅ ESLint with strict mode (no warnings)
- ✅ Build verification
- ✅ Multiple Node.js versions testing

## 🔍 Common Issues & Solutions

### Unused Variables
**Problem**: `error TS6133: 'variable' is declared but its value is never read`

**Solution**:
- Remove the unused variable
- Prefix with underscore if intentionally unused: `_variable`
- Use the variable or mark as used

### Null Safety Issues
**Problem**: `error TS18048: 'value' is possibly 'undefined'`

**Solutions**:
```typescript
// ❌ Bad
const result = maybeUndefined.property

// ✅ Good - Optional chaining
const result = maybeUndefined?.property

// ✅ Good - Null check
if (maybeUndefined) {
  const result = maybeUndefined.property
}

// ✅ Good - Nullish coalescing
const result = maybeUndefined ?? defaultValue
```

### Function Too Complex
**Problem**: `Function has too many lines/complexity`

**Solutions**:
- Break into smaller functions
- Extract reusable logic
- Use early returns to reduce nesting
- Move complex logic to utility functions

### Magic Numbers
**Problem**: `No magic number: 42`

**Solutions**:
```typescript
// ❌ Bad
const timeout = 5000

// ✅ Good
const TIMEOUT_MS = 5000
const timeout = TIMEOUT_MS

// ✅ Good - Named constant
const ANIMATION_DURATION = 300
```

## 🛠️ Customization

### Disabling Rules

For exceptional cases, you can disable rules:

```typescript
// Disable for next line
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const data: any = unknownData

// Disable for entire file
/* eslint-disable @typescript-eslint/no-explicit-any */

// Disable TypeScript check
// @ts-ignore
```

### Adjusting Rule Severity

Edit `eslint.config.js` to change rule severity:
- `'error'` - Blocks build/CI
- `'warn'` - Shows warning
- `'off'` - Disables rule

## 📈 Benefits

This configuration provides:
1. **Fewer Bugs**: Catches issues before runtime
2. **Better Performance**: Eliminates dead code and inefficient patterns
3. **Maintainability**: Consistent code style and structure
4. **Developer Experience**: Auto-fixing and clear error messages
5. **Team Consistency**: Enforced coding standards across the team