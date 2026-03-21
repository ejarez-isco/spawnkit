# Authentication System

SpawnKit's authentication system provides Google OAuth integration, JWT session management, and LemonSqueezy billing integration.

## Core Files

**Authentication:**
- `auth.js` — Main authentication module (Google OAuth, JWT token management)
- `patch-auth.js` — Runtime authentication patches and middleware
- `login.html` — Login page UI with Google OAuth flow

**Billing Integration:**
- `billing.js` — LemonSqueezy billing integration for subscription management

**Testing:**
- `auth.test.js` — Authentication module tests
- `billing.test.js` — Billing integration tests

**Configuration:**
- `env-template.txt` — Required environment variables template
- `integration-guide.md` — Detailed integration guide (comprehensive setup instructions)

## Features

**OAuth Flow:**
- Google OAuth 2.0 integration
- JWT token generation and validation
- Session persistence and refresh
- Secure token storage

**Billing Management:**
- LemonSqueezy webhook handling
- Subscription status tracking
- Payment processing integration
- License validation

**Security:**
- CSRF protection
- Secure session management
- Token expiration handling
- Environment-based configuration

## Setup Requirements

Copy `env-template.txt` to `.env` and configure the required variables for Google OAuth and LemonSqueezy integration. See `integration-guide.md` for detailed setup instructions including OAuth app configuration and webhook setup.

## Testing

Run the test suites to verify authentication and billing functionality:
```bash
npm test auth.test.js
npm test billing.test.js
```

The authentication system is designed to be modular and can be extended with additional OAuth providers or billing systems as needed.