# Authentication

## What is authentication?

**Authentication** is the process of verifying who a user is. For example, when you log in to a website with your email and password, the application checks your credentials before recognizing you as that user.

Authentication helps an application protect accounts and identify who is making a request.

## How does it work?

A typical login process looks like this:

1. A user enters their email and password.
2. The server looks up the user and verifies the password against a securely stored password hash.
3. If the credentials are valid, the server creates an authenticated session or issues a token.
4. On later requests, the application verifies the session or token to recognize the user.

Other authentication methods include one-time codes, passkeys, and signing in through an identity provider. Multi-factor authentication combines more than one type of evidence to verify a user's identity.

## Authentication vs. authorization

- **Authentication** answers: "Who are you?"
- **Authorization** answers: "What are you allowed to do?"

For example, logging in identifies a user (authentication). Checking whether that user can delete a post is authorization.

## Authentication patterns

Applications commonly maintain authentication using a **stateful** or **stateless** pattern.

### Stateful authentication

With stateful authentication, the server stores session information after a user logs in:

1. The server verifies the user's credentials and creates a session in a server-side store.
2. The server sends a session ID to the browser, usually in a cookie.
3. On later requests, the browser sends the session ID, and the server looks up the session to identify the user.
4. Logging out can invalidate the session in the server-side store.

Sessions are straightforward to revoke, but they require storage and a way for multiple server instances to access the same session data.

**Stateful authentication flow:**

```text
Client                                  Server
  |                                       |
  |-- Login: username and password ------>|
  |                                       |-- Verify credentials
  |                                       |-- Store session: 93290 -> user
  |<-- Set-Cookie: sessionId=93290 -------|
  |                                       |
  |-- GET /users ------------------------>|
  |   Cookie: sessionId=93290            |-- Look up 93290 in session store
  |                                       |-- Check session and permissions
  |<-- Response: list of users -----------|   (if valid and authorized)
```

The session ID `93290` is only an illustration. Real session IDs must be unpredictable, and a valid session alone does not grant permission to see all users.

**Example:** After a successful login, the server stores a session linking a session ID to a user and sends the ID in a cookie:

```http
Set-Cookie: sessionId=<session-id>; HttpOnly; Secure; SameSite=Lax
```

The browser sends the cookie on a later request:

```http
GET /profile HTTP/1.1
Cookie: sessionId=<session-id>
```

The server looks up `<session-id>` in its session store to find the user.

#### How is the session ID transferred?

The server can send the session ID to the client after login in different ways:

- **Cookie:** The server sends a `Set-Cookie` response header, as shown above. The browser then automatically sends the cookie with matching requests. Use `HttpOnly`, `Secure`, and an appropriate `SameSite` setting; cookie-based authentication also needs protection against cross-site request forgery (CSRF).
- **Response body:** The server can return the ID in JSON, for example `{"sessionId": "<session-id>"}`. The client must then send it with later requests.
- **Response header:** The server can send a header such as `X-Session-Id: <session-id>`. The client reads it and sends the ID with later requests.

For the last two approaches, a client could send the session ID in a request header:

```http
GET /users HTTP/1.1
X-Session-Id: <session-id>
```

The server looks up the ID in its session store, regardless of how it was transferred. A session ID is a credential, not the user's ID: keep it secret, use HTTPS, and do not put it in a URL. IDs accessible to browser JavaScript can be exposed by cross-site scripting (XSS).

For **server-side rendered websites**, cookies are a common choice because browsers send them automatically with matching requests. For **REST APIs**, clients often explicitly send credentials in headers, such as an `Authorization` header. These are conventions, not strict rules: an API can also use cookies, depending on the client and security requirements.

#### Express authentication middleware flow

In Express, authentication middleware can run before a protected route handler:

1. The client sends a request with a session ID in a cookie, such as `sessionId=<session-id>`.
2. The middleware reads the cookie and checks the session ID against the server's session store.
3. If the session is valid, the middleware can attach the user to `req` and call `next()` to continue to the next middleware or route handler.
4. If the session is missing, invalid, or expired, the middleware rejects the request, typically with a `401 Unauthorized` response. The protected handler does not run.
5. After any required authorization checks, the route handler processes the request and sends a response.

```text
Client: GET /users + session cookie
                 |
                 v
      Authentication middleware
      Read cookie and check session
                 |
        +--------+--------+
        |                 |
     Valid            Missing or invalid
        |                 |
     next()           401 response
        |
        v
  Authorization check
        |
        v
  /users route handler
        |
        v
  Response to client
```

Cookie parsing or session middleware must run before the authentication middleware if it depends on them. An authenticated user without permission should receive a `403 Forbidden` response instead of reaching the protected handler.

### Stateless authentication

With stateless authentication, the server does not need to look up a session for each request. Instead, it issues a credential containing the information needed to identify the user, such as a signed JSON Web Token (JWT):

1. The server verifies the user's credentials and issues a signed token.
2. The client sends the token with later requests, often in the `Authorization: Bearer <token>` header.
3. The server verifies the token's signature and checks its expiry and other required claims before trusting it.

This avoids a session lookup on each request, but an issued token is harder to revoke before it expires without adding server-side state. Short-lived tokens can limit that risk. A JWT is not necessarily encrypted, so do not put sensitive information in its payload.

**Example:** After a successful login, the server gives the client a signed JWT. The client sends it on a later request:

```http
GET /profile HTTP/1.1
Authorization: Bearer <signed-jwt>
```

The server verifies the token's signature, expiry, and required claims to identify the user without looking up a session.

### Key difference

| Stateful | Stateless |
| --- | --- |
| Session data is stored on the server. | Authentication data is carried in the credential. |
| Each request typically requires a session lookup. | Each request verifies the credential without a session lookup. |
| A session can be invalidated in the store. | Early token revocation generally requires additional state. |

Cookies and tokens describe how credentials are carried, not the pattern by themselves: a cookie can carry either a session ID or a token.

## Basic security practices

- Never store passwords as plain text; use a dedicated password-hashing algorithm such as Argon2 or bcrypt.
- Use HTTPS to protect credentials and session information in transit.
- Protect sessions and tokens, and provide a way to log out or revoke access.
- Use multi-factor authentication when appropriate.

## How authentication works in this app

This app uses **stateful, cookie-based authentication**. Sessions are kept in server memory and the browser holds only a random session ID.

### Files involved

| File | Role |
| --- | --- |
| `models/user.js` | `User` schema (`name`, `email`, `password`) stored in the `Auth` MongoDB database. |
| `controllers/user.js` | `handleUserSignup` creates a user. `handleUserLogin` verifies credentials and creates a session. |
| `services/auth.js` | In-memory `Map` of `sessionId -> user` with `setUser` and `getUser`. |
| `middlewares/auth.js` | `restrictTologgedinUserOnly` protects routes by checking the session cookie. |
| `routes/employee.js` | `GET /employees`, protected by the middleware. |
| `index.js` | Registers `cookie-parser`, so `req.cookies` is available to the middleware. |

### Signup

1. The user submits the form at `/signup`, which sends `POST /user`.
2. `handleUserSignup` saves the name, email, and password with `User.create`.
3. The user is redirected to `/`.

### Login

1. The user submits the form at `/login`, which sends `POST /user/login`.
2. `handleUserLogin` looks up a user with `User.findOne({ email, password })`.
3. If no user matches, the login page is rendered again with the error "Invalid Username or Password".
4. If a user matches:
   - A random session ID is generated with `uuid` (`uuidv4()`).
   - `setUser(sessionId, user)` stores it in the in-memory `Map`.
   - The server sends it to the browser with `res.cookie("uid", sessionId)`.
   - The user is redirected to `/employees`.

### Protected requests

```text
Browser                                   Server
  |-- GET /employees (Cookie: uid=...) --->|
  |                                        |-- cookie-parser fills req.cookies
  |                                        |-- restrictTologgedinUserOnly:
  |                                        |     no cookie        -> redirect /login
  |                                        |     unknown session  -> redirect /login
  |                                        |     valid session    -> req.user = user, next()
  |<-- Employees table --------------------|
```

1. The browser automatically sends the `uid` cookie.
2. `restrictTologgedinUserOnly` reads `req.cookies.uid`.
3. If the cookie is missing, or `getUser` finds no session for it, the user is redirected to `/login`.
4. Otherwise the user is attached to `req.user`, `next()` runs, and the route handler loads and renders the employees.

Only `/employees` is protected. `/`, `/signup`, and `/login` are public.

### Limitations of the current implementation

- **Passwords are stored and compared as plain text.** Hash them with bcrypt or Argon2 before real use.
- **Sessions live in memory.** They are lost when the server restarts and are not shared between multiple server instances. Use a persistent store such as Redis or MongoDB for production.
- **The `uid` cookie has no security flags.** Add `httpOnly`, `secure` (over HTTPS), and `sameSite`, and consider an expiry.
- **There is no logout.** A session stays valid until the server restarts. Add a route that deletes the session from the `Map` and clears the cookie.
- **Sessions never expire.**
- **Duplicate emails are not handled on signup.** The unique index on `email` makes `User.create` throw an error that is not caught.