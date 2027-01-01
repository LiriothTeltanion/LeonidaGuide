# Optional account checkpoints

The static guide runs without this service. The hosted edition adds an optional section to Backup. **Check my backup** makes the first request. **Save and combine** explicitly sends mission numbers, completion flags and checked objective indices. Notes, custom entries, routes, decisions and map history remain local. Use the JSON export to move an entire journal.

A Worker runs behind the Sites identity gateway. Use the gateway's opaque site-specific identity only on that trusted host. A fork on another service must replace this integration with an authenticated session before accepting writes.

Bind an isolated D1 database as `DB` and apply [the migration](drizzle/0000_checkpoints.sql). Each account has one checkpoint. Conditional writes use the current revision inside SQLite. A conflicting update or deletion returns 409. The client must read the new checkpoint first.

Requests are capped at 16 KiB. Database operators with direct access can read saved progress. Sign out on shared devices. Use separate browser profiles for local notes. Adding a backup merges completed objectives without unchecking local steps. Removing the cloud copy leaves local records alone.

```sh
node --test tests/*.test.mjs
node server/build.mjs "$(git rev-parse HEAD)" dist/server
```

The Worker embeds the reader and loads public files from the pinned repository commit. It accepts only asset paths present at build time and forwards no visitor headers to the upstream. The tests use an in-memory SQLite database with two synthetic identities, including stale writes and removal.
