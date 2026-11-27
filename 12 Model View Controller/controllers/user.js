const User = require("../models/user");

async function handleGetAllUsersView(req, res) {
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
            ${allUsers
              .map(
                (user) => `
                <tr>
                    <td>${user.id}</td>
                    <td>${user.name}</td>
                    <td>${user.email}</td>
                    <td>${user.dpart}</td>
                    <td>${user.gender}</td>
                    
                </tr>
            `,
              )
              .join("")}
        </table>
    `;

  res.send(html);
}

async function handlePostUser(req, res) {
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
}

async function handleGetUsers(req, res) {
  const allUsers = await User.find({});
  return res.json(allUsers);
}

async function handleGetUserById(req, res) {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json(user);
}

async function handleUpdateUser(req, res) {
    const user = await User.findByIdAndUpdate(req.params.id, {
      name: "Sanskar Kishan",
    });
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json(user);
}

async function handleDeleteUser(req,res) {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json(user);
}

module.exports = {
  handleGetAllUsersView,
  handlePostUser,
  handleGetUsers,
  handleGetUserById,
  handleUpdateUser,
  handleDeleteUser
};
