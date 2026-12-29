# One id for the code that gets deployed and tested. Wiki and notes are not part of it.
cd "$(git rev-parse --show-toplevel)" || exit 1
git ls-files -co --exclude-standard -- public functions src crew-site tests scripts/lint-xss.mjs scripts/add-user.mjs wrangler.toml schema.sql package.json package-lock.json |
  LC_ALL=C sort | while read -r f; do [ -f "$f" ] && echo "$f $(git hash-object "$f")"; done | git hash-object --stdin
