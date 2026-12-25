# TECHNOVA Firestore Security Specification

## 1. Relationship Mapping & Master Source of Truth
- Each authenticated user has a single profile document at `/users/{userId}` keyed by their Firebase Auth UID (`fullName`, `email`, `profilePhoto`, `provider: "google" | "password"`, `sampleDemoActive`, `createdAt`, `lastLogin`, `updatedAt`).
- Every user-owned learning subcollection lives inside `/users/{userId}/...` (`topicProgress`, `quizResults`, `assembly/state`, `recentComponents`, `chatHistory`).
- Append-only login audit events live at `/users/{userId}/loginEvents/{eventId}` (readable by the verified owner or verified admins only; updates and deletes disabled).
- Privacy-safe lab/view analytics live in top-level collections:
  - `/activityLogs/{logId}` (append-only activity stream; guest `uid: null` or verified owner `uid == request.auth.uid`; admin read-only).
  - `/visitorSessions/{sessionId}` (deduplicated view & geo summary; no raw IP stored; referrer trimmed to origin only; admin read-only).
  - `/dailyStats/{dateKey}` (bounded daily counters keyed by `YYYY-MM-DD`; admin read-only; increment delta bounded to `0..1` per write).
  - `/admins/{userId}` (read-only from client; managed in Firebase Console or Admin SDK).
- Admin access (`isAdmin()`) requires `request.auth.token.email_verified == true` AND one of: custom claim `admin == true`, verified owner email (`bhavnabothra24@gmail.com`), or an existing `/admins/{request.auth.uid}` document.
- Passwords, auth tokens, and raw IP addresses are never stored in Firestore.

## 2. Data Invariants
1. **Default-Deny Safety Net**: Any path not explicitly matched is denied (`allow read, write: if false;`).
2. **Owner-Only PII**: `/users/{userId}` allows `get` only for `isVerifiedOwner(userId)` (`allow list: if false;`), blocking cross-user profile scraping.
3. **Strict Keys & Types**: Every `create` enforces `hasAll(...)` + `hasOnly(...)`; every `update` validates `isValid[Entity](incoming())` and enforces `affectedKeys().hasOnly(...)`.
4. **Immutable Identity & Provider**: `uid`, `provider`, and `createdAt` can never change after creation.
5. **Server Timestamps**: `createdAt`, `lastLogin`, `updatedAt`, `viewedAt`, `completedAt`, `timestamp`, `firstSeenAt`, and `lastSeenAt` must equal `request.time` on write.
6. **Append-Only Integrity**: `quizResults`, `chatHistory`, `loginEvents`, and `activityLogs` prohibit updates (`allow update: if false;`). `loginEvents`, `activityLogs`, `visitorSessions`, and `dailyStats` prohibit deletes (`allow delete: if false;`).
7. **Safe URLs & Labels**: `profilePhoto` must be empty `""` or start with `https://` (`<= 500` chars). Geo labels (`country`, `region`) are bounded to `1..80` chars.
8. **Secure List Queries**: User subcollection lists verify `isVerifiedOwner(userId) && existing().ownerId == request.auth.uid` (or `existing().uid == request.auth.uid` for `loginEvents`). Cross-user `loginEvents` collection-group queries, `activityLogs`, `visitorSessions`, and `dailyStats` are strictly restricted to `isAdmin()`.
9. **Bounded Counter Writes**: `dailyStats/{dateKey}` writes only accept `0` or `+1` deltas per counter per request and cap map sizes (`byCountry <= 150`, `byRegion <= 200`).
10. **CSV Export Hygiene**: The Admin Activity Logs viewer neutralizes formula characters (`=`, `+`, `-`, `@`, tab, CR) before generating downloadable CSV files.

## 3. Red Team Audit Summary
- **Privilege Escalation Test**: `/admins/{userId}` denies all client `create`/`update`/`delete`; `isAdmin()` enforces `email_verified == true`.
- **Counter Tampering Test**: `dailyStats` rejects negative increments, resets, or jumps greater than `+1` per write, and denies `delete`.
- **Cross-User Activity Spoofing**: Authenticated `activityLogs` require `isEmailVerified() && uid == request.auth.uid`; guest logs require `uid == null`.
- **Session Hijacking Test**: `visitorSessions` enforces immutable `sessionId` and `firstSeenAt`, monotonic `pageViewsCount`, and only allows linking `uid` from `null -> request.auth.uid` when verified.
- **PII / IP Exposure Test**: No raw IP field exists in any schema or server response.
- **Photo URL XSS Injection**: `profilePhoto.matches('^(|https://.*)$')` rejects `javascript:` and `http:` URLs.
