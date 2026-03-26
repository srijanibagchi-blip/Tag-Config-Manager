# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Tag Management Admin Dashboard for the "Last Mile Platform" enterprise product.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite (Tailwind CSS, Shadcn UI, React Query)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── tag-management/     # React + Vite Tag Management Dashboard
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Tag Management Dashboard Features

1. **Tags Listing** - Searchable/filterable table with status badges and pagination
2. **Create/Edit Tag** - Side drawer with region configs (task visibility + capping per region)
3. **User Mapping** - Manual add (search by ID/name) + CSV bulk upload with validation
4. **Manage Users Modal** - View, remove, bulk remove users per tag
5. **Maker-Checker Flow** - Draft → Pending Approval → Approved/Rejected with diff view
6. **Pending Approvals** - Separate view for checker role to approve/reject

## Database Schema

- `tags` - Tag definitions with region configs (JSONB) and status
- `tag_users` - User-to-tag mappings with region
- `users` - Sample user directory for search/validation

## API Routes

- `GET /api/tags` - List tags (search, status, region filter, pagination)
- `POST /api/tags` - Create tag
- `GET/PUT/DELETE /api/tags/:id` - Get/update/delete tag
- `POST /api/tags/:id/approve` - Approve pending tag
- `POST /api/tags/:id/reject` - Reject with comment
- `GET /api/tags/:id/users` - List tag users (paginated)
- `POST /api/tags/:id/users` - Add users manually
- `POST /api/tags/:id/users/bulk` - Bulk CSV upload + validate
- `POST /api/tags/:id/users/remove` - Remove users
- `GET /api/users/search` - Search users by name/mobile/ID
- `GET /api/pending-approvals` - List pending approval tags
- `POST /api/seed` - Seed sample data

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

### `artifacts/tag-management` (`@workspace/tag-management`)

React + Vite frontend. Key files:
- `src/pages/tags.tsx` - Main tags listing page
- `src/pages/approvals.tsx` - Pending approvals page
- `src/components/tag-drawer.tsx` - Create/Edit tag side drawer
- `src/components/manage-users-modal.tsx` - Manage users modal
- `src/components/csv-uploader.tsx` - CSV bulk upload component
- `src/components/layout.tsx` - App shell (sidebar + header)
- `src/hooks/use-tags-manager.ts` - Data management hooks

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL.
- `pnpm --filter @workspace/db run push` — push schema changes

### `lib/api-spec` (`@workspace/api-spec`)

OpenAPI spec + Orval codegen.
- `pnpm --filter @workspace/api-spec run codegen` — regenerate hooks/schemas
