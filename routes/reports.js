const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const { body, validationResult } = require("express-validator");
const { PostModel: Post } = require("../database/schemes/post");
const { authenticateToken } = require("../database/jwt_token_fucntions");
const { ReportModel: Report } = require("../database/schemes/report");
const { CommentModel: Comment } = require("../database/schemes/comment");
const { UserModel: User } = require("../database/schemes/user");

router.post(
    "/",
    body("reported_content_type").isIn(["Post", "Account", "Comment"]),
    body("type")
        .not()
        .isEmpty()
        .withMessage("Type is required")
        .isInt([0, 1, 2, 3]),
    body("explain")
        .optional()
        .isString()
        .isLength({ min: 8, max: 255 })
        .withMessage("Explain at least 8 characters and maximum lenght is 255"),
    body("refrence").not().isEmpty(),
    authenticateToken,
    (req, res, next) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({
                    errors: errors.array(),
                });
            }

            let contentType = req.body.reported_content_type;

            switch (contentType) {
                case "Post":
                    Post.findOne({ _id: mongoose.Types.ObjectId(req.body.refrence) })
                        .then((post) => {
                            let report = new Report({
                                type: req.body.type,
                                explain: req.body.explain,
                                reportedContentType: "Post",
                                reffedContent: post._id,
                                reporter: req.user._id,
                                reported: post.authorId,
                                status: "reviewing",
                            });
                            report.save((err) => {
                                if (err) {
                                    console.error(err);
                                    res.sendStatus(501);
                                } else {
                                    res.send({
                                        message: "Post reported successfully!",
                                    });
                                }
                            });
                        })
                        .catch((_) => {
                            res.status(400).send({
                                message: "reported_content_type doesn't matches with refrence",
                            });
                        });
                    break;
                case "Account":
                    User.findOne({ username: req.body.refrence })
                        .then((user) => {
                            let report = new Report({
                                type: req.body.type,
                                explain: req.body.explain,
                                reportedContentType: "Account",
                                reffedContent: user._id,
                                reporter: req.user._id,
                                reported: user._id,
                                status: "reviewing",
                            });
                            report.save((err) => {
                                if (err) {
                                    console.error(err);
                                    res.sendStatus(501);
                                } else {
                                    res.send({
                                        message: "Account reported successfully!",
                                    });
                                }
                            });
                        })
                        .catch((_) => {
                            res.status(400).send({
                                message: "reported_content_type doesn't matches with refrence",
                            });
                        });
                    break;
                case "Comment":
                    Comment.findOne({ _id: mongoose.Types.ObjectId(req.body.refrence) })
                        .then((comment) => {
                            let report = new Report({
                                type: req.body.type,
                                explain: req.body.explain,
                                reportedContentType: "Comment",
                                reffedContent: comment._id,
                                reporter: req.user._id,
                                reported: comment.userId,
                                status: "reviewing",
                            });
                            report.save((err) => {
                                if (err) {
                                    console.error(err);
                                    res.sendStatus(501);
                                } else {
                                    res.send({
                                        message: "Comment reported successfully!",
                                    });
                                }
                            });
                        })
                        .catch((_) => {
                            res.status(400).send({
                                message: "reported_content_type doesn't matches with refrence",
                            });
                        });
                    break;
                default:
            }
        } catch (err) {
            console.error(err);
            res.sendStatus(501);
        }
    }
);

module.exports = router;
