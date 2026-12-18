# ClinicQ project rules

- Runtime: Java 17, Spring Boot 3, MySQL 8, React 18, Vite; use the included Gradle wrapper.
- Read `docs/SPECIFICATION.md` and `docs/PLAN.md` before implementing changes.
- Keep `CLINICQ_TODAY=2026-12-23`; obtain business dates from `AppointmentService.getToday()`, never the machine clock.
- Preserve the original `database/init.sql` and `sample-agent.diff`. Hibernate creates the additional history table after the original seed is loaded.
- New identifiers, tables and columns use meaningful English. UI and handover documentation use Vietnamese.
- Monetary calculations use integer VND with half-up rounding to 1,000 VND. Never truncate percentages or include reschedule fees in the discount base.
- Validate at the backend. Errors have `{ "error": "..." }` and HTTP 400/404/409. Mutation failures must leave persisted data unchanged.
- Use transactions for coupled appointment/history writes. Serialize slot mutations per doctor to avoid simultaneous conflicting bookings.
- No hardcoded doctor/appointment IDs, names, prices or report rows in production logic.
- Preserve booking, slot conflicts and status filters. CANCELLED never holds a slot.
- Verify boundary cases through real HTTP requests against MySQL, run backend tests and `npm run build`, and inspect the UI. Save actual results in `submission.md` with reproducible commands.
- Never track `.env`, credentials, `.gradle`, build outputs, node_modules, IDE files or runtime logs.
- Commit the untouched starter first, then preparation, backend, frontend and validation separately. Never rewrite history to imply work happened earlier.
- Do not publish or submit to a remote account without the user's destination and authorization.
