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
  WatchlistItemModel: WatchlistItem,
  watchlistItemSchema,
} = require("../database/schemes/watchlist");
const {
  generateAccessToken,
  authenticateToken,
} = require("../database/jwt_token_fucntions");

router.get("/", authenticateToken, (req, res, next) => {
  try {
    WatchlistItem.find({ userId: req.user._id }).then((watchlist_items) => {
      let items = watchlist_items.map((item) => {
        return item.imdbId;
      })
      if (items.length === 0){
        items.push('tt0903747')
      }
      res.send({
        status: 200,
        message: "Watchlist retrived successfully!",
        list: items,
      });
    });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});

router.get(
    "/:id",
    param("id").matches(/^tt[0-9]{7}$/),
    authenticateToken,
    (req, res, next) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          return res.status(400).json({ errors: errors.array() });
        }

        WatchlistItem.findOne({
          userId: req.user._id,
          imdbId: req.params["id"],
        })
            .then((item) => {
              if (item) {
                res.send({
                  status: 200,
                  is_in_watchlist: true,
                });
              } else {
                res.send({
                  status: 200,
                  is_in_watchlist: false,
                });
              }
            })
            .catch((err) => {
              console.error(err);
              res.sendStatus(501);
            });
      } catch (err) {
        console.error(err);
        res.sendStatus(501);
      }
    }
);

router.post(
    "/",
    authenticateToken,
    body("imdb_id").matches(/^tt[0-9]{7,8}$/),
    (req, res, next) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          return res.status(400).json({ errors: errors.array() });
        }

        WatchlistItem.findOne({
          userId: req.user._id,
          imdbId: req.body.imdb_id,
        })
            .then((item) => {
              if (item) {
                item.remove((err) => {
                  if (err) {
                    console.error("Remove Watchlist Item error: " + err);
                    res.status(500).send({
                      status: 500,
                      message: "Something went wrong...",
                    });
                  }

                  res.status(200).send({
                    status: 200,
                    message: "Item removed successfully!",
                  });
                });
              } else {
                let item = new WatchlistItem({
                  userId: req.user._id,
                  imdbId: req.body.imdb_id,
                });
                item.save((err) => {
                  if (err) {
                    console.log("Save Watchlist Item Error: " + err);
                    res.status(500).send({
                      status: 500,
                      message: "Something went wrong...",
                    });
                  } else {
                    res.send({
                      status: 200,
                      message: "Item added to watchlistt successfully!",
                    });
                  }
                });
              }
            })
            .catch((err) => {
              console.error(err);
              res.sendStatus(501);
            });
      } catch (err) {
        console.error(err);
        res.sendStatus(501);
      }
    }
);

module.exports = router;
