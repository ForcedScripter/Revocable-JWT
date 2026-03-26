# 🔐 Revocable Stateless JWT System

> **An Interactive Demo & Research Implementation** — Enhancing JWT security with real-time token revocation while preserving stateless scalability.

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-jsonwebtoken-FB015B?style=flat-square&logo=jsonwebtokens&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)

---

## 📋 Abstract

Traditional JSON Web Token (JWT) authentication systems are widely adopted due to their stateless nature, scalability, and performance efficiency. However, a major limitation of JWT is the **inability to revoke tokens before their expiration**, which introduces significant security risks in cases such as token theft, user logout, or privilege changes.

This project proposes a **Revocable Stateless JWT System** that enhances security while preserving the benefits of stateless authentication. The system introduces a **hybrid approach** combining:

- ⏱️ **Short-lived Access Tokens** (15-minute lifespan)
- 🔄 **Refresh Tokens** (7-day lifespan)
- 🔢 **Token Versioning** (per-user version counter)
- 🚫 **Distributed Blacklisting** (in-memory Redis simulation with O(1) lookup)

By incorporating token version validation and selective blacklisting, the system enables **real-time token invalidation** without maintaining full session state on the server.

---

## 🏗️ System Architecture

### Workflow Diagram

<p align="center">
  <img src="workflow_diagram.png" alt="Revocable Stateless JWT System Workflow" width="800"/>
</p>

### Core Components

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Auth Server** | Express.js | JWT generation, validation, revocation endpoints |
| **Token Store** | In-Memory Map | Simulates Redis for O(1) blacklist lookups |
| **User Database** | In-Memory Object | Stores user credentials, roles, token versions |
| **Frontend** | HTML/CSS/JS | Interactive demo UI with real-time visualization |

---

## ⚡ Key Features

### 1. Four-Stage Validation Pipeline
Every request passes through a sequential validation pipeline:

```
Request → [Signature ✓] → [Expiry ✓] → [Version ✓] → [Blacklist ✓] → Access Granted
```

### 2. Three Revocation Mechanisms

| Mechanism | Trigger | Action | Scope |
|-----------|---------|--------|-------|
| **Logout** | User logout | Increment token version in DB | All user tokens |
| **Token Theft** | Security incident | Add JTI to blacklist | Single token |
| **Role Change** | Permission update | Bump version + update role | All user tokens |

### 3. Token Versioning (Core Innovation)
```
if (token.version === database.userVersion) → VALID
else → REJECTED (forces re-authentication)
```

### 4. Distributed Blacklist with Auto-Expiry
- O(1) lookup via hash map
- TTL-based automatic cleanup
- Simulates Redis `SETEX` behavior

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
git clone https://github.com/ForcedScripter/Revocable-JWT.git
cd Revocable-JWT
npm install
```

### Run the Demo

```bash
node server.js
```

Open **http://localhost:3000** in your browser.

### Demo Credentials

| Username | Password | Role |
|----------|----------|------|
| `admin` | `admin123` | Admin |
| `user` | `user123` | User |

---

## 🎮 Interactive Demo Walkthrough

### Step 1: Login
- Enter credentials or use quick-login buttons
- Observe: Access Token (JWT) + Refresh Token generated
- Inspect decoded JWT: header, payload (sub, role, tokenVersion, jti, exp)

### Step 2: Access Protected Resource
- Click "Access Protected Resource"
- Watch the animated 4-step validation pipeline
- All checks pass → ✅ **ACCESS GRANTED**

### Step 3: Revoke via Blacklist
- Click "Revoke Current Token (Blacklist JTI)"
- Try accessing again → Blacklist Check fails → ❌ **ACCESS DENIED**

### Step 4: Revoke via Logout (Version Bump)
- Click "Logout (Bump Token Version)"
- Try accessing with old token → Version Check fails → ❌ **ACCESS DENIED**

### Step 5: Refresh Token Flow
- Click "Refresh Access Token" to get a new valid token
- New token has updated version → ✅ **ACCESS GRANTED**

---

## 📁 Project Structure

```
Revocable-JWT/
├── server.js              # Express backend — JWT auth, versioning, blacklist
├── package.json           # Dependencies
├── workflow_diagram.png   # System workflow diagram
├── REFERENCES.md          # Research paper references
├── LICENSE                # MIT License
└── public/
    └── index.html         # Interactive demo UI
```

---

## 🔧 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/login` | Authenticate user, issue access + refresh tokens |
| `POST` | `/api/refresh` | Validate refresh token, issue new access token |
| `POST` | `/api/logout` | Increment token version (invalidate all tokens) |
| `POST` | `/api/revoke-token` | Add specific JTI to blacklist |
| `POST` | `/api/change-role` | Change user role + bump version |
| `GET` | `/api/protected` | Protected resource (requires valid JWT) |
| `GET` | `/api/status` | System state (users, versions, blacklist) |
| `GET` | `/api/events` | Event log |

---

## 🔬 Research Context

This implementation is based on current research in JWT security and token revocation. Key concepts include:

- **Hybrid Stateless-Stateful Authentication** — Combining JWT's statelessness with lightweight server-side checks
- **Token Version Counters** — Per-user atomic counters for mass revocation
- **Selective Blacklisting** — Targeted single-token invalidation via JTI claims
- **Short-lived Tokens + Refresh Rotation** — Minimizing the attack window

See [REFERENCES.md](REFERENCES.md) for complete academic and industry references.

---

## 📊 Comparison: Traditional JWT vs. Revocable JWT

| Feature | Traditional JWT | Revocable Stateless JWT |
|---------|----------------|------------------------|
| Stateless | ✅ Fully | ✅ Mostly (lightweight checks) |
| Revocable | ❌ No | ✅ Yes (version + blacklist) |
| Scalable | ✅ High | ✅ High (O(1) blacklist) |
| Logout Support | ❌ No | ✅ Yes (version bump) |
| Token Theft Response | ❌ Wait for expiry | ✅ Immediate blacklist |
| Role Update | ❌ Wait for expiry | ✅ Immediate re-auth |
| Server Storage | None | Minimal (version + blacklist) |

---

## 📜 License

This project is licensed under the MIT License — see [LICENSE](LICENSE) for details.

---

## 👤 Author

**ForcedScripter** — [GitHub](https://github.com/ForcedScripter)

---

> *Built as a demonstration for research on enhancing JWT security in distributed systems.*
