# Meri Incident Plan

## 1. Turn Meri off

Set the Wrangler variable `MERI_ENABLED` to `"false"`. Any value other than `"false"` means on. Changing it needs no code change. Deploy the change.

## 2. Record what happened and when

- Date and time of the incident.
- What was observed (error messages, customer reports, unexpected model output).
- Which messages or inputs triggered it, if known.
- Whether any card numbers, emails, or order codes were involved.

## 3. Contain

- If the cart cookie secret may be exposed, rotate the cart cookie secret.
- Check recent changes to Meri's code, prompts, or configuration.
- Review recent chat traffic for similar patterns.

## 4. Tell

- Notify the owner at once.
- Notify affected customers and any authority as local law requires, using the deadlines the owner checks in advance.
- Use the support email as the contact channel.

## 5. Fix, run the acceptance tests, then re-enable

- Fix the root cause.
- Run all acceptance tests from the hardening spec (section 9).
- Set `MERI_ENABLED` back to a value other than `"false"` (e.g. `"true"`).

## 6. Write down what changed

- Document the fix, the configuration change, and any code changes.
- Update the risk review if the scope of what Meri may or may not do changes.
