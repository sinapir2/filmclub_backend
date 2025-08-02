module.exports = (model, rate, id_name, message, per_hour = 1) => {
  return (req, res, next) => {
    try {
      let current_date = new Date();
      current_date.setHours(current_date.getHours() - per_hour);
      model.countDocuments(
        {
          [id_name]: req.user._id,
          createdAt: { $gte: current_date.toISOString() },
        },
        (err, count) => {
          if (err) {
            console.error(err);
            next();
          } else {
            if (count >= rate) {
              res.status(429).send({
                status: 429,
                message: message,
              });
            } else {
              next();
            }
          }
        }
      );
    } catch (err) {
      console.error(err);
      next();
    }
  };
};
