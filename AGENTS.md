<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes - APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Project: Pizzeria Delivery

Pizzeria Delivery is a Next.js application for a pizzeria and food delivery workflow. The product should support browsing a pizza menu, customizing orders, managing a cart, collecting customer contact and delivery details, tracking order status, and supporting future admin workflows for menu, orders, and delivery operations.

## Tech Stack

- Next.js App Router with React and TypeScript.
- Mantine UI for reusable UI primitives and application components.
- Tailwind CSS for styling.
- Prisma for database access and schema management.
- PostgreSQL as the application database.
- Docker Compose for local database infrastructure.

## Local Environment

- The local PostgreSQL database name is `pizzeria_delivery`.
- `DATABASE_URL` must point to the same database name used by `docker-compose.yml`.
- Use `npm run docker:compose` to start local infrastructure.
- Use `npm run docker:compose:down` to stop local infrastructure.
- Use `npm run dev` for the local Next.js development server.

## Project Structure

- `app/` contains Next.js App Router layouts, pages, route handlers, and application-level screens.
- `components/` contains shared UI and domain components. Reusable Mantine-based primitives live under `components/ui/`.
- `hooks/` contains reusable client-side React hooks.
- `lib/` contains server infrastructure and shared non-React utilities. `lib/prisma.ts` owns Prisma client creation and tenant-scoped database access.
- `prisma/schema.prisma` contains only the generator and datasource.
- `prisma/models/` contains domain-oriented Prisma schema files. Use one file per bounded domain instead of growing a single schema file.
- `prisma/prisma.md` documents database structure, tenant invariants, and approved Prisma access patterns.
- `prisma/migrations/` contains generated database migrations when migrations are introduced.
- `public/` contains static assets served by Next.js.

## Multi-tenant Access Rules

- `Restaurant` is the tenant root. Restaurant-owned models must have a required `restaurantId`, a `Restaurant` relation, and a tenant-leading index.
- `User` represents administrative and staff accounts. Supported roles are `SUPER_ADMIN`, `OWNER`, and `EMPLOYEE`.
- `SUPER_ADMIN` is global, must have `restaurantId = null`, and may omit `phone`. Owners and employees must belong to a restaurant and must have a phone.
- Restaurant-facing code must use `getRestaurantDb(restaurantId)` and must never accept its tenant id from an untrusted request body.
- Cross-tenant admin code must use `getSuperAdminDb(authenticatedUserId)`.
- Direct `systemDb` access is limited to trusted provisioning, migrations, and controlled infrastructure jobs; never use it in ordinary request handlers.
- Add customer accounts as a separate tenant-owned domain instead of expanding the back-office `UserRole` enum.
- Read `prisma/prisma.md` before adding a Prisma model or database access path.

## Architecture & Code Quality

1. **Reuse first.** Before implementing a feature, find the closest existing implementation and use it as a reference. Reuse suitable components, hooks, services, types, and utilities.
2. **Follow existing patterns.** Prefer the project's architecture, file structure, and naming conventions over introducing new patterns.
3. **Keep it simple.** Avoid unnecessary abstractions, dependencies, wrappers, and speculative features.
4. **Use one source of truth.** Share business rules, API contracts, constants, and validation. Derive values from existing data instead of storing duplicate state.
5. **Minimize requests.** Avoid duplicate API calls and database queries, overfetching, and unnecessary cache invalidation.
6. **Keep React simple.** Use `useState` for independent state, `useEffect` for external synchronization, and `useMemo` or `useCallback` only when they serve a specific purpose.
7. **Stay focused.** Keep changes small and domain-focused. Preserve unrelated code and behavior.
8. **Review your changes.** Check the diff for duplication, unnecessary logic, and performance regressions. Run formatting, lint, and relevant tests before finishing.

## Backend Architecture

- Before adding an endpoint or helper, trace a similar flow from route to repository. Check `app/api/common/`, `lib/`, and `api-contracts/` for existing behavior. Use `app/api/admin/products/route.ts` and `app/api/products/` as examples.
- Keep route handlers thin. Use `restaurantHandler` or `superAdminHandler` for protected routes and `apiHandler` for other JSON endpoints. Authenticate once per request and pass the verified identity or scoped client downstream. Keep resource-level permissions and tenant filters in place.
- Validate params, query strings, and bodies with Yup and the helpers in `app/api/common/validate-request.ts`. Reuse field schemas and derive partial updates with `patchSchema` when the writable fields match.
- Keep business rules in services, Prisma operations in repositories, and DTO conversion in mappers. Use pure functions for stateless logic. Share a rule when callers have the same behavior and reasons to change. Avoid generic CRUD layers and wrappers that only forward arguments.
- Reuse `ApiError`, `requireRecord`, and `withRepositoryErrors`. Centralize Prisma error mappings in `app/api/common/repository-errors.ts`. Catch locally only for recovery, cleanup, or a more specific domain error.

## Prisma Query Efficiency

- Select only fields the caller consumes. Reuse typed projections for lists, details, and mutations with different response shapes. See `app/api/products/product.projection.ts`.
- Avoid queries per item, including inside `Promise.all`. Batch lookups by ID, use relation selects or aggregates, and filter and sort in PostgreSQL. Reuse `app/api/common/list-query.ts` for paginated lists. Keep ordering deterministic with a unique tie-breaker.
- Prefer a scoped mutation with a returning `select` over an existence check, write, and reload. Read current state when needed for a business decision or concurrency check. Protect dependent writes with an atomic condition or a short transaction. Keep external calls outside transactions.
- Send only changed fields using `getChangedFields` and skip empty PATCH requests. Validate references and replace relations only when supplied. Preserve explicit `false`, `0`, `null`, and `[]` where allowed.
- Before finishing, trace database calls and client refetches for the changed flow. Check for duplicate reads and verify that list query counts stay bounded as the page grows. For performance-sensitive changes, compare actual SQL calls or query plans on representative local data and report what was measured.
- Add focused regression tests for changed behavior, including tenant isolation and omitted PATCH fields where relevant. Run `npm test` alongside the existing lint and build checks for backend changes.

## Product Requirements

- Keep the domain language focused on pizzeria, menu, cart, checkout, delivery, customers, couriers, and order management.
- Treat the product as a multi-tenant pizzeria platform: each pizzeria tenant can have its own admin users, menu/products, customer-facing site, orders, delivery settings, branding, and operational data.
- Keep tenant-specific data isolated by pizzeria/tenant ownership in models, queries, routes, and admin workflows.
- Do not introduce property-market terminology, models, copy, database names, or routes.
- Customer-facing flows should be fast, mobile-friendly, and clear enough for ordering food with minimal friction.
- Admin or operational screens should prioritize dense, scannable information for repeated use.
- Persist important business data through Prisma models instead of local-only UI state when the feature requires backend state.

## Engineering Requirements

- Before changing Next.js APIs or routing conventions, read the relevant guide in `node_modules/next/dist/docs/`.
- Prefer Mantine UI components for interactive UI controls and reusable building blocks.
- Create new shared/custom UI components under `components/`, composing Mantine primitives where possible.
- For named React component exports that return a single expression, use an arrow function with an implicit return, e.g. `export const Component = (props: Props) => (<View {...props} />);`. Use a block body with an explicit `return` when hooks, local variables, or control flow require separate statements. Preserve required Next.js default exports.
- Use Tailwind CSS for page layout, spacing, responsive behavior, and project-specific visual styling around Mantine components.
- Always use the theme's semantic Tailwind classes for UI text, directly or through the matching `Typography` variant. This applies to the storefront, admin screens, shared components, and Storybook.
  - Use `text-h1` through `text-h6` for headings, `text-lead`, `text-body`, and `text-body-sm` for prose, `text-label` and `text-label-lg` for labels, and `text-caption` and `text-caption-strong` for captions.
  - Let the theme control font family, size, weight, and line height. Avoid local overrides such as `text-sm`, `text-[15px]`, `font-bold`, `leading-tight`, inline styles, or Mantine typography props. Use semantic classes for responsive changes too.
  - If a new text style is needed, extend the shared scale in `components/theme/index.ts` and `app/globals.css`, register the class in `lib/class-names.ts`, and update `Typography` and its Storybook scale.
- Use Tailwind CSS or Mantine theme customization for styling; keep reusable colors and design tokens defined in one central Mantine theme location instead of scattering hardcoded values across components.
- Use semantic Tailwind color utilities from `app/globals.css` for all UI colors, including interaction states, borders, shadows, and SVG fills and strokes. Define new colors in `components/theme/index.ts` and expose them through `@theme inline`. Avoid literal colors, numbered palette shades, and inline color styles in components and stories.
  - Pair `bg-primary` with `text-primary-contrast` and `bg-primary-soft` with `text-primary-ink` so restaurant branding stays readable. Use theme keys for Mantine APIs that require a color prop.
- Use `twMerge` or a shared class-name helper built on `tailwind-merge` whenever Tailwind classes need to be combined conditionally.
- Build all components with accessibility in mind: use semantic HTML, accessible labels, keyboard-friendly interactions, visible focus states, and Mantine accessibility features where available.
- Keep TypeScript types explicit at module boundaries.
- Run lint/build checks when touching application code or Prisma schema.
- Keep Docker, `.env`, Prisma datasource configuration, and documentation synchronized when changing database names.
