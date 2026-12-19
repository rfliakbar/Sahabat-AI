# Cloudflare Worker / Durable Object Migration Preflight

Target repository: `rfliakbar/Toko-Mertani`
Target Worker: `toko-mertani`
Existing auth binding: `AUTH_STORE` → class `AuthStore` (SQLite Durable Object)

> This runbook is intentionally preflight-only. It does not transfer Durable Object data,
> create a new auth namespace, deploy production, or import product records. Confirm the
> source Worker and namespace in the Cloudflare dashboard before any migration.

## Safety rules

- Never delete the source Worker or Durable Object namespace during migration.
- Do not rename/change `AuthStore`, binding `AUTH_STORE`, or its storage type casually.
- Do not run seed/reset scripts against production.
- Back up/export supported application data before catalog import; preserve users, sessions,
  orders, inventory, and activity records.
- Keep API tokens in local environment/Cloudflare secrets; never commit them or paste them in chat.
- Use a staged transfer procedure supported by Cloudflare for the account's Durable Object
  namespace. A normal Worker rename/redeploy is not a data migration.

## Local preflight

Run in a clean checkout of this repository:

```bash
git status --short
git pull --ff-only origin main
npx wrangler whoami
npx wrangler deployments list --name toko-mertani
npx wrangler deploy --dry-run --outdir .wrangler-dry-run
```

Review the dry-run output and verify it targets `toko-mertani`, includes the expected
`AUTH_STORE` binding and `AuthStore` class, and contains no unexpected secrets or resource
changes. Remove the generated dry-run directory afterward if desired.

## Cloudflare dashboard checks (before any transfer)

1. Identify the still-running source Worker and its exact Durable Object namespace/class.
2. Confirm the destination Worker and namespace are not already holding independent production
   auth data.
3. Record the namespace IDs and current deployment versions in a private operations note.
4. Take the supported backup/export available for the database and verify it can be restored.
5. Follow Cloudflare's current Durable Object migration/transfer instructions for the specific
   namespace and SQLite storage. Use staged source/target deployments as required.
6. Keep source Worker available until login, session continuity, admin/ERP, orders, and API
   checks pass against the destination.

## Product catalog import — separate from auth migration

The Worker exposes `PUT /api/catalog` for owner/warehouse roles. Inspect its implementation
before use: it calls `store.setCatalog(products)`, which may replace the catalog collection.
Do not send only the 80 dummy products if existing real products must remain.

Recommended import:
- Prepare a reviewed JSON file with exactly 80 records and unique IDs/SKUs.
- Export current catalog and keep a protected backup.
- Use a merge/upsert import path keyed by stable product ID/SKU, preserving existing records
  and inventory unless an explicit stock update is intended.
- Prefer a one-time admin import endpoint/script with validation, dry-run summary, and duplicate
  detection; require authenticated owner access.
- Verify count, duplicates, prices, stock, product visibility, and ERP listing before release.

## Post-migration smoke tests

- Owner/staff/customer login and existing sessions (where expected to survive)
- ERP, cashier/POS, warehouse, customer shop and catalog
- Existing orders, order history, payment status, employee accounts and activity logs
- Auth/API calls continue using the same intended Durable Object data
- Cron and Worker logs show no storage/binding errors
- Confirm no second empty auth namespace was accidentally created

## Rollback principle

Rollback code/deployment only using a known-good version while preserving the migrated
namespace. Never roll back by deleting a Durable Object namespace or recreating auth storage.
