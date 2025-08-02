module.exports = (req, res, next) => {
  const expire = 60 * 60 * 24 * 7;
  res.set(`Cache-Control`, `public, max-age=${expire}`);
  next();
};
