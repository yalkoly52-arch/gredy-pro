# Security Specification — GREEDY CAT ONLINE

## 1. Data Invariants
1. **Identity & Ownership**: Every player document in `/profiles/{uid}`, `/users_private/{uid}`, and `/wallets/{uid}` MUST have `data.uid == uid` and (for non-admin creation) `uid == request.auth.uid`.
2. **PII Isolation**: Player email addresses are strictly isolated inside `/users_private/{uid}` and can NEVER be read by other regular players (`isOwner(uid) || isAdmin()`).
3. **Wallet Isolation**: No player can read or modify another player's `/wallets/{uid}` document (`allow get: if isOwner(uid) || isAdmin()`).
4. **Coin Requests Integrity**: A player creating a `/coin_requests/{requestId}` document MUST set `status == 'pending'` and `uid == request.auth.uid`. Only an Admin (`isAdmin()`) can transition `status` to `'approved'` or `'rejected'`.
5. **Strict Key & Size Enforcement**: Every write operation validates `hasAll`, `hasOnly`, string `.size()` bounds, and regex ID patterns (`^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Profile**: Adding `"isAdmin": true` to `/profiles/{uid}` -> Rejected by `hasOnly`.
2. **Unverified Email Admin Spoof**: Token with `email == 'dedialammmmm@gmail.com'` but `email_verified == false` -> Rejected by `request.auth.token.email_verified == true`.
3. **Cross-Wallet Read**: Authenticated user `user_A` reading `/wallets/user_B` -> Rejected by `isOwner(uid) || isAdmin()`.
4. **Self-Approved Coin Request**: User creating `/coin_requests/req_1` with `status: "approved"` -> Rejected by `incoming().status == 'pending'`.
5. **ID Poisoning Attack**: Document ID with 300 characters or special characters -> Rejected by `isValidId()`.
6. **Oversized Chat Message DoW**: Message `text` of 5,000 characters -> Rejected by `data.text.size() <= 600`.
7. **PII Scraping on `/users_private`**: Authenticated user attempting to read another user's private email -> Rejected by `isOwner(uid) || isAdmin()`.
8. **Immutable Field Tampering**: Updating `playerId` or `createdAt` on an existing `/profiles/{uid}` -> Rejected by immutability check.
9. **Unauthorized Ticket Closure**: Player trying to set `adminReply` on `/support_tickets/{ticketId}` -> Rejected by `isAdmin()` check.
10. **Foreign Transaction Injection**: User `user_A` creating a transaction for `user_B` -> Rejected by `incoming().uid == request.auth.uid`.
11. **Terminal State Modification**: Non-admin attempting to modify an already `'approved'` coin request -> Rejected by terminal state lock.
12. **Blanket List Scraping on Wallets/Transactions**: Querying `/transactions` without `where('uid', '==', request.auth.uid)` -> Rejected by `resource.data.uid == request.auth.uid`.
