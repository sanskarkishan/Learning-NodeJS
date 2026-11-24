# Building a REST API

This project will build a REST API with endpoints to:

- `GET /users` — retrieve all users.
- `GET /users/1` — retrieve the user with ID `1`.
- `POST /users` — create a new user.
- `PATCH /users/1` — edit the user with ID `1`.
- `DELETE /users/1` — delete the user with ID `1`.

Got Mock data from mockaroo.com

## Named Middleware in Node.js (Express)

### What is middleware?

This project uses **Express**, a web framework for Node.js. In Express, middleware is a function that runs while a request is travelling through the app, before the final route sends a response.

Think of a request like a visitor moving through a building. Middleware is a checkpoint: it can inspect the visitor, do a task, and let them continue, or it can finish the visit by sending a response.

Middleware can be used to:

- Read and prepare request data.
- Log requests for debugging.
- Check whether a user is allowed to access a route.
- Handle errors.

Node.js itself does not have a special `middleware` keyword. Express provides the middleware pattern.

### What does “named middleware” mean?

A **named middleware** is simply a middleware function given a descriptive name. Naming it makes its purpose easier to understand and lets you reuse it.

```js
function requestLogger(req, res, next) {
    console.log(`${req.method} ${req.url}`);
    next();
}
```

The function receives three important arguments:

- `req` (request): information about the incoming request, such as its URL, method, and data.
- `res` (response): methods for sending a response back to the client.
- `next`: a function that tells Express to continue to the next middleware or matching route.

To use it, register it before the routes it should run for:

```js
app.use(requestLogger);
```

For example, place this after `const app = express();` and before the route definitions in `index.js`. Then each request that reaches the app will be logged before its route runs.

### Middleware already used in this project

This line in `index.js` registers Express's built-in middleware:

```js
app.use(express.urlencoded({ extended: false }));
```

It reads form data sent with the `application/x-www-form-urlencoded` content type and makes the parsed values available as `req.body`. That is why the `POST /api/users` route can read values such as `req.body.first_name`.

If a client sends JSON instead, register Express's JSON parser before the routes too:

```js
app.use(express.json());
```

### Continuing, responding, and order

- Call `next()` when the middleware is done and the request should continue.
- Send a response, such as `res.send(...)` or `res.json(...)`, when the middleware itself has finished handling the request. Do not call `next()` afterward for that request.
- Middleware runs in the order it is registered. Parsers and checks that routes depend on should be registered before those routes.
- If middleware neither sends a response nor calls `next()`, the request will wait and may appear to hang.

Middleware can be registered for the whole app with `app.use(...)`, or for one route:

```js
app.get('/api/users', requestLogger, (req, res) => {
    res.json(users);
});
```

In this route, `requestLogger` runs before the route handler.

### Using multiple middleware

You can give a route more than one middleware. Express runs them from left to right. Each middleware calls `next()` to pass the request to the next one:

```js
function requestLogger(req, res, next) {
    console.log(`${req.method} ${req.url}`);
    next();
}

function addRequestTime(req, res, next) {
    req.requestTime = new Date().toISOString();
    next();
}

app.get('/api/users', requestLogger, addRequestTime, (req, res) => {
    res.json({
        requestedAt: req.requestTime,
        users: users
    });
});
```

For a request to `/api/users`, Express first logs the request, then adds the current time to `req`, and finally runs the route handler. The route can use `req.requestTime` because the second middleware added it before calling `next()`. In this project, use this route example in place of the existing `GET /api/users` handler rather than adding a second handler for the same route.

### Middleware that handles errors

Error-handling middleware has four arguments: `(err, req, res, next)`. Register it after the routes so it can handle errors passed along by middleware or routes:

```js
function errorHandler(err, req, res, next) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
}

app.use(errorHandler);
```

Use `next(err)` in regular middleware to pass an error to error-handling middleware rather than continuing as if everything succeeded.

## HTTP Headers

### What are HTTP headers?

HTTP is the protocol a client (such as a browser) and a server use to communicate. An HTTP message contains a **start line**, **headers**, and sometimes a **body**:

```http
GET /api/users HTTP/1.1
Host: localhost:8000
Accept: application/json
```

This is an example of a request. `GET /api/users` identifies the method and path; `Host` and `Accept` are headers. There is no request body in this example.

Think of a message as a parcel: the **body** is the contents, and the **headers** are labels that describe the message or provide instructions. For example, `Content-Type` describes the body's format.

A response also has headers:

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

[{"id": 1, "first_name": "Asha"}]
```

`200 OK` is the response status, not a header. The blank line separates the headers from the body. These examples show HTTP/1.1 text format; HTTP/2 and HTTP/3 encode messages differently, but the concepts are similar.

Header names are case-insensitive, so `Content-Type` and `content-type` mean the same thing. Header values have rules specific to each header and are not necessarily case-insensitive. Some headers can appear more than once; do not assume every repeated header can be joined with commas (notably `Set-Cookie`).

### Request and response headers

The client sends **request headers** to give the server information about the request. The server sends **response headers** to describe the response or tell the client how to handle it. Some headers can appear in either direction.

| Header | Common direction | Purpose |
| --- | --- | --- |
| `Host` | Request | Identifies the requested host and, optionally, port. It is required in HTTP/1.1 requests. |
| `Accept` | Request | Says which response media types the client can understand, such as `application/json`. |
| `Content-Type` | Either | Describes the format of the message body, such as `application/json`. |
| `Content-Length` | Either | The body size in bytes, when known and sent. It is not necessarily the number of characters. |
| `Authorization` | Request | Carries credentials, often as `Bearer <token>`. |
| `Cookie` | Request | Sends applicable cookies back to the server. |
| `Set-Cookie` | Response | Asks the browser to store or update a cookie. |
| `Cache-Control` | Either | Provides caching instructions. |
| `Location` | Response | Gives a URL, commonly for a redirect or a newly created resource. |
| `User-Agent` | Request | Identifies the client software; it may be absent or misleading. |

#### `Content-Type` vs. `Accept`

These are easy to confuse:

- `Content-Type: application/json` says **the body I am sending is JSON**.
- `Accept: application/json` says **I would like a JSON response**.

For example, a client posting JSON can send both. The server still needs to parse and validate the body; a header alone does not make the data valid. A server may return `415 Unsupported Media Type` when it does not support the request's content type, or `406 Not Acceptable` when it cannot provide an acceptable response format.

In this project, `express.urlencoded({ extended: false })` parses URL-encoded form bodies, not JSON. To parse JSON, register `app.use(express.json())` before the routes. The existing `GET /api/users` route uses `res.json(users)`, so Express sets an appropriate JSON response content type.

### Try headers with this project

From the project directory, start the app with `npm start`. In another terminal, run:

```powershell
curl.exe -i -H "Accept: application/json" http://localhost:8000/api/users
```

`-H` adds a request header, and `-i` displays the response headers along with the body. Look for the status line and `Content-Type`. You can also use your browser's developer tools: open the **Network** tab, reload the page, select a request, and inspect its request and response headers.

The `Accept` header expresses a preference; it does not automatically make this route perform content negotiation or change the response.

### Reading and setting headers in Express

In an Express route or middleware, `req.get()` reads a request header. `res.set()` sets a response header:

```js
function showAcceptHeader(req, res, next) {
    console.log('Accept:', req.get('Accept'));
    res.set('X-Example', 'learning-headers');
    next();
}

app.use(showAcceptHeader); // Register before the routes.
```

If the request has no `Accept` header, `req.get('Accept')` returns `undefined`. This example is optional middleware, not a change required for the existing API. Set response headers **before** sending the response with `res.send()`, `res.json()`, or similar methods. You can check `res.headersSent` when diagnosing code that sends a response too early.

Express also exposes `req.headers`; in Node.js its header names are lowercase. Do not rely on clients to send a header, and validate any header value before using it.

### Custom headers and the `X-` prefix

A **custom header** is an application-specific header. You may see names like `X-Example` or `X-Request-Id`: `X-` was traditionally placed before the header name to show that it was non-standard. In the example above, `X-Example` is the header name and `learning-headers` is its value.

However, `X-` is **not required**, and the convention is deprecated for newly defined headers. For new designs, prefer an existing standard header when one fits, or choose a descriptive custom name without `X-`. Existing APIs may still require an `X-` header, so follow their documentation.

For example, a client could send `Learning-Example: hello`, and Express could read it with `req.get('Learning-Example')`. Both client and server must agree on what the header means. For browser requests to another origin, custom request headers may also require CORS preflight permission.

### Authentication and cookies

A common API request uses `Authorization: Bearer <token>`. The server must verify the token and check the user's permissions; simply receiving the header does not prove a user is authorized. Send credentials over HTTPS, and never put real tokens in source code or logs.

For cookie-based sessions, the server can send `Set-Cookie`; the browser later sends matching cookies in a `Cookie` request header. Cookie attributes include:

- `HttpOnly`: prevents JavaScript from reading the cookie through `document.cookie`; it does not prevent the browser from sending it.
- `Secure`: restricts sending the cookie to secure connections, typically HTTPS.
- `SameSite`: controls when cookies are sent with cross-site requests and can help reduce CSRF risk.
- `Path`, `Domain`, `Max-Age`, and `Expires`: control where or how long a cookie applies.

Cookies and bearer tokens need different protections. For example, cookie-based authentication may require CSRF protection; `SameSite` is not a replacement for a complete CSRF defense.

### CORS: requests from another origin

An **origin** consists of a scheme, host, and port. Browser JavaScript calling an API on another origin may be subject to Cross-Origin Resource Sharing (CORS). The server can return headers such as:

- `Access-Control-Allow-Origin`: which origin may read the response.
- `Access-Control-Allow-Methods` and `Access-Control-Allow-Headers`: what methods and request headers are permitted for a preflight.
- `Access-Control-Allow-Credentials`: whether a browser may expose a credentialed response to the calling script.

For some cross-origin requests, the browser first sends an `OPTIONS` **preflight** request to ask permission. For credentialed requests, the server must allow the specific origin rather than using `*` for `Access-Control-Allow-Origin`. If the allowed origin is selected dynamically, include `Vary: Origin` so caches distinguish responses by origin.

CORS is a browser-enforced access policy, not authentication or a firewall. Other clients can still send requests, so the server must enforce authentication and authorization itself.

### Caching and conditional requests

Caching lets a browser or another cache reuse a response instead of fetching it every time:

- `Cache-Control: max-age=60` allows a response to be considered fresh for 60 seconds, subject to other directives.
- `Cache-Control: no-cache` permits storage but requires validation before reuse. `no-store` tells caches not to store the request or response.
- `Cache-Control: private` prevents shared caches from storing a response; a private browser cache may still store it.
- `ETag` identifies a version of a representation. A client can send it back in `If-None-Match`; if the representation is unchanged, the server may reply `304 Not Modified` without a response body.
- `Last-Modified` and `If-Modified-Since` offer another way to check whether a representation changed.
- `Vary` tells caches which request headers affect the response, such as `Accept-Encoding` or `Origin`.

Choose caching rules carefully for user-specific or sensitive responses. Do not assume that `no-cache` means “do not store.”

### Security and other useful headers

| Header | Purpose or caution |
| --- | --- |
| `Content-Security-Policy` | Restricts which resources a browser may load for a page; the policy must match your application's needs. |
| `X-Content-Type-Options: nosniff` | Tells browsers not to guess certain resource types instead of using the declared content type. |
| `Strict-Transport-Security` | Tells browsers to use HTTPS for future requests to a host. Configure it only when HTTPS is correctly set up. |
| `Accept-Encoding` / `Content-Encoding` | Negotiate and identify compression, such as `gzip`. The encoded body must actually match the declared encoding. |
| `Retry-After` | Can tell a client when to retry, for example after a `429 Too Many Requests` or `503 Service Unavailable` response. |
| `Forwarded` / `X-Forwarded-For` | Can carry information added by proxies. Never trust values supplied directly by clients; configure trusted proxies carefully. |

Headers are not a substitute for HTTPS, input validation, authentication, or authorization. Avoid putting secrets in URLs or custom headers that may be logged, and do not expose sensitive details in response headers or error messages.

### Further reading

- [MDN: HTTP headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers)
- [MDN: HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching)
- [MDN: Cross-Origin Resource Sharing (CORS)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)
- [Express API reference](https://expressjs.com/en/5x/api.html)

## HTTP Response Status Codes

### What is a status code?

An HTTP response status code is a three-digit number that tells the client the outcome of a request. For example:

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":"User not found"}
```

Here, `404` is the status code, `Not Found` is its reason phrase, and the JSON is the response body. The status code is **not a header**. In HTTP/2 and HTTP/3, the status is represented differently and there is no HTTP/1.1-style reason phrase.

Think of the status as a short summary: the client can use the number to decide what to do next, while the body can explain the details. Clients should not rely on the reason phrase to determine the outcome.

### The five classes

The first digit tells you the general category:

| Class | Meaning | Example |
| --- | --- | --- |
| `1xx` | Informational: the request is being processed. | `100 Continue` |
| `2xx` | Successful: the request succeeded. | `200 OK` |
| `3xx` | Redirection or a cached response: further client action may be needed. | `301 Moved Permanently` |
| `4xx` | Client error: the request could not be fulfilled as sent. | `404 Not Found` |
| `5xx` | Server error: the server failed to fulfill a valid-looking request. | `500 Internal Server Error` |

### 1xx: Informational

These are interim responses, usually handled by the HTTP client or server rather than explicitly by an API route.

| Code | Meaning |
| --- | --- |
| `100 Continue` | The server is ready for the client to continue sending the request body. |
| `101 Switching Protocols` | The server agrees to switch protocols, for example during an HTTP/1.1 WebSocket upgrade. |
| `103 Early Hints` | The server sends preliminary headers, such as links to resources, before the final response. |

### 2xx: Success

| Code | Meaning and example |
| --- | --- |
| `200 OK` | The request succeeded. Common for a `GET` with a response body or an update that returns the updated data. |
| `201 Created` | A resource was created, such as a new user. A `Location` header can identify the new resource. |
| `202 Accepted` | The request was accepted for processing, but processing has not necessarily finished or succeeded. |
| `204 No Content` | The request succeeded and there is no response body, for example after a successful deletion. |
| `206 Partial Content` | The server is returning part of a representation, typically in response to a range request. |
| `207 Multi-Status` | A WebDAV response reports separate results for multiple operations or resources. |

`200`, `201`, and `204` are all successes, but they describe different outcomes. A `204` response must not contain a body.

### 3xx: Redirection and cache validation

| Code | Meaning and example |
| --- | --- |
| `301 Moved Permanently` | The resource has a permanent new URL, usually supplied in `Location`. Clients may change a `POST` to `GET`. |
| `302 Found` | A temporary redirect to the URL in `Location`. Clients may change a `POST` to `GET`. |
| `303 See Other` | Directs the client to another URL, usually using `GET`; useful after a form submission. |
| `304 Not Modified` | A conditional `GET` or `HEAD` can reuse a cached representation. It has no response body. |
| `307 Temporary Redirect` | A temporary redirect that preserves the request method and body. |
| `308 Permanent Redirect` | A permanent redirect that preserves the request method and body. |

Unlike the other codes in this table, `304` is for cache validation, not a redirect to a new URL. Redirects require care with sensitive data: do not redirect to an untrusted URL.

### 4xx: Client errors

| Code | Meaning and example |
| --- | --- |
| `400 Bad Request` | The request is malformed or otherwise invalid, such as invalid JSON syntax. |
| `401 Unauthorized` | Authentication is missing or invalid. Despite its name, this code concerns authentication; the server must send a `WWW-Authenticate` challenge. |
| `403 Forbidden` | The server understood the request but refuses it, for example because the authenticated user lacks permission. |
| `404 Not Found` | The requested resource does not exist, or the server is unwilling to reveal that it exists. |
| `405 Method Not Allowed` | The resource does not support the requested method. The response must include an `Allow` header listing supported methods. |
| `406 Not Acceptable` | The server cannot or will not provide a response matching the client's `Accept` preferences. |
| `408 Request Timeout` | The server did not receive a complete request in time. |
| `409 Conflict` | The request conflicts with the current resource state, for example a duplicate unique username. |
| `410 Gone` | The server knows that a resource is no longer available and expects the removal to be permanent. |
| `412 Precondition Failed` | A request precondition, such as an `If-Match` version check, failed. |
| `413 Content Too Large` | The request body is larger than the server is willing or able to process. |
| `415 Unsupported Media Type` | The server does not support the request body's format or content encoding. |
| `422 Unprocessable Content` | The server understands the content type and syntax, but cannot process the instructions, such as semantically invalid fields. |
| `429 Too Many Requests` | The client has sent too many requests. `Retry-After` may indicate when to try again. |

For validation errors, APIs commonly use either `400` or `422`; choose and document a consistent policy. A `404` for one missing user is different from a successful `GET` of a collection that happens to be empty: the latter can return `200` with `[]`.

### 5xx: Server errors

| Code | Meaning and example |
| --- | --- |
| `500 Internal Server Error` | An unexpected server-side failure occurred. |
| `501 Not Implemented` | The server does not support the functionality needed to fulfill the request. |
| `502 Bad Gateway` | A server acting as a gateway or proxy received an invalid response from an upstream server. |
| `503 Service Unavailable` | The server is temporarily unable to handle the request, such as during maintenance or overload. `Retry-After` may indicate when to retry. |
| `504 Gateway Timeout` | A gateway or proxy did not receive a timely response from an upstream server. |
| `505 HTTP Version Not Supported` | The server does not support the HTTP version used in the request. |

Log enough detail to investigate server errors, but send clients a safe message rather than stack traces, credentials, or internal implementation details.

### Sending status codes in Express

Express normally sends `200` when you call `res.json()` without setting a different status. Set the status **before** sending the response:

```js
res.status(200).json({ message: 'Request succeeded' });
res.status(404).json({ error: 'User not found' });
res.status(204).end(); // No response body.
```

Each line illustrates a separate response; do not send all three for the same request. `res.sendStatus(404)` is another option: it sends a short text response, rather than a JSON error object.

For example, the following route shows how to return either a user or `404`. It is an alternative to the existing `GET /api/users/:id` handler, not a second handler to add alongside it:

```js
app.get('/api/users/:id', (req, res) => {
    const id = Number(req.params.id);
    const user = users.find((item) => item.id === id);

    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }

    return res.status(200).json(user);
});
```

This is a teaching example, not a change to the running app. The current route does not explicitly return `404` for a missing user; the project's `PATCH` and `DELETE` handlers are also marked as pending. Do not assume an API follows recommended status codes until it implements them.

After successfully creating a resource, an API could respond like this, where `user` is the newly created user:

```js
res.location(`/api/users/${user.id}`).status(201).json(user);
```

Only send `201` after creation succeeds. For work that is merely queued, `202` may be more appropriate; provide a way to check progress if the API supports it.

### Choosing and checking a status

1. Decide whether the operation succeeded, needs a redirect, was rejected because of the request, or failed on the server.
2. Pick the most specific applicable code and include useful headers when required, such as `Allow` for `405`.
3. Give a clear response body when appropriate, but do not include one for `204` or `304`.
4. Document the possible responses so clients know what to expect. An error-shaped JSON body with status `200` is still an HTTP success to the client.

To see the current API's status and headers without changing data, start it with `npm start` and run:

```powershell
curl.exe -i http://localhost:8000/api/users
```

The browser's **Network** tab also shows response statuses. With JavaScript `fetch`, check `response.ok` or `response.status`: a `404` or `500` normally resolves the promise rather than rejecting it. Network failures can reject the promise.

### Further reading

- [MDN: HTTP response status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status)
- [IANA: HTTP status code registry](https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml)