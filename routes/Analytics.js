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
const { UserModel: User, userSchema } = require("../database/schemes/user");
const { PostModel: Post } = require("../database/schemes/post");
const {
  authAdmin,
} = require("../database/adminAuth");
const {
  reviewerItemModel: reviewlog,
  reviewerItemSchema,
} = require("../database/schemes/reviewerLog");
router.get("/getCounts", authAdmin, (req, res, next) => {
  let counters = {
    users: 0,
    posts: 0,
    totalVisits: 0,
    movies: 0,
  };
  User.count({}, (err, count) => {
    counters["users"] = 3;
    if (err) {
      res.status(500).send({
        status: 400,
        message: "error counting users",
      });
    } else {
      counters["users"] = count;
    }
  }).then(() => {
    Post.distinct('imdbId').then((moviesCount)=>{
      counters.movies = moviesCount.length;
      Post.countDocuments({}).then((postsCount)=>{
        counters.posts = postsCount
        res.status(200).send({
          status: 200,
          counter: counters,
        });
      }).catch((err)=>{
        res.status(500).send({
          status: 500,
          message: "error counting posts",
        });
      })
    }).catch((err)=>{
      res.status(500).send({
        status: 500,
        message: "error counting movies",
      });
    })
  });
});

router.get("/allusers", authAdmin, (req, res, next) => {
  var query = User.find()
    .select("-_id name username role createdAt")
    .skip(0)
    .limit(500);
  query
    .exec()
    .then((result) => {
      res.status(200).send({
        status: 200,
        users: result,
      });
    })
    .catch((err) => {
      res.status(400).send({
        status: 400,
        message: "error counting users",
      });
    });
});
router.get("/reviewersLog", authAdmin, (req, res, next) => {
  reviewlog.find().then((reviewLogItems) => {
    res.send({
      status: 200,
      message: "Reviewers log retrieved successfully",
      logs: reviewLogItems,
    });
  });
});
module.exports = router;
