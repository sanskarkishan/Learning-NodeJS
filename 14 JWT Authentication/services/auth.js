const jwt = require("jsonwebtoken");
const secretKey = "njasnfijqwbfW2W@9i9$";

function setUser(user) {
  return jwt.sign(
    {
      _id: user.id,
      email: user.email,
    },
    secretKey,
  );
}

function getUser(token) {
  if (!token) return null;
  return jwt.verify(token, secretKey);
}

module.exports = { setUser, getUser };
