function authenticate(req, res, next) {
  try {
    let secret = req.headers.secret;
    if (secret) {
      if (
        secret !==
        "logiosia-artithereisosecretcodeigetyouoiloveyouthatisokoilikeyou"
      ) {
        res.status(403).send({
          status: 403,
          message: "Access declined",
        });
      } else {
        next();
      }
    } else {
      res.status(403);
    }
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
}

module.exports = {
  authAdmin: authenticate,
};
