const mongoose = require("mongoose");

// MongoDB Connection
async function connectMongoDB(url) {
    return mongoose.connect(url);
}

module.exports = {connectMongoDB};

//   .then(() => console.log("MongoDB Connected"))
//   .catch((err) => console.log("Mongo Error:", err));