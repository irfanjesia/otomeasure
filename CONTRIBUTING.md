# Contributing to OtoMeasure

This document defines the development workflow and coding conventions used in OtoMeasure. These conventions aim to maintain a consistent, readable, and maintainable codebase.

## 1. Development Principles

- Prioritize correctness, readability, and maintainability.
- Keep changes focused and independently reviewable.
- Prefer existing components and utilities over duplicated implementations.
- Avoid unnecessary abstractions and dependencies.
- Preserve examination data integrity and patient privacy.
- Do not change measurement behavior as part of formatting or organizational refactoring.

## 2. Project Structure

Organize application code by feature.

- `src/components/`: Shared and reusable components.
- `src/features/`: Feature-specific components, hooks, constants, utilities, and types.

Keep implementation details within their owning feature unless they are genuinely shared.

## 3. Naming Conventions

| Category                | Convention             | Example                       |
| ----------------------- | ---------------------- | ----------------------------- |
| Files and directories   | kebab-case             | `examination-summary.tsx`     |
| React components        | PascalCase             | `ExaminationSummary`          |
| Types and interfaces    | PascalCase             | `ExaminationInformation`      |
| Variables and functions | camelCase              | `activeTool`                  |
| Static constants        | UPPER_SNAKE_CASE       | `DEFAULT_DRAWING_TOOL`        |
| Custom hooks            | use prefix             | `useAnnotations`              |
| Event handlers          | handle prefix          | `handleExport`                |
| Callback props          | on prefix              | `onExport`                    |
| Boolean values          | Descriptive predicates | `isLoading`, `hasAnnotations` |
| Refs                    | Ref suffix             | `canvasRef`                   |
| Test files              | .test.ts or .test.tsx  | `measurement.test.ts`         |

Use descriptive names and avoid unnecessary abbreviations.

## 4. Import Organization

Organize imports into the following groups:

1. External libraries.
2. Shared components, constants, hooks, and utilities.
3. Cross-feature components, constants, hooks, and utilities.
4. Cross-feature types.
5. Local constants, hooks, and utilities.
6. Local types.
7. Local components.

Separate each group with one blank line.

```tsx
import { useRef, useState } from 'react'
import { ArrowLeft, Download } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

import { AudiometrySummary } from '@/features/audiometry/components/audiometry-summary'
import { createExaminationExportData } from '@/features/export/utils/export-data'

import type { Annotation } from '@/features/annotation/types/annotation'
import type { MeasurementResult } from '@/features/annotation/types/measurement'

import { validateExaminationInformation } from '../utils/examination-information'

import type { ExaminationInformation } from '../types/examination'

import { ExaminationProgress } from './examination-progress'
import { OtoscopySummary } from './otoscopy-summary'
```

- Use `import type` for type-only imports.
- Use the `@/` alias for shared modules and cross-feature imports.
- Group the `cn` dependency with shared UI utilities as a project-specific exception.
- Use relative imports within the same feature.
- Sort imports alphabetically by module path within each group, with React first among external libraries.
- Sort named imports alphabetically.
- Preserve the execution order of side-effect imports.
- Avoid unused imports and unnecessary barrel files.

## 5. File Organization

Use the following default declaration order:

1. Imports.
2. File-specific constants.
3. Types and interfaces.
4. Private helper functions.
5. Private components.
6. Main exported component or function.

Omit sections that are not needed. Adjust declaration order when required by initialization dependencies or tooling.

## 6. React Component Organization

Use the following default order inside React components:

1. State hooks.
2. Refs.
3. Custom hooks and context.
4. Derived and memoized values.
5. Event handlers and callbacks.
6. Effects.
7. Conditional returns.
8. Main JSX return.

```tsx
const [activeTool, setActiveTool] = useState<DrawingTool>(DEFAULT_DRAWING_TOOL)
const [activeTarget, setActiveTarget] = useState<AnnotationTarget>(DEFAULT_ANNOTATION_TARGET)

const canvasRef = useRef<HTMLDivElement>(null)
const buttonRef = useRef<HTMLButtonElement>(null)

const annotationState = useAnnotations()
const viewport = useViewport()

const annotations = annotationState.annotations
const hasAnnotations = annotations.length > 0
```

- Group related state declarations.
- Group related refs.
- Group related custom hooks.
- Group related derived values.
- Separate unrelated logical groups with one blank line.
- Separate individual function declarations with one blank line.
- Always follow the Rules of Hooks.
- Preserve dependency and execution order when organizing declarations.
- Do not automatically reorder hooks in ways that could change behavior.
- Avoid unnecessary state, effects, and memoization.
- Use the declaration grouping script to automatically group consecutive hook declarations of the same category.
- Review derived value grouping manually because logical relationships cannot always be inferred automatically.

## 7. TypeScript

- Use interfaces for object structures and component props.
- Use type aliases for unions, intersections, and other composed types.
- Prefer explicit types for public utility contracts and complex state.
- Allow TypeScript to infer straightforward local values.
- Avoid unnecessary `any`, type assertions, and non-null assertions.
- Prefer discriminated unions for distinct application states.
- Use descriptive names for domain-specific types.
- Keep feature-specific types within their owning feature.

## 8. Functions and Exports

Prefer named exports and function declarations for components, hooks, and named utilities.

```tsx
export function ExaminationSummary(props: ExaminationSummaryProps) {
  // Component implementation
}
```

Use arrow functions for inline callbacks, array transformations, and short anonymous functions.

Retain default exports where required by tooling or established entry-point conventions.

Keep functions focused on a single responsibility. Extract reusable logic when it improves clarity or eliminates meaningful duplication.

## 9. JSX

Use the following default prop order:

1. Identity and references: `key`, `ref`, and `id`.
2. Component configuration.
3. Styling.
4. Values and state.
5. Event handlers.
6. Accessibility attributes.

```tsx
<Button
  ref={exportButtonRef}
  variant="outline"
  size="sm"
  className="w-full"
  disabled={isExportDisabled}
  onClick={handleExport}
  aria-haspopup="dialog"
>
  Export
</Button>
```

- Preserve prop spread order when it affects behavior.
- Use semantic HTML elements.
- Provide accessible labels for icon-only controls.
- Prefer existing shared UI components.
- Avoid excessive conditional nesting.
- Extract complex JSX when it improves readability.

## 10. Formatting

Use the project's Prettier configuration as the source of truth for formatting.

- Two-space indentation.
- Single quotes in TypeScript and JavaScript.
- Double quotes in JSX attributes.
- No semicolons.
- Trailing commas where supported.
- Print width of 100 characters.
- LF line endings.
- One blank line between logical declaration groups.

Do not manually override formatting that is handled by Prettier.

## 11. Comments

- Explain why a decision was made, rather than describing obvious code.
- Document complex measurement logic and domain-specific constraints.
- Avoid redundant comments and commented-out implementations.
- Keep comments accurate when changing the associated code.

## 12. Testing and Validation

Before submitting changes, run:

```powershell
npx --yes pnpm@10.34.9 format:check
npx --yes pnpm@10.34.9 group:declarations:check
npx --yes pnpm@10.34.9 lint
npx --yes pnpm@10.34.9 test
npx --yes pnpm@10.34.9 build
```

Add or update tests when changing measurement calculations, validation rules,
normalization utilities, or other application logic.

Manually verify affected examination workflows, accessibility, and responsive
layouts when relevant.

## 13. Git Workflow

Use focused branches and Conventional Commits.

Branch examples:

- `feature/audiometry`
- `fix/annotation-validation`
- `refactor/code-conventions`
- `release/v1.1.0`

Commit examples:

- `feat(examination): add examination summary`
- `fix(annotation): preserve measurement state`
- `refactor(examination): extract summary component`
- `docs: document coding conventions`
- `chore: update lint configuration`
- `test(measurement): cover overlapping perforations`

Target the active release branch for changes intended for an upcoming release.

Keep functional changes separate from formatting and organizational refactoring
whenever practical.

Use Git attributes to maintain consistent line endings across development
environments.

## 14. Pull Requests

Every pull request should include:

- An overview of its purpose.
- A summary of changes.
- Validation and testing results.
- Known limitations or relevant implementation decisions.

Do not mark validation checks as completed unless they have been performed
successfully.

Ensure required CI checks pass before merging.

## 15. Convention Enforcement

The project uses automated tooling to maintain consistent code organization
and formatting.

| Convention                            | Enforcement                  |
| ------------------------------------- | ---------------------------- |
| Code formatting                       | Prettier                     |
| Tailwind CSS class ordering           | Prettier Tailwind CSS plugin |
| Import grouping and sorting           | ESLint Perfectionist         |
| Named import sorting                  | ESLint Perfectionist         |
| Type-only imports                     | TypeScript ESLint            |
| Unused imports and variables          | TypeScript ESLint            |
| React hook correctness                | React Hooks ESLint           |
| Consecutive hook declaration grouping | TypeScript AST-based script  |
| Line endings                          | Git attributes and Prettier  |
| Derived value grouping                | Manual review                |
| Component declaration order           | Manual review                |
| JSX prop organization                 | Manual review                |
| Naming and component responsibilities | Manual review                |

Run the following commands to apply automated convention fixes:

```powershell
npx --yes pnpm@10.34.9 exec eslint . --fix
npx --yes pnpm@10.34.9 group:declarations
npx --yes pnpm@10.34.9 format
```

The declaration grouping script only adjusts whitespace between consecutive
hook declarations of the same category. It does not reorder declarations,
modify application logic, or infer relationships between ordinary variables.

Always review automated changes before committing.

CI validates formatting, declaration grouping, lint rules, unit tests, and
the production build.

These conventions are project defaults rather than absolute rules.
Correctness, accessibility, and maintainability take precedence when
an exception is necessary.
