const mongoose = require("mongoose");

mongoose.connect("dbconnection_url", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  useCreateIndex: true,
  useFindAndModify: false,
});
const connection = mongoose.connection;

connection.on(
  "error",
  console.error.bind(console, "Error: Unable to connect to database; details: ")
);
connection.once("open", function () {
  console.info("Connected to database successfully!");
});

module.exports = {
  connection: connection,
};
