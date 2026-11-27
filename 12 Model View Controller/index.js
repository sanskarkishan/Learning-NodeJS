const express = require("express");
const { connectMongoDB } = require("./connection");
const userRouter = require("./routes/user");

const app = express();
const PORT = 8000;

connectMongoDB("mongodb://127.0.0.1:27017/Employee").then(() =>
  console.log("MongoDB Connected"),
);

// Middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use("/", userRouter);

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}!`);
});
