# MongoDB: A Developer's Guide

MongoDB is a document database. It stores data as flexible, JSON-like documents rather than rows in fixed tables. It is often used by Node.js applications because application objects map naturally to MongoDB documents, but the same database concepts apply in any language.

This guide covers the essentials developers need to design, query, secure, and operate MongoDB-backed applications.

## 1. The basic vocabulary

| MongoDB | Relational database equivalent (roughly) |
| --- | --- |
| Database | Database |
| Collection | Table |
| Document | Row / record |
| Field | Column / attribute |
| Index | Index |
| Aggregation pipeline | Query and reporting pipeline |

A collection contains documents. Documents are stored in BSON, a binary representation of JSON that supports additional types such as `ObjectId`, dates, and binary data.

```javascript
{
  _id: ObjectId("665f1a2b3c4d5e6f708192a3"),
  name: "Keyboard",
  price: 49.99,
  tags: ["accessories", "computer"],
  inStock: true,
  createdAt: ISODate("2025-01-15T10:00:00.000Z")
}
```

Documents in a collection do not have to contain exactly the same fields. This flexibility is useful when requirements evolve, but it does not mean data should be unstructured: decide on field names, types, validation rules, and relationships deliberately.

Every document has a unique `_id`. If one is not supplied, MongoDB creates an `ObjectId`. ObjectIds are identifiers, not secrets or authorization checks. An ID in a URL must not be treated as proof that a caller may access that document.

## 2. Install and connect

You can run MongoDB locally or use a managed service such as MongoDB Atlas. For local development, install MongoDB Community Server and its shell (`mongosh`), or run a local MongoDB-compatible development environment. Atlas provides a hosted cluster; create a database user, configure network access, and copy the application's connection string from the Atlas UI.

Do not put a real connection string in source code or commit it to Git. Store it in an environment variable, and restrict credentials and network access to what the application needs.

For the official Node.js driver:

```sh
npm install mongodb dotenv
```

Create a `.env` file for local development and add it to `.gitignore`:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DATABASE=store
```

For Atlas, use the `mongodb+srv://` URI supplied for your cluster and replace its placeholders with the appropriate database user and options. URL-encode special characters in a username or password when required. Never paste production credentials into a README, issue, log, or chat.

The official driver example below uses CommonJS, as in this Node.js project:

```javascript
require("dotenv").config();

const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DATABASE;

if (!uri || !databaseName) {
  throw new Error("MONGODB_URI and MONGODB_DATABASE must be configured");
}

const client = new MongoClient(uri);

async function main() {
  await client.connect();
  const db = client.db(databaseName);
  const products = db.collection("products");

  const result = await products.insertOne({
    name: "Keyboard",
    price: 49.99,
    inStock: true,
    createdAt: new Date(),
  });

  console.log("Created product:", result.insertedId);
}

main()
  .catch((error) => {
    console.error("MongoDB operation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await client.close();
  });
```

In a long-running web server, create and connect one `MongoClient` during application startup, reuse its connection pool for requests, and close it during graceful shutdown. Do not create a new client for every request. In serverless environments, follow the platform's guidance for reusing clients between invocations.

## 3. Use `mongosh`

`mongosh` is the MongoDB shell, useful for learning, inspecting data, and running administrative commands:

```javascript
show dbs
use store
show collections

db.products.insertOne({
  name: "Keyboard",
  price: 49.99,
  inStock: true
})

db.products.find({ inStock: true })
db.products.findOne({ name: "Keyboard" })
```

A database or collection may not appear in the database listing until it contains data.

## 4. CRUD: create, read, update, and delete

The Node.js driver exposes collection methods for common operations:

```javascript
const products = db.collection("products");

// Create one document
const created = await products.insertOne({
  name: "Mouse",
  price: 24.99,
  inStock: true,
});

// Read matching documents
const available = await products
  .find({ inStock: true })
  .project({ name: 1, price: 1 })
  .sort({ price: 1 })
  .limit(20)
  .toArray();

// Read one document by its identifier
const { ObjectId } = require("mongodb");
const product = await products.findOne({
  _id: new ObjectId(productId),
});

// Change selected fields
const updated = await products.updateOne(
  { _id: new ObjectId(productId) },
  { $set: { price: 22.99 }, $currentDate: { updatedAt: true } }
);

// Delete a matching document
const deleted = await products.deleteOne({
  _id: new ObjectId(productId),
});
```

Important details:

- `find()` returns a cursor; use cursor operations such as `toArray()`, `limit()`, and `project()` rather than loading an unbounded collection into memory.
- An ID received over HTTP is a string. Validate it and convert it to an `ObjectId` before querying if the stored `_id` is an ObjectId. Invalid IDs should produce a client error, not an unhandled server error.
- Inspect operation results. For example, `matchedCount` and `modifiedCount` from `updateOne()` and `deletedCount` from `deleteOne()` tell you whether a document matched or changed.
- `insertOne()` returns the generated identifier in `insertedId`; `insertMany()` returns inserted identifiers. Handle duplicate-key and validation errors explicitly.
- Use `insertMany()` for batches instead of issuing many individual inserts when that fits the operation.

### Query filters and operators

Filters describe which documents should match:

```javascript
// Equality
{ category: "accessories" }

// Comparison
{ price: { $gte: 20, $lt: 100 } }

// Combine conditions
{ inStock: true, price: { $lt: 100 } }

// Logical alternatives
{ $or: [{ category: "audio" }, { featured: true }] }

// Match an array containing a value
{ tags: "wireless" }

// Match a nested field using dot notation
{ "address.city": "Toronto" }
```

Common query operators include `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`, `$and`, `$or`, `$exists`, and `$regex`. Validate user-supplied filter values and build filters from an explicit allowlist; do not pass arbitrary request objects straight into a query.

### Update operators

Use update operators to make targeted changes:

```javascript
await products.updateOne(
  { _id: productId },
  {
    $set: { price: 19.99 },
    $inc: { inventory: -1 },
    $addToSet: { tags: "sale" },
    $currentDate: { updatedAt: true },
  }
);
```

Useful operators include:

- `$set` and `$unset`: set or remove fields.
- `$inc`: increment or decrement a number atomically.
- `$push` and `$addToSet`: add an array item (allowing duplicates with `$push`, avoiding duplicates with `$addToSet`).
- `$pull`: remove matching array items.
- `$currentDate`: set a date field to the current time.

`updateOne()` changes only one matching document; `updateMany()` changes all matching documents. Use `upsert: true` only when creating a missing document is intended:

```javascript
await products.updateOne(
  { sku: "KB-100" },
  { $set: { name: "Keyboard", price: 49.99 } },
  { upsert: true }
);
```

An upsert can create duplicates if the lookup field is not unique. Add a unique index when the data rule requires uniqueness.

## 5. Design your documents around access patterns

MongoDB schema design starts with the application's queries and update patterns. Identify what the app reads together, how much data each operation should return, and which data changes together.

### Embed related data when it belongs together

Embedding stores related values inside one document:

```javascript
{
  _id: ObjectId("..."),
  customerName: "Avery",
  shippingAddress: {
    city: "Toronto",
    country: "Canada"
  },
  items: [
    { productId: ObjectId("..."), name: "Keyboard", quantity: 1 },
    { productId: ObjectId("..."), name: "Mouse", quantity: 2 }
  ]
}
```

Embedding is often a good choice when related data is read together, is bounded in size, and should be updated with its parent. It can reduce the need for joins and supports atomic updates to a single document.

### Reference independently managed or unbounded data

References store another document's identifier:

```javascript
{
  _id: ObjectId("..."),
  customerId: ObjectId("..."),
  status: "pending",
  createdAt: new Date()
}
```

Use references when data is large, grows without a practical bound, is shared by many documents, or is queried and updated independently. MongoDB does not automatically enforce foreign-key constraints; your application must define and preserve relationship rules. The `$lookup` aggregation stage can combine data from collections when needed.

Avoid arrays that grow forever, such as storing every event for a user in one document. Consider a separate collection, retention policy, or bounded subset instead. MongoDB documents also have a maximum BSON document size, so do not treat a document as an unlimited container.

### Validate the schema

Flexible schemas are not a reason to accept inconsistent data. Validate request input in the application and consider MongoDB collection validation for important data constraints. A collection validator can enforce required fields and BSON types even when writes come from more than one code path.

Keep field names and types consistent. For example, do not store a price as a number in some documents and as a string in others. Plan schema changes and migrations when existing documents need to be updated.

## 6. Atomicity, consistency, and transactions

An individual document write is atomic: readers do not see a half-applied update to that document. Prefer a data model that lets an operation update related state in one document when that is natural and bounded.

Multi-document transactions are available on replica sets and sharded clusters. Use them when a business operation truly needs several writes to commit or roll back together. Transactions add coordination and cost; they are not a substitute for thoughtful data modeling. Keep transactions short, handle transient transaction errors according to the driver's guidance, and do not assume a transaction can be used on every deployment configuration.

MongoDB offers configurable read and write concerns. These control acknowledgement and visibility guarantees. The defaults are suitable for many applications, but financial, inventory, and other correctness-sensitive workflows should choose and document guarantees intentionally.

## 7. Indexes and query performance

An index helps MongoDB find and order matching data without scanning every document. Indexes improve some reads but use storage and make writes more expensive because the index must also be updated.

Create indexes to support real queries, and verify those queries with `explain()`:

```javascript
// A unique index enforces one document per SKU
await products.createIndex({ sku: 1 }, { unique: true });

// A compound index can support filtering by category and sorting by price
await products.createIndex({ category: 1, price: 1 });

// Inspect the query plan
db.products.find({ category: "accessories" }).sort({ price: 1 }).explain("executionStats")
```

Index guidelines:

- Index fields used frequently for filtering, sorting, or joins.
- A compound index's field order matters. Design it for the actual query patterns; equality fields commonly come before sort or range fields.
- A unique index is the database-level way to enforce uniqueness. Existing duplicates can prevent index creation.
- Too many indexes slow writes and consume disk and memory. Remove indexes that are no longer useful.
- Use `explain("executionStats")` to inspect examined documents, returned documents, and the winning plan. A query returning few rows after scanning many documents may need a better index or a more selective filter.
- Do not create an index for every field without evidence. Measure representative workloads.

For pagination, use a stable sort and a bounded page size. `skip()` is convenient for small offsets but can become inefficient for deep pages. For large collections, use range-based pagination (for example, continue after the last `_id` or sort key from the previous page).

## 8. Aggregation

An aggregation pipeline transforms documents through ordered stages. It is useful for filtering, projecting, grouping, sorting, joining, and computing results on the server:

```javascript
const totalsByCategory = await products.aggregate([
  { $match: { inStock: true } },
  {
    $group: {
      _id: "$category",
      productCount: { $sum: 1 },
      averagePrice: { $avg: "$price" },
    },
  },
  { $sort: { productCount: -1 } },
]).toArray();
```

Common stages include `$match` (filter), `$project` (shape fields), `$group` (summarize), `$sort`, `$limit`, `$skip`, `$unwind` (expand array elements), and `$lookup` (join another collection). Put selective `$match` stages early when possible and index fields used by the pipeline. Aggregation pipelines are not a replacement for limiting results or checking resource usage.

## 9. Reliability and error handling

- Connect during startup and fail startup clearly if the application cannot function without the database.
- Reuse the driver's connection pool. Set pool and timeout options based on observed load and deployment limits, not guesses.
- Use `try`/`catch` around asynchronous database work and pass failures to the application's centralized error handler. Do not turn database errors into successful empty results.
- Treat duplicate-key errors, validation errors, missing documents, timeouts, and connectivity failures as distinct cases where the application needs different behavior.
- Do not retry every operation blindly. Retrying a write can create duplicate effects unless the operation is idempotent or protected with a unique key.
- Use graceful shutdown to stop accepting work, finish or cancel in-flight work as appropriate, and close the MongoDB client.
- Set sensible limits for query results, request sizes, and execution timeouts to avoid unbounded work.

## 10. Security essentials

- Use a dedicated database user for each application or environment, with only the permissions it needs. Do not use an administrative account from application code.
- Protect credentials with a secret manager or environment configuration. Rotate exposed credentials and never commit `.env` files.
- Use TLS for network connections, especially to hosted or remote databases. Follow the provider's recommended connection settings.
- Restrict network access with firewall or Atlas network access rules. Do not expose a database port to the public internet without a deliberate, secure architecture.
- Authenticate and authorize at the application layer. Check that the signed-in user may access the specific record; knowing its `_id` is not authorization.
- Validate and allowlist request fields. Never accept arbitrary MongoDB operators, filters, sort specifications, or update documents from an untrusted client.
- Avoid logging connection strings, credentials, personal data, or full documents containing sensitive information.
- Keep MongoDB and the Node.js driver updated, and review access and audit needs for the data you store.

## 11. Backups and operations

For production, define backup frequency, retention, encryption, access controls, and recovery objectives. A backup is only useful if restoration has been tested. Managed services often provide backup and point-in-time recovery options; self-managed deployments need an explicit backup and restore plan.

Monitor connection health, operation latency, query patterns, storage, memory, replication lag (for replica sets), and errors. Use the provider's monitoring tools or MongoDB's operational tooling. Investigate slow queries using query statistics and `explain()` rather than adding indexes blindly.

A replica set provides redundant copies and supports automatic failover; it is not a backup. Sharding distributes data across servers for workloads that need horizontal scale, but adds operational complexity. Start with a simple deployment and scale based on measured needs.

## 12. MongoDB driver or Mongoose?

The **MongoDB Node.js driver** is the official low-level client. It provides direct access to MongoDB operations and types, with no ODM schema layer.

**Mongoose** is an Object Data Modeling (ODM) library built on top of the driver. It adds application-level schemas, casting, validation, middleware, and model APIs. These features can help organize an application, but do not replace database indexes, access controls, query understanding, or MongoDB's own collection validation.

Choose the driver for direct control and fewer abstractions, or Mongoose when its model and validation conventions fit the project. Either way, learn the underlying MongoDB query and data-modeling behavior.

## 13. Common mistakes to avoid

- Treating MongoDB as a relational database and forcing every relationship into a separate collection, or embedding every related record without considering growth.
- Assuming flexible documents mean fields can have inconsistent types or names.
- Returning an entire collection or an unbounded cursor to an API client.
- Forgetting that an `ObjectId` and a string containing the same characters are different BSON values.
- Using `findOne()` when the filter is not unique and assuming it selects a particular document.
- Assuming a reference is automatically enforced like a relational foreign key.
- Creating indexes without checking the workload, or assuming an index will always be chosen.
- Putting passwords, API keys, or sensitive personal data into logs or source control.
- Assuming replication replaces backups or that a transaction is needed for every multi-step workflow.
- Passing client-controlled objects directly into MongoDB filters or updates.

## 14. Quick reference

| Task | Shell | Node.js driver |
| --- | --- | --- |
| Insert one | `db.products.insertOne(doc)` | `await products.insertOne(doc)` |
| Find many | `db.products.find(filter)` | `await products.find(filter).toArray()` |
| Find one | `db.products.findOne(filter)` | `await products.findOne(filter)` |
| Update one | `db.products.updateOne(filter, update)` | `await products.updateOne(filter, update)` |
| Delete one | `db.products.deleteOne(filter)` | `await products.deleteOne(filter)` |
| Create index | `db.products.createIndex({ sku: 1 })` | `await products.createIndex({ sku: 1 })` |
| Aggregate | `db.products.aggregate(pipeline)` | `await products.aggregate(pipeline).toArray()` |

## Further reading

- [MongoDB Manual](https://www.mongodb.com/docs/manual/)
- [MongoDB Node.js Driver documentation](https://www.mongodb.com/docs/drivers/node/current/)
- [MongoDB Atlas documentation](https://www.mongodb.com/docs/atlas/)
- [Mongoose documentation](https://mongoosejs.com/docs/)