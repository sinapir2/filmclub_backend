const express = require("express");
const { PostModel: Post } = require("../database/schemes/post");
const router = express.Router();
const sharp = require('sharp');
const upload = require("multer")({
  dest: "uploads/",
});
const {
  body,
  param,
  oneOf,
  check,
  validationResult,
  query,
} = require("express-validator");
const { authenticateToken } = require("../database/jwt_token_fucntions");
const mmm = require("mmmagic");
const fs = require("fs");
const mongoose = require("mongoose");
const { LikeModel: Like } = require("../database/schemes/like");
const { CommentModel: Comment } = require("../database/schemes/comment");
const { UserModel: User } = require("../database/schemes/user");
const {
  reviewerItemModel: reviewlog,
} = require("../database/schemes/reviewerLog");
const {
  notifItemModel: notification,
} = require("../database/schemes/notification");
const { assetToUrl, sendSingleNotification } = require("../utils/utils");
const CreateRateLimiter = require("../middlewares/CreateRateLimiter");
const Magic = mmm.Magic;

let poster_upload = upload.single("poster");

router.post(
  "/",
  (req, res, next) => {
    try {
      poster_upload(req, res, (err) => {
        if (err) {
          console.error("Poster upload error: " + err);
          return res.status(400).send({
            status: 400,
            message: "Unknown feild sent!",
          });
        } else if (!req.file) {
          res.status(400).send({
            status: 400,
            errors: [
              {
                msg: "Poster is required!",
                parama: "poster",
                location: "body",
              },
            ],
          });
        } else {
          next();
        }
      });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  },
  authenticateToken,
  body("title").not().isEmpty().withMessage("Title is required"),
  body("score").not().isEmpty().withMessage("You should give a score to this movie/series"),
  body("spoiler")
    .not()
    .isEmpty()
    .withMessage("Choose if this post has spoilers or not.")
    .isBoolean()
    .withMessage("spoiler has to be boolean!"),
  body("critic")
    .not()
    .isEmpty()
    .withMessage("Choose if this post is critic or not.")
    .isBoolean()
    .withMessage("critic has to be a boolean!"),
  body("body").not().isEmpty().withMessage("Body is required!"),
  body("imdb_id")
    .not()
    .isEmpty()
    .withMessage("IMDb ID is required.")
     .matches(/^tt[0-9]{7,8}$/)
    .withMessage("Ilegall imdb id"),
  CreateRateLimiter(Post, 15, "authorId", "You can have only 15 posts per hour"),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }

      if (typeof req.file === "undefined") {
        return res.status(400).send({
          status: 400,
          errors: [
            {
              msg: "Poster is required!",
              param: "poster",
              location: "body",
            },
          ],
        });
      }

      let file_exact_path = process.cwd() + "/" + req.file.path;
      let mime_checker = new Magic(mmm.MAGIC_MIME_TYPE);
      mime_checker.detectFile(file_exact_path, (err, result) => {
        if (err) {
          console.error("MIME Type check error (on poster upload): " + err);
          res.sendStatus(500);
        }
        if (
          ![
            "image/png",
            "image/jpeg",
            "image/svg+xml",
            "image/bmp",
            "image/gif",
            "image/tiff",
          ].includes(result)
        ) {
          return res.status(400).send({
            status: 400,
            errors: [
              {
                msg: "Poster file type is not valid!",
                param: "poster",
                location: "body",
              },
            ],
          });
        } else {
          // let file_exact_path_splited = file_exact_path.split(".");
          // file_exact_path_splited[file_exact_path_splited.length - 1] = "webp";
          // let file_webp_path = file_exact_path_splited.join("webp");
          sharp(file_exact_path)
            .toFormat("webp")
            .webp({
              lossless: true,
              quality: 80,
              alphaQuality: 80,
              force: true,
            })
            .toFile(file_exact_path + ".webp")
            .then((_) => {
              fs.unlinkSync(file_exact_path)
              file_exact_path = file_exact_path + ".webp"
              let sub_uri =
                "/public/images/posts/posters/" +
                req.file.filename +
                "." +
                req.file.originalname +
                ".webp";
              let file_new_path = process.cwd() + sub_uri;
              fs.rename(file_exact_path, file_new_path, (err) => {
                if (err) {
                  console.error("Uploading poster error: " + err);
                  res.sendStatus(500);
                } else {
                  if (req.body.body.length < 20) {
                    res.status(500).send({
                      status: 500,
                      message: "Your post is too mush short.",
                    });
                  } else {
                    let post = new Post({
                      authorId: req.user._id,
                      title: req.body.title,
                      spoiler: req.body.spoiler,
                      critic: req.body.critic,
                      imdbId: req.body.imdb_id,
                      body: req.body.body,
                      score: req.body.score,
                      poster: sub_uri,
                    });

                    post.save((err, doc) => {
                      if (err) {
                        console.log("Saving post error: " + err);
                        res.sendStatus(500);
                      } else {
                        res.status(200).send({
                          status: 200,
                          post: {
                            author: req.user.username,
                            title: doc.title,
                            spoiler: doc.spoiler,
                            critic: doc.critic,
                            imdb_id: doc.imdbId,
                            body: doc.body,
                            poster: assetToUrl(doc.poster),
                            id: doc._id,
                          },
                        });
                      }
                    });
                  }
                }
              });
            })
            .catch((_) => {
              res.sendStatus(501);
            });
        }
      });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

let upload_by_file_upload = upload.single("image");
router.post("/editorjs/upload/by_file", authenticateToken, (req, res, next) => {
  try {
    upload_by_file_upload(req, res, (err) => {
      if (err || !req.file) {
        console.error("Image upload error: " + err);
        return res.status(400).send({
          success: -1,
          file: {
            url: null,
          },
        });
      } else {
        if (typeof req.file === "undefined") {
          return res.status(400).send({
            success: -1,
            file: {
              url: null,
            },
          });
        } else {
          let file_exact_path = process.cwd() + "/" + req.file.path;
          let mime_checker = new Magic(mmm.MAGIC_MIME_TYPE);
          mime_checker.detectFile(file_exact_path, (err, result) => {
            if (err) {
              console.error("MIME Type check error (on image upload): " + err);
              res.sendStatus(500);
            }
            if (
              ![
                "image/png",
                "image/jpeg",
                "image/svg+xml",
                "image/bmp",
                "image/gif",
                "image/tiff",
              ].includes(result)
            ) {
              return res.status(400).send({
                success: -1,
                file: {
                  url: null,
                },
              });
            } else {
              try {
                let sub_uri =
                  "/public/images/posts/content/" +
                  req.file.filename +
                  "." +
                  req.file.originalname;
                let file_new_path = process.cwd() + sub_uri;
                fs.rename(file_exact_path, file_new_path, (err) => {
                  if (err) {
                    console.error("Uploading image error: " + err);
                    res.sendStatus(500);
                  } else {
                    res.send({
                      success: 1,
                      file: {
                        url: encodeURI(process.env.APP_URL + sub_uri),
                      },
                    });
                  }
                });
              } catch (err) {
                console.error(err);
                res.sendStatus(500);
              }
            }
          });
        }
      }
    });
  }
  catch (err) {
    console.log(err);
    res.sendStatus(500);
  }
});

router.get("/me", authenticateToken, (req, res, next) => {
  try {
    Post.find({ authorId: req.user._id })
      .select("_id title body poster createdAt")
      .then((posts) => {
        if (posts.length !== 0) {
          let PostsList = [];
          posts.forEach((post) => {
            Like.countDocuments({ postId: post._id })
              .then((likeCount) => {
                Comment.countDocuments({ postId: post._id })
                  .then((commentCount) => {
                    let obj = {
                      id: post._id,
                      title: post.title,
                      body: JSON.parse(post.body)[0].data["text"].slice(0, 60),
                      poster: assetToUrl(post.poster.replace('https://filmclub-api.herokuapp.com', 'https://filmclub.iran.liara.run')),
                      likes: likeCount,
                      comments: commentCount,
                      createdAt: post.createdAt,
                    };
                    PostsList.push(obj);
                    if (PostsList.length === posts.length) {
                      res.status(200).send({
                        status: 200,
                        posts: PostsList,
                      });
                    }
                  })
                  .catch((err) => {
                    res.status(500).send({
                      status: 500,
                      message: "Can't get posts Like count ",
                    });
                  });
              })
              .catch((err) => {
                res.status(500).send({
                  status: 500,
                  message: "Can't get posts comment count",
                });
              });
          });
        } else {
          res.status(200).send({
            status: 200,
            posts: [],
          });
        }
      })
      .catch((err) => {
        res.status(500).send({
          status: 500,
          message: "Can't get posts from server",
        });
      });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});

router.get("/single/:post", authenticateToken,(req, res, next) => {
  try {
    Post.findOne({ _id: req.params.post })
      .populate("authorId", "username avatar -_id")
      .then((post) => {
        let user = post.authorId;
        Like.countDocuments({ postId: post._id })
          .then((likeCounter) => {
            Comment.countDocuments({ postId: post._id })
              .then((commentCounter) => {
                Like.findOne({ userId: req.user._id, postId: post._id }).then(
                  (me) => {
                    if (me) {
                      res.status(200).send({
                        status: 200,
                        post: post,
                        username: user.username,
                        avatar: user.avatar,
                        likes: likeCounter,
                        comments: commentCounter,
                        isLiked: true,
                      });
                    } else {
                      res.status(200).send({
                        status: 200,
                        post: post,
                        username: user.username,
                        avatar: user.avatar,
                        likes: likeCounter,
                        comments: commentCounter,
                        isLiked: false,
                      });
                    }
                  }
                );
              })
              .catch((err) => {
                console.log(err);
                res.status(200).send({
                  status: 200,
                  post: post,
                  username: user.username,
                  avatar: user.avatar,
                  likes: likeCounter,
                  comments: "??",
                  isLiked: false,
                });
              });
          })
          .catch((err) => {
            console.log(err);
            res.status(200).send({
              status: 200,
              post: post,
              username: user.username,
              avatar: user.avatar,
              likes: "??",
              comments: "??",
              isLiked: false,
            });
          });
      })
      .catch((err) => {
        console.log(err);
        console.log(err);
        res.status(404).send({
          status: 404,
          message: "Deleted account",
        });
      });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});

// get other users posts
router.get("/posts/:username", (req, res, next) => {
  try {
    User.findOne({ username: req.params.username })
      .then((user) => {
        Post.find({ authorId: user._id })
          .select("_id title body poster createdAt")
          .then((posts) => {
            if (posts.length !== 0) {
              let PostsList = [];
              posts.forEach((post) => {
                Like.countDocuments({ postId: post._id })
                  .then((likeCount) => {
                    Comment.countDocuments({ postId: post._id })
                      .then((commentCount) => {
                        let obj = {
                          id: post._id,
                          title: post.title,
                          body: JSON.parse(post.body)[0].data["text"].slice(
                            0,
                            60
                          ),
                          poster: assetToUrl(post.poster.replace('https://filmclub-api.herokuapp.com', 'https://filmclub.iran.liara.run')),
                          likes: likeCount,
                          comments: commentCount,
                          createdAt: post.createdAt,
                        };
                        PostsList.push(obj);
                        if (PostsList.length === posts.length) {
                          res.status(200).send({
                            status: 200,
                            posts: PostsList,
                          });
                        }
                      })
                      .catch((err) => {
                        res.status(500).send({
                          status: 500,
                          message: "Can't get posts Like count ",
                        });
                      });
                  })
                  .catch((err) => {
                    res.status(500).send({
                      status: 500,
                      message: "Can't get posts comment count",
                    });
                  });
              });
            } else {
              res.status(200).send({
                status: 200,
                message: "No post",
              });
            }
          })
          .catch((err) => {
            console.error(err);
            res.status(500).send({
              status: 500,
              message: "Can't get posts from server",
            });
          });
      })
      .catch((err) => {
        console.error(err);
        res.status(404).send({
          status: 404,
          message: "User doesn't exist",
        });
      });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});

router.post(
  "/like",
  authenticateToken,
  body("post_id")
    .not()
    .isEmpty()
    .withMessage("Post ID is required!")
    .custom((value) => {
      return Post.findOne({
        _id: mongoose.Types.ObjectId(value),
      }).then((post) => {
        if (!post) {
          return Promise.reject("Post Doesn't Exists!");
        }
      });
    }),
  (req, res, next) => {
   try {
     const errors = validationResult(req);
     if (!errors.isEmpty()) {
       return res.status(400).json({
         errors: errors.array(),
       });
     }

     Like.findOne({
       postId: mongoose.Types.ObjectId(req.body.post_id),
       userId: req.user._id,
     }).then((like) => {
       if (!like) {
         let like = new Like({
           postId: mongoose.Types.ObjectId(req.body.post_id),
           userId: req.user._id,
         });
         like.save((err) => {
           if (err) {
             console.error("There was an error liking post: " + err);
             req.sendStatus(500);
           } else {
             Post.findOne({ _id: req.body.post_id })
               .then((post) => {
                 notification.findOne({commiter: req.user._id, message: "Liked your " + `"${post.title}"` + " post", receiver: post.authorId}).then((sentNotif)=>{
                   if (!sentNotif) {
                     let likeNotification = new notification({
                       commiter: req.user._id,
                       message: "Liked your " + `"${post.title}"` + " post",
                       isSeen: false,
                       icon: "normal",
                       customNotif: false,
                       receiver: post.authorId,
                       link: {
                         url: `/post/${post.title}/${post._id}`,
                       },
                     });
                     likeNotification.save((err) => {
                       if (err) {
                         console.error(err);
                       }
                     });
                     let avatar = req.user.avatar ? 'https://api.filmclub.top' + req.user.avatar : 'https://api.filmclub.top/public/images/avatars/circleAvatar.png'
                     sendSingleNotification(post.authorId,req.user.username + " Liked your " + `"${post.title}"` + " post", `/post/post/${post._id}`, avatar)
                   }
                 })
               })
               .catch((err) => {
                 console.error(err);
               });
             res.status(200).send({
               status: 200,
               message: "Post liked successfully!",
             });
           }
         });
       } else {
         like.remove((err) => {
           if (err) {
             console.error("Error on Unliking post: " + err);
             console.sendStatus(500);
           } else {
             res.status(200).send({
               status: 200,
               message: "Post unliked successfully!",
             });
           }
         });
       }
     });
   } catch (err) {
     console.error(err);
     res.sendStatus(501);
   }
  }
);

router.post(
  "/comment",
  authenticateToken,
  body("comment")
    .not()
    .isEmpty()
    .withMessage("Comment is requried")
    .isLength({ max: 512 })
    .withMessage("Max lenght is 512 chars"),
  body("post_id")
    .not()
    .isEmpty()
    .withMessage("Post ID is required!")
    .custom((value) => {
      return Post.findOne({
        _id: mongoose.Types.ObjectId(value),
      }).then((post) => {
        if (!post) {
          return Promise.reject("Post Doesn't Exists!");
        }
      });
    }),
  body("parent")
    .optional()
    .custom((value) => {
      if (!!value) {
        return Comment.findOne({
          _id: mongoose.Types.ObjectId(value),
        }).then((pc) => {
          if (!pc) {
            return Promise.reject("Parent Comment Doesn't Exists!");
          }
        });
      }
    }),
  CreateRateLimiter(Comment, 100, "userId", "You can have only 100 comments per hour"),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }

      let comment = new Comment({
        postId: mongoose.Types.ObjectId(req.body.post_id),
        parent: !!req.body.parent
          ? mongoose.Types.ObjectId(req.body.parent)
          : null,
        userId: req.user._id,
        content: req.body.comment,
        hasChild: false,
      });

      comment.save((err, doc) => {
        if (err) {
          console.error("Error on saving comment: " + err);
          res.sendStatus(500);
        } else {
          if (req.body.parent) {
            Comment.findOneAndUpdate(
              { _id: req.body.parent },
              { hasChild: true },
              (err, upd) => {
                if (err) {
                  res.status(500).send({
                    status: 500,
                    message: "Can't  get comments",
                  });
                } else if (!upd) {
                  res.status(400).send({
                    status: 400,
                    message: "Parent comment not found",
                  });
                } else {
                  User.findOne({ _id: upd.userId })
                    .then((user) => {
                      let commentNotif = new notification({
                        commiter: req.user._id,
                        receiver: user._id,
                        message: "replied: " + doc.content,
                        isSeen: false,
                        icon: "normal",
                        customNotif: false,
                        link: {
                          url: "/comments",
                          props: `${req.body.post_id}`,
                        },
                      });
                      commentNotif.save((err) => {
                        if (err) {
                          console.log(`Could not send notification to user`);
                        }
                      });
                      let avatar = req.user.avatar ? 'https://api.filmclub.top' + req.user.avatar : 'https://api.filmclub.top/public/images/avatars/circleAvatar.png'
                      sendSingleNotification(user._id,req.user.username + ': ' + doc.content, `/comments/${req.body.post_id}`, avatar)
                    })
                    .catch((err) => {
                      console.log(err);
                    });
                  res.status(200).send({
                    status: 200,
                    message: "Comment sent successfully!",
                    comment: {
                      id: doc._id,
                      user: req.user.username,
                      postId: doc.postId,
                      parent: doc.parent,
                      content: doc.content,
                    },
                  });
                }
              }
            );
          } else {
            Post.findOne({ _id: req.body.post_id })
              .populate("authorId")
              .then((post) => {
                let user = post.authorId;
                let commentNotif = new notification({
                  commiter: req.user._id,
                  receiver: user._id,
                  message: "commented " + doc.content,
                  isSeen: false,
                  icon: "normal",
                  customNotif: false,
                  link: {
                    url: "/comments",
                    props: `${req.body.post_id}`,
                  },
                });
                commentNotif.save((err) => {
                  if (err) {
                    console.log(`Could not send notification to user`);
                  }
                  else {
                    let avatar = req.user.avatar ? 'https://api.filmclub.top' + req.user.avatar : 'https://api.filmclub.top/public/images/avatars/circleAvatar.png'
                    sendSingleNotification(user._id,req.user.username + ' commented: ' + doc.content, `/comments/${req.body.post_id}`, avatar)
                  }
                });
              });
            res.status(200).send({
              status: 200,
              message: "Comment send successfully!",
              comment: {
                id: doc._id,
                user: req.user.username,
                postId: doc.postId,
                parent: doc.parent,
                content: doc.content,
              },
            });
          }
        }
      });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.put(
  "/edit",
  authenticateToken,
  body("body").not().isEmpty().withMessage("Body is required!"),
  body("postID")
    .not()
    .isEmpty()
    .withMessage("You're request does not contain post id")
    .custom((value) => {
      return Post.findOne({
        _id: mongoose.Types.ObjectId(value),
      }).then((post) => {
        if (!post) {
          return Promise.reject("Post Doesn't Exists!");
        }
      });
    }),
  body("target")
    .not()
    .isEmpty()
    .withMessage("Dear reviewer, Can't detect target of this change."),
  body("reason")
    .not()
    .isEmpty()
    .withMessage("You should set your reason to edit this post"),
  body("spoiler")
    .not()
    .isEmpty()
    .withMessage("Choose if this post has spoilers or not.")
    .isBoolean()
    .withMessage("spoiler has to be boolean!"),
  body("critic")
    .not()
    .isEmpty()
    .withMessage("Choose if this post is critic or not.")
    .isBoolean()
    .withMessage("critic has to be a boolean!"),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      } else {
        if (req.user.role === "reviewer") {
          Post.findOneAndUpdate(
            { _id: req.body.postID },
            {
              body: req.body.body,
              critic: req.body.critic,
              spoiler: req.body.spoiler,
            },
            (err, doc) => {
              if (err) {
                res.send.status(500).send({
                  status: 500,
                  message: "Can't update this post right now",
                });
              } else if (doc) {
                let reviewerLog = new reviewlog({
                  reviewer: req.user.username,
                  target: req.body.target,
                  action: "Edit post",
                  reason: req.body.reason,
                });
                reviewerLog.save((err) => {
                  if (err) {
                    res.status(400).send({
                      status: 400,
                      message: "error processing edit post",
                    });
                  } else {
                    let customNotification = new notification({
                      commiter: null,
                      receiver: null,
                      message: req.body.reason,
                      isSeen: false,
                      icon: "warn",
                      customNotif: true,
                      link: {
                        url: "/",
                      },
                    });
                    User.findOne({
                      username: req.body.target,
                    })
                      .then((user) => {
                        if (!user) {
                          console.log("Can't find user");
                        } else {
                          customNotification.receiver = user._id;
                          customNotification.commiter = user._id;
                          customNotification.save((err) => {
                            if (err) {
                              console.log(`Could not edit this post `);
                            }
                          });
                          let avatar = 'https://filmclub.top/img/icons/maskable_icon_x512.png'
                          sendSingleNotification(user._id,' we edited your last post, check out notifications for details.', `/Notifications`, avatar)
                        }
                      })
                      .catch((err) => {
                        console.error(err);
                        res.sendStatus(501);
                      });
                    res.status(200).send({
                      status: 200,
                      message: "Post updated successfully",
                    });
                  }
                });
              } else {
                res.status(400).send({
                  status: 400,
                  message: "Post doesn't exist",
                });
              }
            }
          );
        } else {
          Post.findOneAndUpdate(
            { _id: req.body.postID, authorId: req.user._id },
            { body: req.body.body },
            (err, doc) => {
              if (err) {
                res.send.status(500).send({
                  status: 500,
                  message: "Can't update this post right now",
                });
              } else if (doc) {
                res.status(200).send({
                  status: 200,
                  message: "Post updated successfully",
                });
              } else {
                res.status(400).send({
                  status: 400,
                  message: "Post doesn't exist",
                });
              }
            }
          );
        }
      }
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.delete(
  "/delete",
  authenticateToken,
  body("postID")
    .not()
    .isEmpty()
    .withMessage("You're request does not contain post id")
    .custom((value) => {
      return Post.findOne({
        _id: mongoose.Types.ObjectId(value),
      }).then((post) => {
        if (!post) {
          return Promise.reject("Post Doesn't Exists!");
        }
      });
    }),
  body("target")
    .not()
    .isEmpty()
    .withMessage("Can't detect target of this change."),
  body("reason")
    .not()
    .isEmpty()
    .withMessage("You should set your reason to edit this post"),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      } else {
        if (req.user.role === "reviewer") {
          Post.deleteOne({ _id: req.body.postID }, (err, doc) => {
            if (err) {
              res.send.status(500).send({
                status: 500,
                message: "Can't ban this post right now",
              });
            } else if (doc) {
              let reviewerLog = new reviewlog({
                reviewer: req.user.username,
                target: req.body.target,
                action: "Delete Post",
                reason: req.body.reason,
              });
              reviewerLog.save((err) => {
                if (err) {
                  res.status(400).send({
                    status: 400,
                    message: "error processing ban post",
                  });
                } else {
                  let customNotification = new notification({
                    commiter: null,
                    receiver: null,
                    message: req.body.reason,
                    isSeen: false,
                    icon: "danger",
                    customNotif: true,
                    link: {
                      url: "/",
                    },
                  });
                  User.findOne({
                    username: req.body.target,
                  })
                    .then((user) => {
                      if (!user) {
                        console.log("Can't find user");
                      } else {
                        customNotification.receiver = user._id;
                        customNotification.commiter = user._id;
                        customNotification.save((err) => {
                          if (err) {
                            console.log(`Could not ban this post right now`);
                          }
                        });
                        let avatar = 'https://filmclub.top/img/icons/maskable_icon_x512.png'
                        sendSingleNotification(user._id,' we banned your last post, check out notifications for details.', `/Notifications`, avatar)
                      }
                    })
                    .catch((err) => {
                      console.error(err);
                      res.sendStatus(501);
                    });
                  res.status(200).send({
                    status: 200,
                    message: "Post banned successfully",
                  });
                }
              });
            } else {
              res.status(400).send({
                status: 400,
                message: "Post doesn't exist",
              });
            }
          });
        } else {
          Post.remove(
            { _id: req.body.postID, authorId: req.user._id },
            (err, doc) => {
              if (err) {
                res.send.status(500).send({
                  status: 500,
                  message: "Can't delete this post right now",
                });
              } else if (doc) {
                res.status(200).send({
                  status: 200,
                  message: "Post deleted successfully",
                });
              } else {
                res.status(400).send({
                  status: 400,
                  message: "Post already deleted",
                });
              }
            }
          );
        }
      }
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.delete(
  "/comment/delete",
  authenticateToken,
  body("commentID")
    .not()
    .isEmpty()
    .withMessage("You're request does not contain comment id"),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      } else {
        if (req.user.role === "reviewer") {
          Comment.deleteOne({ _id: req.body.commentID }, (err, doc) => {
            if (err) {
              res.send.status(500).send({
                status: 500,
                message: "Can't delete this comment right now",
              });
            } else if (doc) {
              Comment.deleteMany({ parent: req.body.commentID })
                .then(() => {
                  res.status(200).send({
                    status: 400,
                    message: "Comment deleted successfully",
                  });
                })
                .catch((err) => {
                  res.status(500).send({
                    status: 500,
                    message: "Can't delete comment",
                  });
                });
            } else {
              res.status(400).send({
                status: 400,
                message: "Comment doesn't exist",
              });
            }
          });
        } else {
          Comment.findOne({ _id: req.body.commentID })
            .then((comment) => {
              if (req.user._id.toString() == comment.userId.toString()) {
                Comment.remove({ _id: req.body.commentID })
                  .then(() => {
                    Comment.deleteMany({ parent: req.body.commentID })
                      .then(() => {
                        res.status(200).send({
                          status: 200,
                          message: "Comment deleted succesfully",
                        });
                      })
                      .catch((err) => {
                        res.status(500).send({
                          status: 500,
                          message: "Can't delete comment",
                        });
                      });
                  })
                  .catch((err) => {
                    res.status(500).send({
                      status: 500,
                      message: "Can't delete comment",
                    });
                  });
              } else {
                res.status(403).send({
                  status: 403,
                  message: "You don't have access to delete this comment",
                });
              }
            })
            .catch((err) => {
              res.status(500).send({
                status: 500,
                message: "Can't find amd delete comment now",
              });
            });
        }
      }
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

/*router.get(
  "/list/:username/:page?/:limit?",
  param("username")
    .not()
    .isEmpty()
    .withMessage("Username is required!")
    .matches(/^[a-zA-Z][a-zA-Z0-9\_\.]{3,}$/)
    .withMessage("User Doesn't Exists!")
    .custom((value) => {
      return User.findOne({
        username: mongoose.Types.ObjectId(value),
      }).then((post) => {
        if (!post) {
          return Promise.reject("User Doesn't Exists!");
        }
      });
    }),
  param("page")
    .optional()
    .matches(/^[0-9]+$/)
    .withMessage("Page should be a number"),
  param("limit")
    .optional()
    .matches(/^[0-9]+$/)
    .withMessage("Limit should be a number"),
  (req, res, next) => {
    User.findOne({ username: req.params.username }).then((user) => {
      if (!user) {
        return res.status(400).send({
          status: 400,
          message: "User Doesn't Exists!",
        });
      } else {
        let page = !!req.params.page ? req.params.page : 1;
        let limit = !!req.params.limit ? req.params.limit : 10;
        Post.paginate(
          { authorId: user._id },
          { page: page, limit: limit }
        ).then((result, err) => {
          if (err) {
            console.error(err);
            res.sendStatus(500);
          } else {
            res.send({
              docs: result.docs.map(doc => {
                return User.findOne({ _id: doc.authorId }).then(user => {
                  return {
                    author: user.username,
                    title: doc.title,
                    poster: assetToUrl(doc.poster),
                    spoiler: doc.spoiler,
                    critic: doc.critic,
                    imdb_id: doc.imdbId,
                  };
                }); 
              }),
              totalDocs: result.totalDocs,
              limit: result.limit,
              totalPages: result.totalPages,
              page: result.page,
              pagingCounter: result.pagingCounter,
              hasPrevPage: result.hasPrevPage,
              hasNextPage: result.hasNextPage,
              prevPage: result.prevPage,
              nextPage: result.nextPage,
            });
          }
        });
      }
    });
  }
);*/

router.get(
  "/home/:page?/:limit?",
  param("page")
    .optional()
    .matches(/^[0-9]+$/)
    .withMessage("Page should be a number"),
  param("limit")
    .optional()
    .matches(/^[0-9]+$/)
    .withMessage("Limit should be a number"),
  query("first_date").not().isEmpty(),
  authenticateToken,
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }

      let page = !!req.params.page ? req.params.page : 1;
      let limit = !!req.params.limit ? req.params.limit : 10;
      await Post.paginate(
        { createdAt: { $gte: new Date(req.query.first_date).toISOString() } },
        {
          page: page,
          limit: limit,
          populate: {
            path: "authorId",
            select: "username avatar",
          },
        }
      ).then(async (result, err) => {
        if (err) {
          console.error(err);
          res.sendStatus(500);
        } else {
          let map_to_json = await Promise.all(
            result.docs.map(async function (doc) {
              let username = doc.authorId.username;
              let avatar = doc.authorId.avatar;
              let likes;
              let comments;
              let isLiked;
              await Like.countDocuments({ postId: doc._id })
                .then((counter) => {
                  likes = counter;
                })
                .catch((err) => {
                  console.log(err);
                  res.sendStatus(501);
                });
              await Comment.countDocuments({ postId: doc._id })
                .then((counter) => {
                  comments = counter;
                })
                .catch((err) => {
                  console.log(err);
                  res.sendStatus(501);
                });
              await Like.findOne({
                postId: doc._id,
                userId: req.user._id,
              })
                .then((likeItem) => {
                  if (likeItem) {
                    isLiked = true;
                  }
                })
                .catch((err) => {
                  console.log(err);
                  res.sendStatus(501);
                });
              return {
                id: doc._id,
                author: username,
                authorAvatar: avatar,
                title: doc.title,
                critic: doc.critic,
                score: doc.score,
                spoiler: doc.spoiler,
                imdb_id: doc.imdbId,
                body: doc.body,
                poster: assetToUrl(doc.poster.replace('https://filmclub-api.herokuapp.com', 'https://filmclub.iran.liara.run')),
                createdAt: doc.createdAt,
                updatedAt: doc.updatedAt,
                likes: likes,
                comments: comments,
                isLiked: isLiked,
              };
            })
          );
          res.send({
            docs: map_to_json,
            totalDocs: result.totalDocs,
            limit: result.limit,
            totalPages: result.totalPages,
            page: result.page,
            pagingCounter: result.pagingCounter,
            hasPrevPage: result.hasPrevPage,
            hasNextPage: result.hasNextPage,
            prevPage: result.prevPage,
            nextPage: result.nextPage,
          });
        }
      });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.get(
  "/home_asc/:page?/:limit?",
  param("page")
    .optional()
    .matches(/^[0-9]+$/)
    .withMessage("Page should be a number"),
  param("limit")
    .optional()
    .matches(/^[0-9]+$/)
    .withMessage("Limit should be a number"),
  query("first_date").not().isEmpty(),
  authenticateToken,
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }

      let page = !!req.params.page ? req.params.page : 1;
      let limit = !!req.params.limit ? req.params.limit : 5;
      await Post.paginate(
        { createdAt: { $lte: new Date(req.query.first_date).toISOString() } },
        {
          page: page,
          limit: limit,
          populate: {
            path: "authorId",
            select: "username avatar",
          },
          sort: {
            createdAt: 'desc'
          }
        }
      ).then(async (result, err) => {
        if (err) {
          console.error(err);
          res.sendStatus(500);
        } else {
          let map_to_json = await Promise.all(
            result.docs.map(async function (doc) {
              let username = doc.authorId.username;
              let avatar = doc.authorId.avatar;
              let likes;
              let comments;
              let isLiked;
              await Like.countDocuments({ postId: doc._id })
                .then((counter) => {
                  likes = counter;
                })
                .catch((err) => {
                  console.log(err);
                  res.sendStatus(501);
                });
              await Comment.countDocuments({ postId: doc._id })
                .then((counter) => {
                  comments = counter;
                })
                .catch((err) => {
                  console.log(err);
                  res.sendStatus(501);
                });
              await Like.findOne({
                postId: doc._id,
                userId: req.user._id,
              })
                .then((likeItem) => {
                  if (likeItem) {
                    isLiked = true;
                  }
                })
                .catch((err) => {
                  console.log(err);
                  res.sendStatus(501);
                });
              return {
                id: doc._id,
                author: username,
                authorAvatar: avatar,
                title: doc.title,
                critic: doc.critic,
                score: doc.score,
                spoiler: doc.spoiler,
                imdb_id: doc.imdbId,
                body: doc.body,
                poster: assetToUrl(doc.poster.replace('https://filmclub-api.herokuapp.com', 'https://filmclub.iran.liara.run')),
                createdAt: doc.createdAt,
                updatedAt: doc.updatedAt,
                likes: likes,
                comments: comments,
                isLiked: isLiked,
              };
            })
          );
          res.send({
            docs: map_to_json,
            totalDocs: result.totalDocs,
            limit: result.limit,
            totalPages: result.totalPages,
            page: result.page,
            pagingCounter: result.pagingCounter,
            hasPrevPage: result.hasPrevPage,
            hasNextPage: result.hasNextPage,
            prevPage: result.prevPage,
            nextPage: result.nextPage,
          });
        }
      });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.get(
  "/comments/post/:post_id/:page?/:limit?",
  param("post_id")
    .not()
    .isEmpty()
    .withMessage("Post ID is required!")
    .custom((value) => {
      return Post.findOne({
        _id: mongoose.Types.ObjectId(value),
      }).then((post) => {
        if (!post) {
          return Promise.reject("Post Doesn't Exists!");
        }
      });
    }),
  param("post_id")
    .not()
    .isEmpty()
    .withMessage("Post ID is required!")
    .custom((value) => {
      return Post.findOne({
        _id: mongoose.Types.ObjectId(value),
      }).then((post) => {
        if (!post) {
          return Promise.reject("Post Doesn't Exists!");
        }
      });
    }),
  param("page")
    .optional()
    .matches(/^[0-9]+$/)
    .withMessage("Page should be a number"),
  param("limit")
    .optional()
    .matches(/^[0-9]+$/)
    .withMessage("Limit should be a number"),
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }

      let page = !!req.params.page ? req.params.page : 1;
      let limit = !!req.params.limit ? req.params.limit : 10;

      Post.findOne({ _id: mongoose.Types.ObjectId(req.params.post_id) })
        .then(async (post) => {
          Comment.paginate(
            { postId: post._id, parent: null },
            {
              page: page,
              limit: limit,
              populate: [
                {
                  path: "userId",
                  select: "username avatar name -_id",
                },
                {
                  path: "postId",
                  select: "imdb_id _id title spoiler critic",
                },
              ],
              select: "-__v -updatedAt -parent",
              sort: {createdAt: 'desc'}
            }
          ).then((comments) => {
            res.send(comments);
          });
        })
        .catch(() => {
          res.status(404).send({
            status: 404,
            message: "No comments found",
          });
        });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.get(
  "/comments/parent/:parent",
  param("parent")
    .optional()
    .custom((value) => {
      if (!!value) {
        return Comment.findOne({
          _id: mongoose.Types.ObjectId(value),
        }).then((pc) => {
          if (!pc) {
            return Promise.reject("Parent Comment Doesn't Exists!");
          }
        });
      }
    }),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }
      Comment.find({ parent: req.params.parent })
        .sort({createdAt: 'desc'})
        .populate("userId", "username avatar name -_id")
        .populate({
          path: "parent",
          select: "parent",
        })
        .populate("postId", "imdb_id _id title spoiler critic")
        .then((comments) => {
          res.send({
            comments: comments,
          });
        })
        .catch((err) => {
          console.log(err);
          res.status(404).send({
            status: 404,
            message: "No comments were found.",
          });
        });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.get(
  "/count/likes/:post_id",
  param("post_id")
    .not()
    .isEmpty()
    .withMessage("Post ID is required!")
    .custom((value) => {
      return Post.findOne({
        _id: mongoose.Types.ObjectId(value),
      }).then((post) => {
        if (!post) {
          return Promise.reject("Post Doesn't Exists!");
        }
      });
    }),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }
      Post.findOne({ _id: req.params.post_id })
        .populate("userId", "-_id -__v avatar")
        .then((post) => {
          Like.countDocuments({ postId: req.params.post_id }, (err, count) => {
            if (err) {
              console.error("Error on counting post likes: " + err);
              res.sendStatus(500);
            } else {
              res.send({
                status: 200,
                user_avatar: post.userId.avatar,
                likes: count,
                post_id: req.params.post_id,
              });
            }
          });
        });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.get(
  "/likes/users/:post_id",
  param("post_id")
    .not()
    .isEmpty()
    .withMessage("Post ID is required!")
    .custom((value) => {
      return Post.findOne({
        _id: mongoose.Types.ObjectId(value),
      }).then((post) => {
        if (!post) {
          return Promise.reject("Post Doesn't Exists!");
        }
      });
    }),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }
      Like.find({ postId: req.params.post_id })
        .select("userId -_id")
        .populate("userId", "-_id username avatar name")
        .then((users) => {
          res.send({
            status: 200,
            users: users.map((mapper) => {
              mapper.userId.avatar =
                mapper.userId.avatar !== ""
                  ? assetToUrl(mapper.userId.avatar)
                  : "";
              return mapper.userId;
            }),
          });
        });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.get(
  "/count/comments/:post_id",
  param("post_id")
    .not()
    .isEmpty()
    .withMessage("Post ID is required!")
    .custom((value) => {
      return Post.findOne({
        _id: mongoose.Types.ObjectId(value),
      }).then((post) => {
        if (!post) {
          return Promise.reject("Post Doesn't Exists!");
        }
      });
    }),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }
      Comment.countDocuments({ postId: req.params.post_id }, (err, count) => {
        if (err) {
          console.error("Error on counting post comments: " + err);
          res.sendStatus(500);
        } else {
          res.send({
            status: 200,
            comments_count: count,
            post_id: req.params.post_id,
          });
        }
      });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.post(
  "/refresh_cache",
  authenticateToken,
  body("posts")
    .isArray({ min: 1, max: 10 })
    .withMessage("Invalid size of array."),
  async (req, res, next) => {
   try {
    req.body.posts = JSON.parse(req.body.posts)
    let postIDs = []
    await Promise.all(req.body.posts.map(async (post) => {
      await Like.countDocuments({postId: post}).then(async (likeCounter)=>{
        await Comment.countDocuments({postId: post}).then(async (commentCounter) => {
          await Like.findOne({userId: req.user._id, postId: post}).then((isLiked)=>{
            if (isLiked) {
              postIDs.push({
              id: post,
              likes: likeCounter,
              comments: commentCounter,
              isLiked: true
            })
            }
            else {
              postIDs.push({
                id: post,
                likes: likeCounter,
                comments: commentCounter,
                isLiked: false
              })
            }
          }).catch((err)=>{
            res.status(500).send({
              status:500,
              message: "Can't check if post is liked"
            })
          })
        }).catch((err)=>{
          res.status(500).send({
            status:500,
            message: "Can't get comments counts"
          })
        })
      }).catch((err)=>{
        res.status(500).send({
          status:500,
          message: "Can't get like counts"
        })
      })
    }));
    res.status(200).send({
      updates: postIDs
    })
  }
  catch (e) {
    console.log(e)
    res.status(500).send({
      status:500,
      message: "Error refreshing posts"
    })
  }
}
);

module.exports = router;
