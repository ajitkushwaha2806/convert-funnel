# Project Code Quality, UI & Architecture Instructions

Follow these standards across all pages, components, services, and API routes in this repository.

---

## 1. Reuse-First Mindset (Check Before Building)
Before writing any new component, helper, hook, or utility:
1. **Check for prebuilt code first**: Search `src/components/global/`, `src/components/ui/`, `src/helpers/`, `src/services/`, and `src/constants/` to see if an existing component or helper already solves the need. Skip reinventing existing code.
2. **Think reusability**: Always ask *"Can this component or logic be reused on another page?"*
   - If **yes**, place or move it into `src/components/global/` (for UI) or `src/helpers/` / `src/services/` (for logic/API) and export it from `index.ts`.
   - If **no** (strictly page-specific), place it in `src/components/pages/<page-name>/`.
3. **Never duplicate logic or JSX**: Extract repeated UI rows, headers, badges, buttons, or data transforms into shared components or parameterized helpers.

---

## 2. UI & Design System Standards
- **Color Palette**:
  - Use the theme `primary` color (`bg-primary`, `text-primary`, `border-primary`, `bg-primary/10`) for primary actions, active states, toggles, and highlights.
  - Use `bg-white` for primary cards, panels, and interactive rows (`dark:bg-zinc-950` in dark mode).
  - Use off-white (`bg-slate-50` / `bg-slate-50/60`) for secondary surfaces, section dividers, and table/group headers (`dark:bg-zinc-900/40` in dark mode).
- **Shape, Elevation & Spacing**:
  - Use `rounded-sm` consistently for cards, buttons, badges, inputs, icon boxes, and containers.
  - Keep KPI/summary cards flat with subtle semantic color tints (`primary`, `emerald`, `amber`, `sky`) and `rounded-sm` borders — avoid heavy shadows (`shadow-sm`) on KPI cards and avoid unnecessary nested borders on inline user cells.
  - Keep outer shell padding minimal (`p-2` in `WorkspaceShell`) and let page containers wrap content height naturally (do not stretch empty white space below short tables).
  - Keep mobile filter toolbars on a single compact row (`Search` + uniform `h-9` icon controls) and provide mobile card layouts (`renderMobileCard`) below `md`.
- **Global UI Primitives (`src/components/global/`)**:
  - `GlobalTable` (`table.tsx`): Always reuse `GlobalTable` for tabular/list views instead of building raw `<Table>` markup, custom toolbars, empty states, or pagination wrappers. Pass `columns`, `data`, `getRowKey`, `renderMobileCard`, `search`, `filterActions`, `topSlot`, `tabs`, `isLoading`, `emptyState` (with icon box, title, description, and reset/action button), and `pagination`.
  - `GlobalPagination` (`pagination.tsx`): Integrated into `GlobalTable` (or used standalone) with server-side pagination and `keepPreviousData`.
  - `GlobalUser` (`user.tsx`): Use for displaying employee/user avatar, name, and email (`subtitle`), using borderless `inline` in table cells and `pill` only for compact chips.
  - `EmployeeSelector` (`employee-selector.tsx`): Always reuse as the searchable employee filter/selector across pages (Payments, Leads, etc.) instead of custom user filter popovers.
  - `DateStripBar` (`date-strip-bar.tsx`): Standard date/range filter (defaults to `"today"` on daily operational views and collapses to a single calendar icon on mobile).
  - `GlobalTabs` (`tabs.tsx`): Icon + count pill tabs for status/role switching.
  - `GlobalSheet` (`sheet.tsx`): Side drawer with sticky `50-50` footer actions.
  - `GlobalLoader` (`loader.tsx`): Branded splash/section skeleton loader.
  - `GlobalButton` (`button.tsx`): Always reuse `GlobalButton` for all buttons and link actions — always provide an icon (`leftIcon` / `rightIcon`), `loading` + `loadingText` state for async actions, and proper `disabled` handling (`variant`, `size`, `fullWidth`, `action`/`onClick`, `href`, `text`/`children`).
  - `GlobalBadge` (`badge.tsx`): Use for status pills, role tags, and counters (`variant`, `size`, `icon`, `iconBoxClassName`, `rightIcon`, `text`/`children`, `count`).
  - `SectionHeader` (`section-header.tsx`): Use for uppercase section headers with optional right-side badge and top border.
  - `SwitchRow` (`switch-row.tsx`): Use for toggle rows with icon, title, subtitle, and switch control.

---

## 3. Component & Page Segregation Standard (Follow `settings` Structure)
Organize all components under `src/components/` into four strict pillars:
- `src/components/global/` — Reusable app-wide UI primitives (`GlobalTable`, `GlobalButton`, `GlobalBadge`, `GlobalUser`, `EmployeeSelector`, `DateStripBar`, `GlobalTabs`, `GlobalSheet`, `GlobalLoader`, `GlobalPagination`, `SectionHeader`, `SwitchRow`, `SplashScreen`, `FlagIssueButton`).
- `src/components/generic/` — Shared app infrastructure, layout, providers, and cross-page widgets (`auth/`, `challenge/`, `dialer/`, `organisation/`, `providers/`, `sidebar/`, `theme/`).
- `src/components/pages/<page-name>/` — Page-specific modules (`downloads/`, `integrations/`, `lead-distribution/`, `leads/`, `members/`, `payments/`, `roles/`, `settings/`).
- `src/components/ui/` — Low-level shadcn/Radix UI primitives.

Every page MUST follow the modular structure established in `src/components/pages/settings/`:

```text
src/components/pages/<page-name>/
├── <page>.constants.ts    # Endpoints, query keys, defaults, copy, messages, formatters
├── <page>.types.ts        # All TypeScript interfaces & component/hook prop types
├── <page>.helper.ts       # Pure functions, mappers, option builders, sync utilities
├── use-<page>-page.ts     # Custom hook: TanStack Query, mutations, optimistic state, handlers
├── <subcomponent>.tsx     # Focused, single-purpose UI sections/dialogs
└── index.ts               # Barrel exports
```

- **Thin Route Pages (`src/app/**/page.tsx`)**: Route files must only call `use<Page>Page()` and compose `<Global*>` + page subcomponents. Keep business logic, `fetch` calls, and state management out of `page.tsx`.

---

## 4. Zero Hardcoding
- Never hardcode UI labels, headings, button text, placeholders, badge text, error/success messages, or magic numbers in JSX, hooks, or helpers.
- Put all static copy, messages, defaults, timeouts, and dynamic label formatters in `<page>.constants.ts` (or `src/constants/` for shared app-wide constants).

---

## 5. API Endpoints, Services & TanStack Query (Caching, Pagination & Smoothness)
- **Centralized API Endpoints & Services**:
  - Define every API route path in constants (`<page>.constants.ts` or `src/constants/`), e.g., `FEATURE_ENDPOINTS.LIST`, `FEATURE_ENDPOINTS.byId(id)`.
  - Never call `fetch(...)` directly inside React components or hooks.
  - Encapsulate all HTTP calls in `src/services/<feature>.service.ts` using those endpoint constants and strict TypeScript request/response DTOs.
- **TanStack Query Caching & Key Factories**:
  - Always use `@tanstack/react-query` (`useQuery`, `useInfiniteQuery`, `useMutation`, `useQueryClient`) via `QueryProvider` (`src/components/generic/providers/query-provider.tsx`).
  - Define hierarchical query key factories (`all`, `lists()`, `list(filters)`, `detail(id)`) in `<page>.constants.ts` for precise cache hits and targeted invalidation.
  - Configure appropriate `staleTime` and `gcTime` so cached data is reused across tab switches and navigation without redundant network calls.
- **Smooth Pagination, Navigation & Zero Frontend Bottlenecks**:
  - Always use Next.js `<Link href=... prefetch>` (e.g., `SidebarMenuButton` with `href`, `MobileNav` links) instead of imperative `router.push(...)` buttons for route navigation so routes prefetch automatically and `NextTopLoader` triggers on the first click.
  - Apply subtle GPU-accelerated route transitions (`key={pathname}` with `animate-in fade-in slide-in-from-bottom-1 duration-150 ease-out` in `WorkspaceShell`).
  - Paginate large datasets on the server and use `placeholderData: keepPreviousData` (or `useInfiniteQuery` for infinite scroll) so page/filter changes never flash loading spinners or jump layout.
  - Prefetch next pages or detail views with `queryClient.prefetchQuery` when appropriate for instant transitions.
  - Use optimistic updates (`onMutate` snapshot + rollback in `onError` + `invalidateQueries` in `onSettled`) for toggles and quick edits so the UI responds immediately.
  - Memoize derived lists/options (`useMemo`) and callbacks (`useCallback`) to prevent unnecessary re-renders, and reuse shared query hooks, helpers, and `src/components/global/` primitives.

---

## 6. Scalability & No Bottlenecks
- **Database & API**:
  - Avoid N+1 queries: batch lookups with `$in`, `Promise.all`, and `Map` indexing.
  - Add compound/unique MongoDB indexes on frequently queried fields (`organisationId`, `email`, `key`, `status`, etc.).
  - Use `.select(...)` and `.lean()` on read-only Mongoose queries to minimize memory and payload size.
  - Filter, sort, and paginate large datasets on the server rather than loading unbounded collections into memory.
- **Extensibility**:
  - Design schemas, constants, and helpers to be data-driven (maps/tables/configs) rather than `if/else` chains for specific values or roles.

---

## 7. Multi-Role & Permission-Based Access Control (RBAC)
- Never hardcode binary `isAdmin` (`role !== "Member"`) checks in UI components or API routes.
- Define roles and permissions in the database (`RoleModel` / `RbacService`) using `src/constants/rbac.constants.ts`.
- Gate UI features and navigation with `hasPermission(activeOrg, PERMISSIONS.<KEY>)` or `hasAnyPermission(...)` from `src/helpers/rbac.helper.ts`.
- Authorize backend routes with `OrganisationService.getUserPermissions(organisationId, userId, email)` and verify `permissions.includes(PERMISSIONS.<KEY>)`.

---

## 8. Import Formatting Rule
- Keep every `import` statement on a **single line** (1st import on line 1, 2nd on line 2, etc. — do not wrap named imports across multiple lines).
- Sort all `import` statements in **ascending order of line length** (shortest import line at the top, longest import line at the bottom).

---

## 9. Verification & Git Hygiene
- Run `npx next typegen && npx tsc --noEmit` after edits to verify zero TypeScript or Next.js route type errors.
- Never run `git commit` or `git push` without explicit user approval.