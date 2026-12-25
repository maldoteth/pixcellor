# Enquiries

Cloudflare Worker behind the site's forms. It emails each enquiry to the team inbox and stores nothing.

- Live at `https://enquiries.riftn.com/`
- Settings on the Worker: `TO` (inbox), `FROM` (sender), `EMAIL` (send_email binding), `LIMIT` (rate limit per visitor)
- Tests: `src/test/enquiries-worker.test.ts`
