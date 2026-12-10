const express = require("express");
const Employee = require("../models/employee");

const router = express.Router();

router.get("/", async (req, res) => {
  const employees = await Employee.find({});
  return res.render("employees", { employees });
});

module.exports = router;
