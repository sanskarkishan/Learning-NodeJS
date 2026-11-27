const express = require("express");
const mongoose = require("mongoose");

const app = express();
const PORT = 8000;

// MongoDB Connection
mongoose
  .connect("mongodb://127.0.0.1:27017/Employee")
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log("Mongo Error:", err));

// Schema
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    dpart: {
      type: String,
      required: true,
    },
    gender: {
      type: String,
    },
  },
  { timestamps: true }
);

// Model
const User = mongoose.model("User", userSchema);

// Middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Create User API
app.post("/api/users", async (req, res) => {
  try {
    const body = req.body;

    console.log("Body:", body);
    console.log("Keys:", Object.keys(body));

    const result = await User.create({
      name: body.name,
      email: body.email || body["email "],
      dpart: body.dpart,
      gender: body.gender,
    });

    console.log("User Created:", result);

    return res.status(201).json({
      message: "User created successfully",
      data: result,
    });
  } catch (err) {
    console.error("Error:", err);

    return res.status(400).json({
      message: err.message,
    });
  }
});

app.get("/", async (req, res) => {
    const allUsers = await User.find({});
    const html = `
        <style>
            table { border-collapse: collapse; }
            th, td { border: 1px solid black; padding: 8px; }
        </style>
        <table>
            <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Job Title</th>
                <th>Gender</th>
                
            </tr>
            ${allUsers.map(user => `
                <tr>
                    <td>${user.id}</td>
                    <td>${user.name}</td>
                    <td>${user.email}</td>
                    <td>${user.dpart}</td>
                    <td>${user.gender}</td>
                    
                </tr>
            `).join("")}
        </table>
    `;

    res.send(html);
})

app.get("/api/users", async (req, res) => {
    const allUsers = await User.find({});
    return res.json(allUsers);
});

app.route("/api/users/:id")
  .get(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json(user);
  })
  .patch(async (req, res) => {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name: "Sanskar Kishan" },
    );
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json(user);
  })
  .delete(async (req,res) =>{
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json(user);
  });

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}!`);
});
