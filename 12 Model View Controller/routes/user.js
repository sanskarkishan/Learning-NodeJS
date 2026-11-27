const express = require("express");
const {
  handleGetAllUsersView,
  handlePostUser,
  handleGetUsers,
  handleGetUserById,
  handleUpdateUser,
  handleDeleteUser,
} = require("../controllers/user");

const router = express.Router();

// Create User API
router.get("/", handleGetAllUsersView);

router.route("/api/users").post(handlePostUser).get(handleGetUsers);

router
  .route("/api/users/:id")
  .get(handleGetUserById)
  .patch(handleUpdateUser)
  .delete(handleDeleteUser)
;

module.exports = router;
