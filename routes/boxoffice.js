const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const {
  body,
  param,
  oneOf,
  check,
  validationResult,
} = require("express-validator");
const {
  authAdmin,
} = require("../database/adminAuth");
const {
  boxofficeItemModel: boxofficeItem,
  boxofficeItemSchema,
} = require("../database/schemes/boxoffice");
router.get("/", (req, res, next) => {
  boxofficeItem.find().then((boxOfficeItems) => {
    res.send({
      status: 200,
      message: "Watchlist retrived successfully!",
      Post: boxOfficeItems.map((item) => {
        const post = {
          title: item.movieTitle,
          poster: item.moviePoster,
          classify: item.classify,
          imdb: item.imdb
        };
        return post;
      }),
    });
  });
});

router.post(
  "/",
    authAdmin,
  body("moviePoster")
    .not()
    .isEmpty()
    .withMessage("You should specify the poster"),
  body("movieTitle")
    .not()
    .isEmpty()
    .withMessage("You should specify the title"),
    body("imdb")
        .not()
        .isEmpty()
        .withMessage("You should specify the imdb ID"),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      } else {
        let movie = new boxofficeItem({
          moviePoster: req.body.moviePoster,
          movieTitle: req.body.movieTitle,
          classify: req.body.classify,
          imdb: req.body.imdb
        });
        movie.save((err) => {
          if (err) {
            res.status(400).send({
              status: 400,
              message: "error saving",
            });
          } else {
            res.status(200).send({
              status: 200,
              message: "ok",
            });
          }
        });
      }
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.delete(
  "/",
  authAdmin,
  body("box")
    .not()
    .isEmpty()
    .withMessage("You should specify a movie or serie"),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      let box = req.body.box;
      boxofficeItem.deleteOne({ movieTitle: box }, (err, result) => {
        if (err) {
          res.status(500).send({
            status: 500,
            message: "There was an error while deleting Box",
          });
        } else if (result.n == "1") {
          res.status(200).send({
            status: 200,
            message: "Box deleted successfully",
          });
        } else {
          res.status(400).send({
            status: 200,
            message: "No matching movie or serie",
          });
        }
      });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

module.exports = router;
