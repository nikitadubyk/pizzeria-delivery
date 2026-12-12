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
- Follow existing project structure and keep changes small and domain-focused.
- Prefer Mantine UI components for interactive UI controls and reusable building blocks.
- Create new shared/custom UI components under `components/`, composing Mantine primitives where possible.
- For named React component exports that return a single expression, use an arrow function with an implicit return, e.g. `export const Component = (props: Props) => (<View {...props} />);`. Use a block body with an explicit `return` when hooks, local variables, or control flow require separate statements. Preserve required Next.js default exports.
- Use Tailwind CSS for page layout, spacing, responsive behavior, and project-specific visual styling around Mantine components.
- Always use the theme's semantic Tailwind classes for UI text, directly or through the matching `Typography` variant. This applies to the storefront, admin screens, shared components, and Storybook.
  - Use `text-h1` through `text-h6` for headings, `text-lead`, `text-body`, and `text-body-sm` for prose, `text-label` and `text-label-lg` for labels, and `text-caption` and `text-caption-strong` for captions.
  - Let the theme control font family, size, weight, and line height. Avoid local overrides such as `text-sm`, `text-[15px]`, `font-bold`, `leading-tight`, inline styles, or Mantine typography props. Use semantic classes for responsive changes too.
  - If a new text style is needed, extend the shared scale in `components/theme.ts` and `app/globals.css`, register the class in `lib/class-names.ts`, and update `Typography` and its Storybook scale.
- Use Tailwind CSS or Mantine theme customization for styling; keep reusable colors and design tokens defined in one central Mantine theme location instead of scattering hardcoded values across components.
- Use semantic Tailwind color utilities from `app/globals.css` for all UI colors, including interaction states, borders, shadows, and SVG fills and strokes. Define new colors in `components/theme.ts` and expose them through `@theme inline`. Avoid literal colors, numbered palette shades, and inline color styles in components and stories.
  - Pair `bg-primary` with `text-primary-contrast` and `bg-primary-soft` with `text-primary-ink` so restaurant branding stays readable. Use theme keys for Mantine APIs that require a color prop.
- Use `twMerge` or a shared class-name helper built on `tailwind-merge` whenever Tailwind classes need to be combined conditionally.
- Build all components with accessibility in mind: use semantic HTML, accessible labels, keyboard-friendly interactions, visible focus states, and Mantine accessibility features where available.
- Keep TypeScript types explicit at module boundaries.
- Run lint/build checks when touching application code or Prisma schema.
- Keep Docker, `.env`, Prisma datasource configuration, and documentation synchronized when changing database names.
