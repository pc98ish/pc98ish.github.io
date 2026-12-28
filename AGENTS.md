# PC98ish — development and catalog rules

Read [docs/CATALOG.md](docs/CATALOG.md) before changing the default library.
Read README.md for the release history.

- The only maintained standard catalog registry is site/approved-packages.json.
  Do not add a separate visibility list, or infer visibility from downloaded files,
  boot verification results, or the internal bundled.js startup definitions.
- A change to registered titles or publication status requires the user's explicit
  request. Discuss permission questions with the user; do not silently rewrite
  their registry or change unrelated entries. Never invent file hashes or rights.
- Manual imports and saved disks are independent of the standard catalog.
  Removing a standard entry must not delete any user data.
- Build output (auto-library.json, thumbnails.json, shortcut-games.json,
  offline-assets.json, launch pages) is generated; do not edit it manually.
- Before committing, read the latest main branch and preserve concurrent user edits.
  Run node --test tests/*.test.mjs. Check the GitHub Actions deployment after pushing.
- Update the README release history and the versioned app/offline assets when
  changing the application. A JSON-only catalog edit does not require a release
  version bump. Report actual deployment status and unverified device behavior.
