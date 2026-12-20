# @sprintstack/api-client

The REST client for web and mobile: typed fetchers for the API's routes and TanStack Query hooks
on top of them.

- `src/endpoints/*` — one function per route, plus the types it returns. No React, so Server
  Components call them too (`apps/web/src/server/api.ts`). Keep the types in step with the API's
  `*.model.ts` files; dates arrive as ISO strings.
- `src/<domain>.ts` — the hooks. Mount `ApiProvider` (`./provider`) once per app.
- `src/keys.ts` — every query key, general to specific, so a prefix invalidates a family.
- Mutations keep the cache current themselves. Work items: `src/work-item-lists.ts` moves a
  created or changed item into every cached list it belongs in, and out of those it left.
