# Prisma and multi-tenant architecture

## Folder structure

- `schema.prisma` contains only the Prisma Client generator and PostgreSQL
  datasource.
- `models/restaurant.prisma` contains the tenant root (`Restaurant`) and its
  status. The restaurant also stores its fixed delivery price in kopecks;
  `0` means free delivery. Its optional `primaryColor` stores the storefront's
  hex color. A null value selects the default palette.
- `models/user.prisma` contains administrative accounts and their roles.
- `models/catalog.prisma` contains restaurant-owned menu categories, products,
  and product variants. Products reference a category from the same restaurant
  and store copy, image metadata, sort order, and storefront visibility in
  `Product.isAvailable`. New products start hidden. Migration
  `20261212130000_manage_product_images` drops the obsolete product publication
  flag and its index. Category publication remains independent. A product
  can also have a storefront badge and an integer discount from 1 to 100
  percent applied to all its variants.
  The database assigns a product slug from its name at creation. Slugs are
  unique within each restaurant and stay stable when a product is renamed.
  Variants own the regular price in kopecks, display name,
  weight/volume, availability, and ordering. Owners and employees can show or
  hide products. A product requires at least one priced variant.
  A single variant may omit its name.
- `models/catalog.prisma` also contains restaurant-owned ingredient references.
  Ingredients are intentionally a small dictionary, not a product recipe.
  `ProductRemovableIngredient` records only which ingredients a customer may
  remove without changing the price. It does not model a complete recipe.
- `models/addon.prisma` contains reusable paid add-ons owned by one restaurant.
  They may store a managed image URL and storage key.
  Their prices are positive integer kopecks; availability is a separate
  operational stop-list flag. `ProductAddon` selects which of them are allowed
  for a product; its unique constraint prevents duplicate selection.
- Add future bounded domains as separate files in `models/`, for example
  `menu.prisma`, `order.prisma`, and `delivery.prisma`.
- `migrations/` contains generated database migrations and stays next to
  `schema.prisma`.

`prisma.config.ts` points Prisma at the whole `prisma/` directory, so all
`.prisma` files are loaded as one schema.

## Tenant ownership

`Restaurant` is the tenant root. Every restaurant-owned business model must
contain:

- a required `restaurantId`;
- a relation to `Restaurant`;
- an index beginning with `restaurantId`;
- `restaurantId` in tenant-specific unique constraints.

For example, a menu item SKU or customer email should normally be unique within
one restaurant rather than across the entire platform.

`User` is the only current exception to the required `restaurantId` rule because
it can represent a global super administrator. Its invariants are:

- `SUPER_ADMIN`: exactly one global account may exist; `restaurantId` must be
  `null`; `phone` may be `null`; it can work across tenants;
- `OWNER`: `restaurantId` must reference the owned restaurant and `phone` is
  required;
- `EMPLOYEE`: `restaurantId` must reference the employing restaurant and
  `phone` is required.

`User` represents back-office and staff accounts. Customer identities and
delivery contacts are modeled separately in the tenant-owned
`Customer` domain rather than adding a customer role to `User`.

User passwords are stored as bcrypt hashes in `User.password`; plaintext
passwords must never be persisted. The database seed provisions the global
administrator from `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`, and the optional
`SUPER_ADMIN_NAME` environment variable. Re-running the seed updates that
single administrator's email, credentials, and active state. A partial unique
database index prevents creating a second `SUPER_ADMIN` account.

Prisma Schema Language cannot express these conditional rules for
`restaurantId` and `phone`. Application services must enforce them, and the
first database migration should add equivalent PostgreSQL `CHECK` constraints.

## Database clients

Application handlers for restaurant users must call
`getRestaurantDb(restaurantId)` from `lib/prisma.ts`. It injects the restaurant
constraint into root reads and writes, prevents tenant reassignment, and rejects
the `SUPER_ADMIN` role.

Cross-tenant admin routes use `superAdminHandler`. It verifies the access
token and calls `getSuperAdminDb(userId)` once per request. The client is
returned only for an active SUPER_ADMIN with no restaurant. Pass that verified
client to the service and repository within the request. Authentication lookups
for login, refresh and the current profile live in `lib/prisma.ts`.

`systemDb` is intentionally unscoped. It is reserved for trusted infrastructure
such as initial super-admin provisioning, migrations, and controlled background
jobs. Never use it directly in a request handler or with tenant-controlled
identifiers.

The storefront resolves `/r/[slug]` through `findPublicRestaurantBySlug`, a
read-only lookup of the tenant's ID, name, and status by its unique slug. The
lookup excludes archived restaurants. The storefront loads the primary color
and catalog with `getRestaurantDb(restaurant.id)`. Catalog reads return visible
products in published categories of an active restaurant when at least one
variant is available. Categories without eligible products are omitted.
Public product links use `/r/[slug]/product/[productSlug]` and resolve only to
visible products from the same catalog.

Prisma query extensions do not intercept nested writes. Keep nested writes
inside a tenant-owned parent relation, or use explicit root operations through
the scoped client. PostgreSQL row-level security can later provide an additional
database-level boundary.

## Restaurant admin authentication

The current scope includes login, the admin shell, placeholder sections and a shared permission foundation.
`/r/[slug]/admin/login` takes the restaurant from the URL and accepts an email
or phone and password. The trusted
`findRestaurantUsersForLogin` infrastructure helper looks up staff accounts
across restaurants for authentication only; it grants no business-data access.
Staff phone numbers and case-insensitive emails are globally unique across
restaurants. PostgreSQL partial unique indexes enforce this for OWNER/EMPLOYEE
accounts, including concurrent writes. A conflict returns HTTP 409. The login
service also rejects ambiguous identities defensively.

`app/api/admin/auth.service.ts` verifies credentials and creates an identity.
`auth.repository.ts` owns database queries, `auth.validation.ts` owns input
validation. The login form calls `POST /api/admin/login?slug=<slug>` and stores
the returned token in localStorage. The service verifies the slug against the
staff account's restaurant before issuing a token. The RTK Query API loads
`GET /api/admin/me`. RestaurantAuthGuard exposes the verified identity to the
protected pages when its restaurant ID matches the restaurant resolved from
`/r/[slug]/admin`. Formik and the API share
`lib/validation/restaurant-login.ts`.
Password helpers and `lib/auth/jwt.service.ts` are shared with super admin.

The restaurant id in the signed session comes from the authenticated User row,
never from the login form. Subsequent user queries use `getRestaurantDb` with
the verified token's restaurant id. Active OWNER/EMPLOYEE accounts in ACTIVE
restaurants can access the first page; other accounts are rejected. The session
is checked against the database on each protected request.

Restaurant tokens use the separate localStorage key `restaurantAccessToken`, expire after 12 hours and have their own JWT issuer, audience and
type. The signed session version is the user's `authVersion`. The PostgreSQL
User_auth_version trigger increments it when password, role, restaurantId or
isActive changes, including direct SQL updates. Name and contact edits preserve
sessions. Explicit session revocation can increment authVersion. This trigger
and the partial unique indexes live in the restaurant_login_identity migration;
Prisma schema generation alone does not create them. Existing tokens from the
previous timestamp format require a new login. Logout removes the token from localStorage; no server session registry is added.
`/api/admin/me` returns only the safe identity DTO. Menu, settings, and staff
management are implemented; orders and password recovery remain future work.

## Restaurant permissions

`lib/auth/restaurant-permissions.ts` owns explicit action allowlists for OWNER
and EMPLOYEE. Unknown roles and permissions are denied; SUPER_ADMIN has no
implicit restaurant permissions. Its existing API remains separate.

OWNER can read/manage menu and orders, manage the stop-list and settings, and
read, create, edit, disable and re-enable employees. EMPLOYEE can read menu and
orders, manage the stop-list and process orders, but cannot edit menu/prices,
change settings or manage staff. These permissions describe access; most business
operations are not implemented yet. Add future permissions explicitly to this
module when implementing their domain.

Every restaurant business API uses `restaurantHandler` or calls
`requireRestaurantPermission(request, RESTAURANT_PERMISSION.<ACTION>)` from
`app/api/admin/require-permission.ts` before loading data or mutating it. This
verifies the Bearer token, current database state and authVersion, then checks
the current database role. Invalid sessions return 401; missing permissions
return 403. `/api/admin/me` already uses ADMIN_ACCESS.

Use `getRestaurantDb(identity.restaurant.id)` with the returned identity.
For additional action checks within a request use `assertRestaurantPermission`
with that identity. Staff writes filter by role and tenant in the mutation itself.
Map missing rows and foreign-key errors with `withRepositoryErrors`.
Never use a restaurant id, role or permissions supplied in a request body.
Permission checks do not replace tenant scoping or resource-level rules:
employee-management operations must additionally restrict their target to
EMPLOYEE accounts belonging to that restaurant, excluding owners and self.

For UI actions use `useRestaurantPermission` or `RestaurantPermissionGate`;
wrap section content with `RestaurantPermissionPage`. Navigation uses the same
allowlist. Employees do not see settings or staff navigation, and direct links
show an access-denied screen. UI checks are presentation only: they do not
protect server rendering, database reads or mutations. Do not put sensitive
server work inside a client gate; all such work must authorize in its API.
Current pages contain only placeholders, and role comes from `/api/admin/me`.
No permissions are accepted from browser storage or added to JWT claims.

Category APIs live under `/api/admin/categories`. OWNER accounts can create,
update, and delete categories through `MENU_MANAGE`; OWNER and EMPLOYEE accounts
can read them through `MENU_READ`. The restaurant id always comes from the
verified restaurant session. Category lists are ordered by `sortOrder` and use
page/limit pagination. The shared validation schema limits the offset to 100,000 rows.

Category visibility changes use
`PATCH /api/admin/categories/[categoryId]/visibility` with `STOP_LIST_MANAGE`.
The endpoint accepts only `isPublished`, so OWNER and EMPLOYEE can show or hide
a category without gaining permission to change its name, order, or other menu
data. Visibility is updated through the authenticated restaurant scope.

Product APIs live under `/api/admin/products` and use the same menu permissions
as categories. Product `POST` and `PATCH` requests are JSON and never accept a
client-supplied image URL or storage key. The client first creates a product and
then uploads its image through the shared `/api/admin/uploads` UploadThing
FileRouter using the `productImage` endpoint and `{ productId }` input.

The product list selects only fields needed by the table and availability
for each variant. Fetch a product by id for its complete editor state.
An availability response contains id, isAvailable and updatedAt. Removing
an image returns id, imageRevision, imageUrl and updatedAt.

Product stop-list changes use
`PATCH /api/admin/products/[productId]/availability` with `STOP_LIST_MANAGE`.
The endpoint accepts only `isAvailable`, so OWNER and EMPLOYEE can pause or
resume sales without gaining permission to change product copy, variants, or
prices. Availability is updated through the authenticated
restaurant scope.

Product positions are managed through
`PATCH /api/admin/products/[productId]/position` with `MENU_MANAGE`. The
route checks that the supplied neighbor is still adjacent in the same category
and saves the new order in one transaction. The admin list follows the same
category and product order as the storefront. The product form appends newly
created products and products moved to a different category. New positions are
spaced by 1,000. Moves read two neighbors and normally update one row. When
there is no gap, the transaction redistributes positions within that category.

Add-on APIs live under `/api/admin/addons`. OWNER can create, update, and delete
add-ons through `MENU_MANAGE`; OWNER and EMPLOYEE can read them through
`MENU_READ` and change only `isAvailable` through `STOP_LIST_MANAGE`. List
search and pagination follow the shared catalog pattern. Add-on prices are
positive integer kopecks, and every query uses the authenticated restaurant id.
Add-on images use the shared UploadThing route `addonImage` with `{ addonId }`.
`DELETE /api/admin/addons/[addonId]/image?imageRevision=<revision>` clears the
image shown in the editor. A stale revision yields HTTP 409. Both operations
require `MENU_MANAGE`. Create and update JSON
requests do not accept image URLs or storage keys.
Products follow the same protocol via
`DELETE /api/admin/products/[productId]/image?imageRevision=<revision>`.
The middleware reserves a new `imageRevision` for each product or add-on upload.
A callback can publish its file only while that revision is current. Publishing
or removing an image advances the revision. Repeated callbacks for the active
file return the existing image. A failed write is checked against the database
before the callback discards its file. Changing an image records its previous
key in the same database update. Callbacks and image removals retry any pending
cleanup, and restaurant deletion collects both active and pending keys.

Product create requests require at least one variant. Product updates preserve
the variants when the field is omitted. A submitted variant list must contain
at least one entry and replaces the collection atomically with the product
fields. Existing variant ids are updated, omitted ids are deleted, and rows
without ids are created. Variant ownership is constrained by the same
`(restaurantId, productId)` pair as the parent product. The API ignores
client-supplied tenant ids.

Ingredient APIs live under `/api/admin/ingredients`. OWNER can create, update,
and delete ingredients through `MENU_MANAGE`; OWNER and EMPLOYEE can read them
through `MENU_READ`. Product create and update requests atomically replace each
submitted selection: removable ingredients and allowed paid add-ons are updated
independently. The service checks every submitted id against the authenticated
restaurant before it writes the links.

The upload middleware verifies `MENU_MANAGE`, restricts files to JPEG, PNG, or
WebP, and loads the product or add-on through the authenticated restaurant scope before
UploadThing issues an upload. Images are limited to one 4 MB file. The browser
compresses and resizes the source image before upload without proxying its bytes
through the application server. `onUploadComplete` persists the trusted
UploadThing URL and key. It removes the previous managed image after the
database confirms the change. Cloud storage requires `UPLOADTHING_TOKEN`.

Restaurant deletion first removes product rows in the same database transaction
so the category relation cannot block the restaurant cascade. After commit, all
collected UploadThing image keys for products and add-ons are passed to managed
storage for cleanup. A cleanup failure is retried and logged separately from the
completed database deletion.

Restaurant settings live under `/api/admin/settings`. Only OWNER accounts may
read or update them through `SETTINGS_MANAGE`. The delivery price is stored on
the tenant-root `Restaurant` in integer kopecks and is always loaded and updated
through `getRestaurantDb` using the restaurant id from the verified session.

Each restaurant has one physical location. City, address, address comment,
phone and coordinates are optional. The admin API uses `coordinates` in
`[longitude, latitude]` order, or null to clear both columns. The form clears
coordinates when the owner edits the city or types an address manually.
DaData suggestions use `NEXT_PUBLIC_DADATA_API_KEY` when configured.

Delivery and pickup are independently enabled by default.
Payment methods default to cash and card on receipt,
with at least one selection required. PATCH leaves omitted fields unchanged.
The new settings are admin-only for now.

Run `node --env-file=.env --import tsx --test app/api/settings/restaurant-settings.integration.ts`
against the migrated local database to check persistence and tenant isolation.

The same row stores `workingHours` as seven JSON entries in Day.js weekday
order (Sunday = 0). Each has `open` and `close` in HH:mm and a `closed` flag.
Null means no working hours have been configured. Checkout offers no slots
until the owner sets a shift. Closed days can have empty times.
A closing time earlier than opening ends the shift the following day, even
if that day has no shift of its own. The settings form and API reject
overlapping shifts, including across the week boundary. A shift may start
exactly when the previous one ends.
`intervalMinutes` is 15 (default), 30 or 60. `leadMinutes` is nonnegative
and defaults to 30. Checkout reads these fields for the active restaurant
and offers eight calendar days including today in Europe/Moscow.

Employee management lives under `/api/admin/employees`. Only OWNER accounts can
list and inspect employees, create an EMPLOYEE account, edit its name and
contacts, or change its active state. Request bodies never accept a restaurant
id or role: the restaurant comes from the verified session and the service
always creates `EMPLOYEE`. Every lookup and mutation uses `getRestaurantDb` and
also filters by `role = EMPLOYEE`, so an owner cannot use these endpoints to
target an owner, themselves, or a user from another restaurant. Removing access
is a reversible `isActive = false` update rather than a physical delete.

Every paginated list accepts the shared `page`, `limit`, and optional `search`
query parameters. Category search covers the name; product search covers name,
description, and base composition; restaurant search covers name and slug;
restaurant-user search covers name, email, phone, and restaurant name.

Admin API requests authenticate with an Authorization bearer token. Server-rendered admin HTML contains no restaurant data. Each protected API verifies the token and current database state. The token key is separate from super admin, and storage events synchronize logout across tabs.

## Customer phone authentication

`models/customer-auth.prisma` keeps storefront accounts separate from staff.
The customer API validates `X-Restaurant-Slug`, resolves the restaurant on the
server and checks its status and permitted host. The slug selects a storefront.
Access to a profile requires a valid session for that restaurant.

- `Customer` is unique by restaurant and normalized Russian phone number.
  A successful verification creates the customer or signs in an active one.
- `CustomerSession` stores a token digest, expiry and revocation time. A
  composite foreign key ties the customer to the same restaurant. Each
  restaurant has a separate HttpOnly cookie. Sessions last 90 days by default
  (`CUSTOMER_SESSION_DAYS`). Opening a visible storefront, returning to it
  or interacting with it can renew the same token once every 24 hours.
  `POST /api/customer-auth/session` conditionally extends the expiry and cookie
  for an active session, customer and restaurant. Server-rendered pages check
  the session directly without extending it. Hidden tabs never poll for renewal.
  `DELETE /api/customer-auth/session` revokes the session even when the restaurant
  is suspended.
- `PhoneVerification` holds the current challenge per restaurant and phone.
  Each resend replaces the previous code digest. The code expires after three
  minutes and allows three guesses. Consuming the code and issuing a session
  share a transaction. Failed guesses still decrement the remaining count.
- `VerificationAttempt` records each FlashCall or SMS, its provider, status,
  operation ID, actual cost and billable amount in kopecks. Super Admin reports
  aggregate these rows by restaurant and period. A unique restaurant/request
  pair prevents repeat sends. A unique provider/operation pair prevents
  duplicate billing. Uncertain operations require reconciliation.
  New dispatches record `durationMs` and the HTTP status when available.
  Failed attempts also store a controlled `failureReason` and a short numeric
  `providerErrorCode` when supplied. The server logs `customer-auth.delivery`
  after committing a failed dispatch, keyed by restaurant and attempt.
  Diagnostics exclude phone numbers, OTPs, keys and raw provider messages.
  A timeout or HTTP failure stays UNKNOWN and never triggers an automatic resend.

ALTCHA binds each send to the restaurant, phone and request. A PostgreSQL
advisory lock serializes the hourly quota checks and reservation. Provider
calls run after commit. The server controls the two FlashCall steps and SMS
fallback. Only the customer can request another send. Development uses Mock
and production uses SMSPILOT.

Verification costs are nullable. UNKNOWN and PENDING rows count operations
whose cost still needs reconciliation. Only confirmed costs can be billed.
PostgreSQL enforces these rules in VerificationAttempt_amounts_check.
Archive restaurants with verification history instead of deleting them.
Foreign keys protect the ledger when a restaurant or challenge is removed.

The production Next.js Node server runs customer session cleanup every Monday
at 03:00 UTC. On startup it catches up through the most recent scheduled cutoff.
It deletes only `CustomerSession` rows that expired or were revoked by that
cutoff, in batches of 500. A restart can safely repeat the same cutoff.
Failures retry within an hour. Verification records and billing history stay intact.

Run `npm run test:customer-auth` against a migrated local PostgreSQL database.

## Verification costs and invoices

Super admins use `/api/super-admin/verification-report/monthly` to group
verification attempts by restaurant and UTC calendar month. The optional
`restaurantId` and `month` (`YYYY-MM`) filters apply to both the page and
the totals. The sibling `/export` endpoint returns the same selection as CSV
without pagination. Counts include all attempts, including unresolved sends.
Costs and amounts to invoice come from the provider cost and billable amount
respectively, in integer kopecks.

At `/api/super-admin/verification-report/invoices`, GET lists invoices for
one restaurant and month. POST locks that restaurant and checks the previously
invoiced amount and the new amount against the confirmed operations in a
single transaction. A stale confirmation returns 409. Each positive, confirmed
attempt can reference only one invoice, with a composite tenant foreign key.
Late confirmations can be invoiced separately. Each invoice preserves its
number, restaurant name, month, amount and date of issue. Delivery of the
downloaded invoice to the restaurant is manual.

Run `node --env-file=.env --import tsx --test app/api/super-admin/verification-report/cost.integration.ts`
against the migrated local database to test pagination, concurrent issuance
and tenant isolation.

## Storefront carts

The cart API validates same-origin requests and resolves an active restaurant
from `X-Restaurant-Slug`. POST adds one selection, PATCH edits a line by ID,
DELETE removes a line, all lines or unavailable lines, and POST to
`/api/cart/refresh` accepts an empty object. The server owns the cart contents.

`models/cart.prisma` stores a bounded JSON array of line IDs, product and variant
IDs, add-on IDs and quantities. Prices come from the current menu. The migration
requires exactly one owner per cart, with separate tenant-scoped unique keys.
An active customer session on an allowed host selects the customer's cart.
Otherwise, a restaurant-specific HttpOnly cookie identifies a guest cart by a
random token. Only its SHA-256 digest is stored. Guest carts expire 30 days
after creation. A separate cron job removes expired guest carts in batches
of 500 on Mondays at 03:00 UTC, with independent startup catch-up and retries.

Successful phone verification transfers the guest cart and clears the guest
cookie. A valid guest cart replaces the account cart in full, preserving the
guest's line IDs, selections and quantities. If there is no active guest cart,
the account cart stays unchanged. Cart edits and transfers acquire the same
transaction-scoped PostgreSQL advisory locks per restaurant and owner. A transfer
locks the guest first, then the customer. Logout preserves the customer's cart
without exposing it to a new guest.

The product dialog previews the price locally using the menu and shared pricing
functions. Adding a configured product sends one request with the selection.
The server validates it and uses `quoteOrder` for cart changes and repricing
when the drawer opens. Only available lines count
toward the total. Delivery is zero for an empty cart. Strict quotes reject
unavailable selections.

To exercise the HTTP integration tests, run the local development server and
`node --env-file=.env --import tsx --test app/api/cart/cart.integration.ts`.
Use the mock authentication provider and set `CART_TEST_PORT` for a port
other than 3000. The suite provisions and
removes its own test restaurants in the configured local database.
