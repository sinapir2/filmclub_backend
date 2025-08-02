const jwt = require("jsonwebtoken");
const fs = require("fs");
const { UserModel: User } = require("../database/schemes/user");

function generateAccessToken(username) {
  try {
    return jwt.sign(username, process.env.TOKEN_SECRET);
  } catch (err) {
    console.error(err);
    res.sendStatus(504);
  }
}

function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (token == null) return res.sendStatus(401);

    jwt.verify(token, process.env.TOKEN_SECRET, (err, user) => {
      if (err) {
        if (typeof req.file !== "undefined") {
          fs.unlinkSync(process.cwd() + "/" + req.file.path);
        }
        console.error("JWT Error: " + err);
        return res.sendStatus(403);
      }

      User.findOne({ username: user.username }).then((user_finder) => {
        if (err) {
          return res.sendStatus(403);
        }

        if (!user_finder) {
          if (typeof req.file !== "undefined") {
            fs.unlinkSync(process.cwd() + "/" + req.file.path);
          }
          return res.sendStatus(403);
        }

        req.user = user_finder;
        next();
      });
    });
  } catch (err) {
    console.error(err);
    res.sendStatus(504);
  }
}

module.exports = {
  generateAccessToken: generateAccessToken,
  authenticateToken: authenticateToken,
};
