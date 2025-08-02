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
const { PostModel: Posts, postSchema } = require("../database/schemes/post");
const { CommentModel: Comments, commentSchema } = require("../database/schemes/comment");
const {
  notifItemModel: notification,
  notificationSchema,
} = require("../database/schemes/notification");
const {
  ReportModel: reports,
  reportSchema,
} = require("../database/schemes/report");
const {
  authAdmin,
} = require("../database/adminAuth");
const {sendSingleNotification } = require("../utils/utils");
router.post(
  "/promote",
  authAdmin,
  body("username").not().isEmpty().withMessage("Set a Username"),
  body("role").not().isEmpty().withMessage("Set a Role"),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      } else {
        User.updateOne(
          { username: req.body.username },
          {
            role: req.body.role,
          },
          (err, result) => {
            if (err) {
              res.status(400).send({
                status: 400,
                message: "error counting users",
              });
            } else if (result.nModified === 0) {
              res.status(400).send({
                status: 400,
                message: "No users  Found Or already in this role",
              });
            } else {
              res.status(200).send({
                status: 200,
                message: "User promoted successfully",
              });
            }
          }
        );
      }
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.post("/login", authAdmin, (req, res, next) => {
  try {
    res.status(200).send({
      status: 200,
      message: "Hi admin :)",
    });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});

router.post(
    "/notifications",
    authAdmin,
    body('message')
        .not()
        .isEmpty()
        .withMessage("Message is required!"),
    body('icon')
        .not()
        .isEmpty()
        .withMessage("Specify Icon type"),
    body("username")
        .not()
        .isEmpty()
        .withMessage("Username is required!")
        .matches(/^[a-zA-Z][a-zA-Z0-9\_\.]{3,}$/)
        .withMessage("Username is invalid."),
    (req, res, next) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          return res.status(400).json({
            errors: errors.array(),
          });
        }
        let customNotification = new notification({
          commiter: null,
          receiver: null,
          message: req.body.message,
          isSeen: false,
          icon: req.body.icon,
          customNotif: true,
          link: {
            url: "/",
          },
        });
        User.findOne({
          username: req.body.username,
        })
          .then((user) => {
            if (!user) {
              res.status(404).send({
                status: 404,
                message: "User does not exist",
              });
            } else {
              customNotification.receiver = user._id;
              customNotification.commiter = user._id;
              customNotification.save((err) => {
                if (err) {
                  res.status(500).send({
                    status: 500,
                    message: "Can't send notification to  user",
                  });
                } else {
                  res.status(200).send({
                    status: 200,
                    message: "Notification sent successfully",
                  });
                  sendSingleNotification(user._id,req.body.message, `/`, 'https://filmclub.top/img/icons/maskable_icon_x512.png')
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

router.get("/alerts", authAdmin, (req, res, next) => {
  try {
    notification.find({ icon: "danger" }).then((response) => {
      let alertList = [];
      if (response.length !== 0) {
        response.forEach((alertItem) => {
          User.findOne({ _id: alertItem.receiver })
            .then((user) => {
              let obj = {
                receiver: user.username,
                message: alertItem.message,
                date: alertItem.createdAt,
              };
              alertList.push(obj);
              if (alertList.length == response.length) {
                res.status(200).send({
                  status: 200,
                  alerts: alertList,
                });
              }
            })
            .catch((err) => {
              console.error(err);
              res.status(500).send({
                status: 500,
                message: "Can't get alert list",
              });
            });
        });
      } else {
        res.status(200).send({
          status: 200,
          message: "No alerts",
        });
      }
    });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});

router.get("/reports",  authAdmin ,(req, res, next) => {
  try {
    let reportList = [];
    reports.find({}).limit(40).then((reportItems)=>{
      reportItems.forEach((report)=>{
        if (report.reportedContentType === 'Account') {
          User.findOne({_id: mongoose.Types.ObjectId(report.reffedContent)}).then((user)=>{
            reportList.push({
              id: report._id,
              date: report.createdAt,
              type: 'Account',
              content: user.username,
              link: `/users/${user.username}`
            })
            if (reportList.length === reportItems.length) {
              res.send(reportList)
            }
          })
        }
        else if (report.reportedContentType === 'Post') {
          Posts.findOne({_id: mongoose.Types.ObjectId(report.reffedContent)}).then((post)=>{
            reportList.push({
              id: report._id,
              date: report.createdAt,
              type: 'Post',
              content: post.title,
              link: `/post/reported/${post._id}`
            })
            if (reportList.length === reportItems.length) {
              res.send(reportList)
            }
          })
        }
        else if (report.reportedContentType === 'Comment') {
          Comments.findOne({_id: mongoose.Types.ObjectId(report.reffedContent)}).then((comment)=>{
            reportList.push({
              id: report._id,
              date: report.createdAt,
              type: 'Comment',
              content: comment.content.slice(0,15),
              link: `/comments/${comment.postId}`
            })
            if (reportList.length === reportItems.length) {
              res.send(reportList)
            }
          })
        }
      })
    })
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});
router.delete("/report", body('reportID').not().isEmpty() , authAdmin,(req, res, next) => {
  try {
    reports.deleteMany({_id: req.body.reportID}).then(()=>{
      res.sendStatus(200)
    }).catch(()=>{
      res.sendStatus(501)
    })
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});
module.exports = router;
