# 📚 References — Revocable Stateless JWT System

## Academic Papers & Research Publications

### 1. JWT Vulnerability and a Custom Authentication Solution
- **Source:** International Journal of Innovative Research in Science, Engineering and Technology (IJIRSET)
- **URL:** https://www.ijirset.com
- **Summary:** Discusses security flaws of JWTs including the lack of revocation mechanisms. Proposes a custom authentication framework that stores tokens in a backend database with metadata (IP addresses, session IDs) to mitigate vulnerabilities. Highlights replay attacks, session hijacking, and unauthorized access as key risks.

### 2. Enhancing Web Security and Performance with Hybrid Stateless Authentication
- **Published:** January 17, 2026
- **Source:** ResearchGate
- **Summary:** Explores a hybrid stateless authentication method that integrates binary payloads, token specifications, and database solutions. Aims to overcome limitations in traditional token revocation strategies while maintaining performance and scalability.

### 3. Stateless Authentication with JSON Web Tokens using RSA-512 Algorithm
- **Published:** December 8, 2019
- **Source:** ResearchGate
- **Summary:** Investigates the performance of JWT RSA-512 in web services. Contributes to the understanding of JWT implementation in stateless authentication and evaluates computational overhead of different signing algorithms.

### 4. Enhancing Data Security: A Comprehensive Study on the Efficacy of JSON Web Token (JWT) and HMAC SHA-256 Algorithm for Web Application Security
- **Published:** September 14, 2024
- **Source:** ResearchGate
- **Summary:** Highlights JWT's efficiency in stateless authentication and its suitability for distributed architectures. Analyzes HMAC SHA-256 algorithm performance for token signing and validates JWT's capability of eliminating centralized session storage.

### 5. Outsourced Revocable Certificateless Signature Scheme
- **Published:** 2018
- **Source:** IEEE
- **Summary:** Presents a revocable certificateless signature scheme in an outsourced cloud environment. Relevant to the broader cryptographic foundations of token revocation mechanisms.

---

## Industry Research & Technical Papers

### 6. JWT Revocation Strategies: A Comprehensive Analysis
- **Source:** SuperTokens Technical Blog
- **URL:** https://supertokens.com/blog/revoking-access-with-a-jwt-blacklist
- **Summary:** Detailed analysis of JWT revocation approaches including blacklisting, short-lived tokens, refresh token rotation, and cryptographic key rotation. Evaluates trade-offs between security, performance, and complexity.

### 7. Token Revocation in Distributed Systems
- **Source:** University of Szeged, Hungary
- **URL:** https://www.u-szeged.hu
- **Summary:** Academic research on token revocation mechanisms in distributed environments. Explores changing cryptographic secrets for mass invalidation and blacklisting for targeted revocation.

### 8. JWT Security Best Practices
- **Source:** Curity (Security Focused Research)
- **URL:** https://curity.io/resources/learn/jwt-best-practices
- **Summary:** Industry best practices for JWT security including full validation requirements, short-lived token strategies, secure storage recommendations, and revocation mechanism design patterns.

### 9. Understanding JWTs and Token Revocation Challenges
- **Source:** Descope Technical Research
- **URL:** https://www.descope.com/learn/post/jwt
- **Summary:** Comprehensive overview of JWT architecture, the statelessness-revocation paradox, and hybrid solutions. Discusses practical implementations of refresh tokens and version-based invalidation.

---

## Related RFC Standards

### 10. RFC 7519 — JSON Web Token (JWT)
- **Authors:** M. Jones, J. Bradley, N. Sakimura
- **Published:** May 2015
- **Source:** IETF
- **URL:** https://tools.ietf.org/html/rfc7519
- **Summary:** The foundational IETF standard defining JSON Web Tokens. Specifies the JWT format, claims (including `jti` for token identification), and processing rules.

### 11. RFC 7009 — OAuth 2.0 Token Revocation
- **Authors:** T. Lodderstedt, S. Dronia, M. Scurtescu
- **Published:** August 2013
- **Source:** IETF
- **URL:** https://tools.ietf.org/html/rfc7009
- **Summary:** Defines a token revocation endpoint for OAuth 2.0 authorization servers. Provides the protocol-level mechanism for notifying authorization servers that a previously obtained token is no longer needed.

### 12. RFC 7515 — JSON Web Signature (JWS)
- **Authors:** M. Jones, J. Bradley, N. Sakimura
- **Published:** May 2015
- **Source:** IETF
- **URL:** https://tools.ietf.org/html/rfc7515
- **Summary:** Specifies the JSON Web Signature standard used for digitally signing JWT payloads. Defines the signature algorithms (HS256, RS256, etc.) used in token validation.

### 13. RFC 6749 — OAuth 2.0 Authorization Framework
- **Authors:** D. Hardt
- **Published:** October 2012
- **Source:** IETF
- **URL:** https://tools.ietf.org/html/rfc6749
- **Summary:** Defines the OAuth 2.0 authorization framework which underpins JWT-based authentication. Introduces concepts of access tokens, refresh tokens, and authorization grants.

---

## Key Concepts Referenced

| Concept | Reference(s) | Implementation in This Project |
|---------|-------------|-------------------------------|
| Token Blacklisting | [1], [6], [7] | In-memory Map with TTL (simulates Redis) |
| Token Versioning | [2], [6] | Per-user version counter in DB |
| Short-lived Access Tokens | [3], [4], [8] | 15-minute JWT expiry |
| Refresh Token Rotation | [6], [9], [13] | Refresh token with version validation |
| JTI Claim for Identification | [10], [12] | UUID-based JTI in every token |
| Signature Verification | [3], [12] | HMAC-SHA256 (HS256) signing |
| Hybrid Stateless-Stateful Auth | [1], [2], [6] | Lightweight version + blacklist checks |

---

> **Note:** These references were compiled for academic research purposes. For the most up-to-date information, please consult the original sources.
