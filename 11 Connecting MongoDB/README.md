# Connecting MongoDB with Mongoose

To connect MongoDB to a Node.js application using Mongoose, install the Mongoose package from your project folder:

```bash
npm i mongoose
```

Then connect to your local MongoDB server:

```javascript
const mongoose = require("mongoose");

async function main() {
  await mongoose.connect("mongodb://127.0.0.1:27017/mydatabase");
  console.log("Connected to MongoDB");
}

main().catch((error) => {
  console.error("MongoDB connection failed:", error);
  process.exitCode = 1;
});
```

Make sure MongoDB is running before starting the Node.js application. Replace `mydatabase` with the name of your database. For MongoDB Atlas, use your Atlas connection string and keep its credentials in environment variables rather than committing them to source control.

## Schema, model, and CRUD operations

In Mongoose, a **schema** defines the structure of documents, including their fields, data types, and optional validation rules. A **model** is created from a schema and gives your application methods to create, read, update, and delete (CRUD) documents in a MongoDB collection.

```javascript
const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
});

const Product = mongoose.model("Product", productSchema);

// Create
const product = await Product.create({ name: "Keyboard", price: 49.99 });

// Read
const products = await Product.find();
const oneProduct = await Product.findById(product._id);

// Update
const updatedProduct = await Product.findByIdAndUpdate(
  product._id,
  { price: 44.99 },
  { new: true, runValidators: true }
);

// Delete
await Product.findByIdAndDelete(product._id);
```

Define the schema and model after requiring Mongoose, and run database operations after the connection succeeds. Mongoose uses the model to map documents to a collection in MongoDB.