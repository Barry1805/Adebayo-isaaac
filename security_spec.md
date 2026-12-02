# Security Specification — Isaac Adebayo Portfolio & Admin CMS

## 1. Data Invariants
1. **Admin Privilege Isolation**: Only a verified Firebase Auth user whose email matches the bootstrapped owner (`moneyblaise120@gmail.com`, `email_verified == true`) or who holds a verified `/admins/{uid}` record can mutate public site content (`/callAgendas`, `/siteConfig/*`, `/caseStudies`, `/certifications`, `/pillars`, `/startingPoints`, `/engagementTiers`) or read/update/delete visitor PII (`/bookings`, `/inquiries`).
2. **PII Isolation**: Visitor emails and notes in `/bookings` and `/inquiries` cannot be read (`get`) or queried (`list`) by unauthenticated or non-admin users. Public slot availability checks use the non-PII `/bookedSlots` collection (`date`, `time`, `createdAt` only).
3. **Public Create Integrity**: Visitors creating `/bookings` or `/inquiries` must supply valid schema keys only (no shadow fields like `isAdmin` or `approved`), force initial status (`pending` for bookings, `new` for inquiries), keep `adminNotes == ""`, and use server `request.time` for `createdAt` and `updatedAt`.
4. **Immutable Creation Timestamps & Path Bounds**: Every document ID path variable is guarded with `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), `/bookedSlots/{slotId}` enforces `YYYY-MM-DD__slot` format, every string enforces `.size()` limits, `clientEmail`/`email` enforce strict email format, `referenceCode` enforces `^DISC-[0-9]{6}$` / `^IA-[0-9]{6}$`, `verifyUrl` allows only `http(s)://` or empty, and all lists enforce `.size() <= MAX`.
5. **No Unverified Email Spoofing**: Admin checks strictly require `request.auth.token.email_verified == true`.
6. **Two-Factor Admin Gate & Session Timeout**: Admin UI requires both verified owner Google Auth and server-verified Google Authenticator (TOTP) before unlocking PII listeners (`/bookings`, `/inquiries`), with sliding backend/frontend inactivity timeout.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on Booking**: Visitor creates `/bookings/b1` adding `"isAdmin": true` -> Rejected by `data.keys().hasOnly(...)`.
2. **Unverified Admin Email Spoof**: User signs in with unverified `moneyblaise120@gmail.com` (`email_verified: false`) -> Rejected by `isBootstrappedAdmin()`.
3. **PII Scrape Attempt on Bookings**: Non-admin user calls `list` or `get` on `/bookings` -> Rejected because `allow read: if isAdmin()`.
4. **PII Scrape Attempt on Inquiries**: Anonymous/non-admin user calls `list` on `/inquiries` -> Rejected because `allow read: if isAdmin()`.
5. **Status Forgery on Inquiry Create**: Visitor creates `/inquiries/inq1` with `"status": "archived"` -> Rejected because `create` requires `status == 'new'`.
6. **Fake Timestamp Injection**: Visitor creates `/bookings/b2` with client-forged `createdAt` != `request.time` -> Rejected by `data.createdAt == request.time`.
7. **Oversized String Payload (Denial of Wallet)**: Visitor sends 100KB `message` in `/inquiries/inq2` -> Rejected by `data.message.size() <= 3000`.
8. **Document ID Poisoning**: User writes `/callAgendas/bad$id..with..chars` -> Rejected by `isValidId()`.
9. **Privilege Escalation via Admins Collection**: Non-admin authenticated user creates `/admins/{theirUid}` -> Rejected because `allow read, write: if isBootstrappedAdmin()`.
10. **Non-Admin Agenda Tampering**: Regular signed-in Google user tries to `update` `/callAgendas/ag1` -> Rejected because `allow write: if isAdmin()`.
11. **Value Poisoning in Array**: Admin or attacker submits `availableSlots` with 100 entries or non-string first item -> Rejected by `availableSlots.size() <= 24` and type checks.
12. **Immutable `createdAt` Overwrite**: Update on `/bookings/b1` mutates `createdAt` -> Rejected by `incoming().createdAt == existing().createdAt`.
