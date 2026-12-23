# TECHNOVA Firestore Security Specification

## 1. Relationship Mapping & Master Source of Truth
- Each authenticated user has a single profile document at `/users/{userId}` keyed by their Firebase Auth UID (`fullName`, `email`, `profilePhoto`, `provider: "google" | "password"`, `sampleDemoActive`, `createdAt`, `lastLogin`, `updatedAt`).
- Every user-owned subcollection lives inside `/users/{userId}/...` (`topicProgress`, `quizResults`, `assembly/state`, `recentComponents`, `chatHistory`).
- Ownership is enforced synchronously via **both** path wildcard (`request.auth.uid == userId`) **and** document field equality (`uid == request.auth.uid` on profile; `ownerId == request.auth.uid` on subcollections).
- Users can sign in with **Google Sign-In** or **Email & Password** (registration sends an email verification link). Every PII read and every write requires `request.auth.token.email_verified == true`.
- Passwords are never handled or stored in Firestore.

## 2. Data Invariants
1. **Default-Deny Safety Net**: Any path not explicitly matched is denied (`allow read, write: if false;`).
2. **Owner-Only PII**: `/users/{userId}` allows `get` only for `isVerifiedOwner(userId)` (`allow list: if false;`), blocking cross-user profile scraping.
3. **Strict Keys & Types**: Every `create` enforces `hasAll(...)` + `hasOnly(...)`; every `update` wraps logic with `isValid[Entity](incoming())` and enforces `affectedKeys().hasOnly(...)`.
4. **Immutable Identity & Provider**: `uid`, `provider` (`"google"`), and `createdAt` can never change after creation.
5. **Server Timestamps**: `createdAt`, `lastLogin`, `updatedAt`, `viewedAt`, and `completedAt` must equal `request.time` on write.
6. **Append-Only Integrity**: `quizResults` and `chatHistory` prohibit updates (`allow update: if false;`).
7. **Safe Photo URLs**: `profilePhoto` must be empty `""` or start with `https://` and be `<= 500` chars.
8. **Secure List Queries**: Every `allow list` verifies `isVerifiedOwner(userId) && existing().ownerId == request.auth.uid`.

## 3. Red Team Audit Summary
- **Shadow Update Test**: Blocked by strict `hasAll`/`hasOnly` and `affectedKeys().hasOnly(...)` action branches.
- **Email Spoofing Test**: Blocked by `request.auth.token.email_verified == true`.
- **PII Blanket Test**: `/users/{userId}` restricts `get` strictly to `isVerifiedOwner(userId)` and sets `allow list: if false;`.
- **Provider/UID Tampering**: `uid == existing().uid`, `provider == existing().provider`, `createdAt == existing().createdAt`.
- **Photo URL XSS Injection**: `profilePhoto.matches('^(|https://.*)$')` rejects `javascript:` and `http:` URLs.
