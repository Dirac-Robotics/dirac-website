# Sunflower early access

The approved website design is preserved. The homepage dialog and permanent
`https://diracrobotics.com/register` URL use the same form and API. `/register`
is also the printed flyer QR destination and must not be removed or replaced
with an expiring link. Schedule a demo links go straight to the founders' Cal.com.

## Saved requests and email

Production can use a separate `WAITLIST_DATABASE_URL`; when absent it falls back
to `DATABASE_URL`. The launch uses a dedicated Azure database so legacy settings
and data remain untouched. Migrations and verification target that same database.

`POST /api/waitlist` validates name, email, and company/lab, applies database-backed
rate limits, and inserts a normalized unique email into `waitlist_signups`. A 200
means the database transaction committed. Duplicate submissions preserve the
original details and do not queue another notification.

Each signup row is also its pending email job. Next's `after` starts delivery
immediately; a server worker checks for due jobs every 30 seconds. The deployment
must set `WAITLIST_MODE=database`, `WAITLIST_WORKER_ENABLED=true`, and keep at least
one Container App replica running. Failed delivery backs off from one minute to
one hour. Unfinished leases expire after two minutes, and saved ACS polling state
is resumed after restart. Delivery is at least once: a process interruption at a
provider boundary can still result in a duplicate email. A failed email never
removes a signup or makes a saved submission report failure.

Notifications go to `founders@diracrobotics.com`, with the applicant in Reply-To.
An ACS success confirms acceptance by the email service, not final inbox placement.
Founders review the request, arrange access, and email the applicant manually.
The website does not create Sunflower accounts or automatically approve applicants.

## Deployment

1. Run `npm run test:waitlist`, `npm run typecheck`, `npm run lint`, and
   `npm run build:preview`. CI also runs concurrent tests against PostgreSQL 17.
2. Run `npm run waitlist:prepare` with the intended runtime settings to apply
   additive Drizzle migrations to the signup database and verify its services.
   Do not use `db:push` or reseed a production database. The waitlist migration
   only adds its two tables, constraints, and indexes.
3. To repeat the service check without migrations, run `npm run waitlist:smoke`. It creates
   one identifiable test signup and verifies a confirmed ACS founders notification.
   It reuses that record on repeat runs. No applicant gets an invitation.
4. Merge after the launch checks succeed. The deployment repeats migrations and
   the smoke check before updating the live Container App. A failed check leaves
   the previous website running.
5. Verify the live homepage, `/register`, form submission, and booking link.

## Operations

`waitlist_signups` records status, creation time, email acceptance time, attempts,
next retry time, and a sanitized provider error code. Investigate unsent requests
older than a few minutes. Keep the worker enabled and at least one replica awake.
After restoring email configuration, the worker retries due requests automatically.
Use an authorized database console to review requests and record approved or
declined status; status changes do not provision accounts or send invitations.

Personal details and provider state stay in the database. Logs contain only job
IDs and sanitized status codes. Apply the database provider's normal encrypted
connections, backups, and access controls. To honor deletion requests, remove the
signup from the database and its founders notification from the mailbox, including
any copies that no longer need retention.

## Local preview

`npm run preview:local` deliberately selects a loopback-only filesystem preview
and sends no emails. Local preview records under `.local-preview/` never enter
Git or the production container. Production rejects preview mode. The isolated
Postgres tests use a temporary local PGlite database by default; CI sets
`TEST_DATABASE_URL` to the disposable local `dirac_test` database.

Research drafts remain in the repository, hidden from navigation and marked
noindex. Only the homepage, registration, and privacy pages appear in the sitemap.

For the post-deployment integration check, submit the public form using the name
`Live website integration test`, company `Dirac Robotics - test only`, and the
email `founders+sunflower-live-<13-digit timestamp>@diracrobotics.com`. Run the
`Verify live early access signup` workflow with that timestamp. It only reads
that synthetic record and checks the saved details and notification status;
it does not create the row itself or email anyone. Also verify the notification
in the founders mailbox, since provider acceptance alone is not proof of receipt.
