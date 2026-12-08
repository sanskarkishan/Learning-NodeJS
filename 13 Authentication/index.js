const path = require("path");
const express = require("express");
const { connectMongoDB } = require("./connectDB");
const cookieParser = require("cookie-parser");
const { restrictTologgedinUserOnly } = require("./middlewares/auth");

const staticRoute = require("./routes/staticRouter");
const userRoute = require("./routes/user");
const employeeRoute = require("./routes/employee")

const app = express();
const port = 8000;

connectMongoDB("mongodb://127.0.0.1:27017/Auth").then(() => {
  console.log("MongoDB is Connected");
});

app.set("view engine", "ejs");
app.set("views", path.resolve("./views"));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(cookieParser());

app.use("/", staticRoute);
app.use("/user", userRoute);
app.use("/employees", restrictTologgedinUserOnly, employeeRoute);

app.listen(port, () => console.log(`App is running in port: ${port}!`));
