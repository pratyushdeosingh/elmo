---
"@elmohq/cli": patch
---

`elmo init` now writes a compose file that restarts Postgres, the web app, and the worker automatically if they crash.
