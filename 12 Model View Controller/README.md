# MVC (Model–View–Controller)

## What is MVC?

**MVC** stands for **Model–View–Controller**. It is a way to organize an application into separate parts, each with a clear responsibility.

- **Model** works with the app’s data and rules.
- **View** presents information to the user.
- **Controller** receives requests, coordinates the work, and chooses what response to send.

Imagine a restaurant:

- The **customer** places an order.
- The **waiter** takes the order and coordinates with the kitchen.
- The **kitchen** prepares the food.
- The **menu and served meal** are what the customer sees.

In an MVC application, the controller is like the waiter, the model is like the kitchen and its ingredients, and the view is like the menu or served meal.

MVC is an organizational pattern, not a programming language or framework. It is commonly used with web frameworks such as Express, though Express does not require you to use MVC.

## Why use MVC?

Without a structure, an application can end up with request handling, database queries, and HTML all mixed together. That makes it harder to understand and change.

MVC helps by:

- Giving each part a clear job.
- Making code easier to find and maintain.
- Allowing the user interface and data logic to change more independently.
- Making testing easier because components are more separated.
- Helping a team work on different parts of an application.

MVC does **not** automatically make an application secure, fast, or well-designed. Those still depend on how the application is built.

## The three parts

### 1. Model

The **Model** handles application data and the rules for working with that data. It might read from or write to a database, or call another service.

Examples of model responsibilities:

- Find a product by ID.
- Save a new user.
- Check whether a product exists.
- Apply rules that belong to the data, such as a product price being non-negative.

A model should generally **not** decide how a page looks or read values directly from an HTTP request.

### 2. View

The **View** is the presentation shown to the user. For a server-rendered website, it is often a template that combines HTML with data supplied by the controller.

Examples:

- A page displaying a list of products.
- A form for creating an account.
- A page showing an order confirmation.

A view should generally focus on displaying information, not querying the database or containing business rules.

For an API, the response might be JSON instead of an HTML page. The view/presentation layer is then the code that shapes the response data.

### 3. Controller

The **Controller** handles an incoming request and coordinates the response.

A controller commonly:

1. Reads and checks request input.
2. Calls the model to get or change data.
3. Chooses a view or response format.
4. Sends the response, such as an HTML page, JSON, or an error status.

A controller should coordinate work rather than become a place for every database query and business rule.

## How a request moves through MVC

For example, a user opens `GET /products`:

1. The browser sends a request to the server.
2. A route matches the URL and HTTP method.
3. The route calls the appropriate controller function.
4. The controller asks the model for product data.
5. The model returns the data.
6. The controller passes that data to a view.
7. The view creates the HTML.
8. The server sends the response to the browser.

```text
Browser
  → Route
  → Controller
  → Model
  → Controller
  → View
  → Browser
```

For an API, the last steps may look like this:

```text
Controller → Model → Controller → JSON response → Client
```

## A small MVC example with Express

A possible project structure:

```text
my-app/
├── src/
│   ├── app.js
│   ├── routes/
│   │   └── productRoutes.js
│   ├── controllers/
│   │   └── productController.js
│   ├── models/
│   │   └── productModel.js
│   └── views/
│       └── products/
│           └── index.ejs
└── package.json
```

The folder names are a convention, not a requirement. A project may use a different structure.

### Model: `src/models/productModel.js`

This simple example uses an in-memory list. A real application would usually use a database.

```js
const products = [
  { id: 1, name: "Notebook", price: 4.5 },
  { id: 2, name: "Pen", price: 1.25 },
];

function findAll() {
  return products;
}

module.exports = { findAll };
```

The model provides product data. It does not know about Express requests or HTML.

### Controller: `src/controllers/productController.js`

```js
const productModel = require("../models/productModel");

function showProducts(req, res) {
  const products = productModel.findAll();

  res.render("products/index", { products });
}

module.exports = { showProducts };
```

The controller asks the model for data and passes it to the view.

### Route: `src/routes/productRoutes.js`

```js
const express = require("express");
const productController = require("../controllers/productController");

const router = express.Router();

router.get("/", productController.showProducts);

module.exports = router;
```

A **route** maps an HTTP method and URL to a handler. Routes are often kept in their own files in MVC-style projects, but routes are not one of MVC’s three named parts.

### View: `src/views/products/index.ejs`

```html
<h1>Products</h1>

<ul>
  <% products.forEach((product) => { %>
    <li>
      <%= product.name %> — $<%= product.price.toFixed(2) %>
    </li>
  <% }) %>
</ul>
```

The view receives `products` from the controller and displays them.

### Connect the route: `src/app.js`

```js
const express = require("express");
const productRoutes = require("./routes/productRoutes");

const app = express();

app.set("view engine", "ejs");
app.set("views", "./src/views");

app.use("/products", productRoutes);

module.exports = app;
```

With the application started by a server, visiting `/products` runs the example flow and displays the product list. You would need to install and configure Express and EJS in your project for this example to run.

## MVC and CRUD

Many applications let users perform **CRUD** operations:

- **Create**: add a record.
- **Read**: view or find records.
- **Update**: change a record.
- **Delete**: remove a record.

For example, a product feature might have routes for listing products, showing one product, creating one, updating one, and deleting one. Each route can call a controller, which uses the model to access data and then sends a view or API response.

The exact route names and HTTP methods depend on the application’s design.

## MVC in websites and APIs

### Server-rendered website

The controller commonly gets data from the model and renders a template:

```js
res.render("products/index", { products });
```

### JSON API

The controller commonly returns JSON:

```js
res.json(products);
```

Both can use MVC-style separation. An API may not have HTML template files, but it still needs a presentation step that shapes its response.

## What MVC is not

- **MVC is not a framework.** Express is a framework; MVC is a way to organize code.
- **Routes are not one of the three MVC parts.** They connect URLs and HTTP methods to controller functions.
- **Middleware is not one of the three MVC parts.** It handles work such as parsing requests, checking authentication, or logging.
- **A database is not the Model itself.** The model is application code that works with data; it may use a database.
- **MVC does not mean every file must be huge or every feature needs a separate folder.** Keep the organization useful for the size of the application.

## Good practices

- Keep each component’s responsibility clear.
- Keep HTTP-specific work, such as reading `req.params`, in the route/controller area.
- Put data access and data-related rules in an appropriate model or service.
- Keep views focused on presenting data.
- Validate user input on the server; do not rely only on browser-side checks.
- Handle missing records and failures deliberately. For example, return an appropriate “not found” response when an ID does not exist.
- Do not expose passwords, private fields, or internal error details in a response.
- Use the application’s existing error-handling conventions instead of hiding errors.
- Test important behavior at the model, controller, and request/route levels as appropriate.
- Avoid putting all application logic into one controller. If a controller grows too large, move reusable business operations into a suitable service or model layer.

## Common beginner mistakes

### Putting everything in the controller

Controllers that query the database, enforce every business rule, format HTML, and handle every error become difficult to understand. Keep the controller focused on coordinating the request.

### Putting database queries in the view

A view should display data it receives. It should not be responsible for fetching that data.

### Treating user input as trustworthy

Users can send unexpected or invalid values. Validate inputs on the server and handle invalid data safely.

### Making the model depend on Express

A model should not normally need `req` or `res`. Keeping it independent of Express makes it easier to reuse and test.

### Creating too many layers too soon

Separation is useful, but a tiny application does not need unnecessary folders and abstractions. Start with clear responsibilities and add structure as the application grows.

## Quick summary

| Part | Main responsibility | Example |
|---|---|---|
| Model | Work with data and data-related rules | Find all products |
| View | Present data | Render a product list |
| Controller | Coordinate request, data, and response | Get products and render a page |
| Route | Map URL and HTTP method to a handler | `GET /products` |
| Middleware | Run shared request/response work | Parse JSON or check authentication |

The key idea is: **separate data, presentation, and request coordination so each part has a clear job.**