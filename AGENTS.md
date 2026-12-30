
You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `computed()` for derived state
- Set `changeDetection: ChangeDetectionStrategy.OnPush` in `@Component` decorator
- Prefer inline templates for small components
- Prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Use the `inject()` function instead of constructor injection

## Styling & UI Guidelines (Bootstrap + @angular/cdk)

- **Bootstrap CSS Only**: Use Bootstrap 5 utility classes, grid system (`container`, `row`, `col-*`), and component styles (`btn`, `card`, `form-control`, `table`, `badge`) for layout and appearance.
- **No Bootstrap JS**: NEVER import or rely on Bootstrap's imperative JavaScript (`bootstrap.js` / `data-bs-*` attributes for dropdowns, modals, or tooltips).
- **Interactive UI via @angular/cdk**: Implement all interactive behaviors (modals/dialogs, dropdowns, tooltips, popovers, drag-and-drop, virtual scrolling, keyboard navigation) using `@angular/cdk` (`@angular/cdk/dialog`, `@angular/cdk/overlay`, `@angular/cdk/menu`, `@angular/cdk/drag-drop`, `@angular/cdk/a11y`) styled with Bootstrap classes.
- **Minimize Custom SCSS**: Prefer Bootstrap utility classes and CSS variables (`--bs-*`) over writing custom SCSS rules. Only write custom SCSS when Bootstrap utilities cannot achieve the required design.

## Agent Workflow & Verification

1. **Follow Existing Patterns**: Before creating new files, inspect existing features in `src/app/` to match naming conventions, folder structure, and UI patterns.
2. **Keep Changes Focused**: Modify only the files relevant to the requested task.
3. **Mandatory Verification**: After making changes, ALWAYS run `npm run build` (or `npx ng build`) to verify there are no TypeScript or template compilation errors before finishing the task.
