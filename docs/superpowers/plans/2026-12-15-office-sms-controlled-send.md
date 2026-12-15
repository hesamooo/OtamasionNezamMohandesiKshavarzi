# Controlled office SMS sending
Use the current SMS.ir connection and calendar, not a second provider or a new patient-data store. A calendar entry in "یادآوری به متقاضی" presents an office SMS draft, but sends only after the operator explicitly approves that exact immutable preview. Server reads the current Drive snapshot (never trusts posted numbers or texts), denies shared/closed/ambiguous cases, keeps a durable per-task reservation before contacting the provider, and counts at most six sends per Tehran day during office sending hours. Credentials are server-only. Default off; no automated scheduler or bulk dispatch. An ambiguous provider response means check the panel, never retry automatically.

- Test owner/scope/disabled state, snapshot and revalidation, rate cap, phase/status, and double submission.
- Wire server preview/send and calendar flow without changing the existing inbox.
- Run focused browser and server tests. Leave production off until an approved end-to-end one-recipient pilot is verified. Payment and line changes are separate.
