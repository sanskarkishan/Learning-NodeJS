# Stateless Authentication

In stateful authentication, the server creates a session for each logged-in user and keeps session data in its memory. This can use a significant amount of memory, and sessions stored only in memory are lost when the server restarts. In a multi-server setup, each server would also need access to the same session store.

Stateless authentication avoids keeping session state on the server. After a successful login, the server creates a signed token, such as a JSON Web Token (JWT), containing the user's identity and relevant claims. The client sends this token with later requests, and the server verifies its signature and any configured expiry to authenticate the user.

## How the flow works

1. The client sends the user's email and password to the server's login endpoint.
2. The server checks the credentials. If they are valid, it creates and signs a JWT with a small amount of information, such as the user's ID and email.
3. The server places the token in a `uid` cookie. The browser sends that cookie with later requests to protected endpoints.
4. For each protected request, the server verifies the token's signature and any configured expiry. If valid, it uses the claims (for example, the user ID) to handle the request; it does not need to look up a server-side login session.

```text
Browser                                  Server
  |                                         |
  |-- POST /user/login (email, password) -->|
  |                                         | Find user and check credentials
  |                                         | jwt.sign(user claims, secretKey)
  |<---------- Set-Cookie: uid=<JWT> --------|
  |                                         |
  |-- GET /employees (uid cookie) --------->|
  |                                         | jwt.verify(token, secretKey)
  |                                         | Continue if token is valid
  |<------------- employees page -----------|
```

## Functions used in this project

The project uses the `jsonwebtoken` package in `services/auth.js`. `jwt.sign(payload, secretKey)` creates a signed token. The project wraps this in `setUser(user)`:

```js
function setUser(user) {
  return jwt.sign(
    {
      _id: user.id,
      email: user.email,
    },
    secretKey,
  );
}
```

The token's decoded payload contains the claims passed to `jwt.sign`, for example:

```json
{
  "_id": "user-123",
  "email": "user@example.com"
}
```

`jwt.verify(token, secretKey)` checks that the token was signed with the expected key and returns its decoded claims. The project's `getUser(token)` wraps this function:

```js
function getUser(token) {
  if (!token) return null;
  return jwt.verify(token, secretKey);
}
```

In `handleUserLogin`, the project calls `setUser(user)` and sends the returned token to the browser with `res.cookie("uid", token)`. On later requests, `cookie-parser` makes that cookie available as `req.cookies.uid`. The `restrictTologgedinUserOnly` middleware passes it to `getUser`; if verification succeeds, the decoded claims are assigned to `req.user` and the request continues. The `/employees` route uses this middleware. The employee handler then loads employee records from MongoDB; it does not fetch the user again.

A JWT is signed, not necessarily encrypted, so its payload can generally be read by whoever has the token. Do not put passwords or other secrets in it.

## Current project notes

- The signing key is hard-coded in `services/auth.js`. Move it to an environment variable and keep it private; all server instances must use the same key.
- The project does not pass an expiry option to `jwt.sign`, so these JWTs have no `exp` claim and do not expire automatically.
- A missing `uid` cookie redirects to `/login`. However, `jwt.verify` throws for an invalid or tampered token, and the middleware does not catch that error, so it does not reach its `if (!user)` redirect for that case.
- The `uid` cookie is set without options such as `httpOnly`, `secure`, or `sameSite`, and there is no logout route that clears it.
- Signup stores the submitted password directly, and login compares it directly. A real application should hash passwords with a password-hashing library and verify the hash at login.

Because the server does not need to look up an in-memory session, stateless authentication can reduce server-side storage and makes it easier to handle requests across multiple servers. A token remains verifiable after a server restart as long as the server uses the same signing key.

Because this project has no token denylist, clearing the cookie only removes it from that browser; it does not invalidate a copied JWT. A real application that needs immediate revocation should use a revocation mechanism, such as a token denylist, or use short-lived access tokens.