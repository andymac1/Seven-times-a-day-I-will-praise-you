# Security Specification — Seven times a day I will praise you

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}`, `/users/{userId}/journalEntries/{entryId}`, and `/users/{userId}/praiseLogs/{dateKey}` belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId` and `data.uid == request.auth.uid`.
2. **No Cross-User Reads or Queries**: No user may read, list, create, update, or delete another user's settings, journal entries, or praise logs. Unauthenticated requests are denied globally.
3. **Immutability**: Once created, `uid`, `entryId`, `dateKey` (on logs/entries), and `createdAt` cannot be modified.
4. **Temporal Integrity**: `createdAt` (on create) and `updatedAt` (on create and update) must equal `request.time` (serverTimestamp).
5. **Bounded Payloads**: All strings, arrays (`times`, `enabledSlots`, `completedSlots`), and document IDs have strict regex and size limits to prevent resource exhaustion and shadow-field injection.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Anonymous `get` on `/users/userA/journalEntries/e1`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` creating `/users/userA`.
3. **Cross-User Read**: `userB` attempting `get` or `list` on `/users/userA/journalEntries`.
4. **UID Spoofing on Create**: `userB` creating `/users/userB/journalEntries/e1` with `{ uid: "userA", ... }`.
5. **Shadow Field Injection**: `userA` creating `/users/userA` with extra field `{ isAdmin: true }`.
6. **Client Timestamp Forgery**: `userA` creating `/users/userA/journalEntries/e1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
7. **Immutable Field Mutation**: `userA` updating `/users/userA/journalEntries/e1` to change `createdAt` or `entryId`.
8. **Path ID Poisoning**: `userA` creating `/users/userA/journalEntries/bad$id!with*invalid` or >128 chars.
9. **Oversized Journal Content**: `userA` writing `content` > 4000 characters.
10. **Invalid Enum Theme**: `userA` writing `theme: "ArbitraryTag"` outside allowed enum.
11. **Array Overflow**: `userA` writing `times` array with 50 items (> 12 max) or mismatched `times.size() != enabledSlots.size()`.
12. **Type Poisoning on Update**: `userA` updating `dailyCount` on `/users/userA` to `"seven"` (string) or `99` (> 12).
