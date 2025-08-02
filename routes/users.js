const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const fs = require("fs");
const sharp = require('sharp');
const upload = require("multer")({
  dest: "uploads/",
  limits: {
    fileSize: '5MB'
  }
});
const {
  body,
  param,
  oneOf,
  check,
  validationResult,
} = require("express-validator");
const { UserModel: User } = require("../database/schemes/user");
const {
  reviewerItemModel: reviewlog,
} = require("../database/schemes/reviewerLog");
const {
  FollowingModel: Following,
} = require("../database/schemes/follow");
const {
  notifItemModel: notification,
} = require("../database/schemes/notification");
const {
  dateModel: dateModel,
} = require("../database/schemes/lastDate");
const { PostModel: Post } = require("../database/schemes/post");
const {
  generateAccessToken,
  authenticateToken,
} = require("../database/jwt_token_fucntions");
const mmm = require('mmmagic');
const { sendSingleNotification } = require("../utils/utils");
const Magic = mmm.Magic;

/**
 * @name me
 * @summary Get logged in user info.
 */
router.get("/me", authenticateToken, (req, res, next) => {
  try {
    /**
     * If app crashes, just remove <|| null> part. 
     * This part pretends happening errors when the variable is undefined.
     */
    res.send({
      status: 200,
      email: req.user.email || null,
      name: req.user.name || null,
      username: req.user.username || null,
      biography: req.user.biography || null,
      header: req.user.header || null,
      role: req.user.role || null,
      avatar: req.user.avatar || null,
    });
  }
  catch (err) {
    console.error(err);
    res.sendStatus(500);
  }
});

/**
 * @summary Searchs users by username by like method.
 * @param username username searching for.
 */
router.post(
  "/searchUsers",
  body("username")
    .not()
    .isEmpty()
    .withMessage("User is required")
    .matches(/^[a-zA-Z][a-zA-Z0-9\_\.]{3,}$/)
    .withMessage("Invalid user characters"),
  authenticateToken,
  (req, res, next) => {
    try {
      User.find({ username: new RegExp(req.body.username + ".*", "i") })
        .select("-_id username avatar biography")
        .limit(20)
        .then((result) => {
          res.status(200).send({
            status: 200,
            users: result,
            username: req.body.username,
          });
        })
        .catch((err) => {
          res.status(500).send({
            status: 500,
            message: "Server Error",
          });
        });
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

/**
 * @summary Registers an user. Then creates a welcome notificatuon.
 * @param {string} email
 * @param {string} username
 * @param {string} name
 * @param {string} password
 * @param {string} password_confirm
 */
router.post(
  "/",
  body("email")
    .not()
    .isEmpty()
    .withMessage("Email is required!")
    .isEmail()
    .normalizeEmail()
    .withMessage("Email is invalid.")
    .custom((value) => {
      return User.findOne({
        email: value,
      }).then((user) => {
        if (!!user) {
          return Promise.reject("E-mail already in use");
        }
      });
    }),
  body("username")
    .not()
    .isEmpty()
    .withMessage("Username is required!")
    .matches(/^[a-zA-Z][a-zA-Z0-9\_\.]{3,}$/)
    .withMessage(
      "Username is invalid. Use Digits, English alphabets, underlines and dots. It has to begin with a letter."
    )
    .custom((value) => {
      return User.findOne({
        username: value,
      }).then((user) => {
        if (!!user) {
          return Promise.reject("Username already in use");
        }
      });
    }),
  body("name")
    .not()
    .isEmpty()
    .withMessage("Please enter your name!")
    .matches(/^[A-Za-z\. ]+$/)
    .withMessage("Please enter your name in English!"),
  body("password")
    .not()
    .isEmpty()
    .withMessage("Please set a password!")
    .matches(/^[a-zA-Z0-9\#\@\.\_\-\^\$\*\=\+\{\}\(\)]{6,}$/)
    .withMessage(
      "Please use only alphabets, digits, characters #@._-^$*=+{}()"
    ),
  body("password_confirm").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Password confirmation does not match password");
    } else {
      return true;
    }
  }),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({
        errors: errors.array(),
      });
    } else {
      bcrypt.hash(req.body.password, 10, (err, password) => {
        if (err) {
          console.error("Bcrypt encrypting error: " + err);
          res.status(501).send({
            status: 501,
            error: "There was a trouble creating user!",
          });
        } else {
          try {
            let user = new User({
              email: req.body.email,
              username: req.body.username,
              name: req.body.name,
              password: password,
            });
            user.save((err) => {
              if (err) {
                res.status(400).send({
                  status: 400,
                  message:
                    "There was an error creating your user. Please try again later.",
                });
              } else {
                let customNotification = new notification({
                  commiter: null,
                  receiver: null,
                  message: "Welcome here",
                  isSeen: false,
                  icon: "normal",
                  customNotif: true,
                  link: {
                    url: "/",
                  },
                });
                User.findOne({
                  username: req.body.username,
                }).then((user) => {
                  if (!user) {
                    console.log("Can't find user");
                  } else {
                    customNotification.receiver = user._id;
                    customNotification.commiter = user._id;
                    customNotification.save((err) => {
                      if (err) {
                        console.log(
                          `Could not send welcome to user ${req.body.username}`
                        );
                      }
                    });
                  }
                }).catch((err) => {
                  console.error(err);
                  res.sendStatus(501);
                });
                res.status(200).send({
                  status: 200,
                  message: "Registering process was successful!",
                  token: generateAccessToken({
                    username: user.username,
                    email: user.email,
                    name: user.name,
                  }),
                });
              }
            });
          } catch (err) {
            console.error(err);
            res.sendStatus(501);
          }
        }
      });
    }
  }
);

/**
 * @summary Login user
 * @param login email or username
 * @param password
 */
router.post(
  "/login",
  oneOf([
    check("login")
      .not()
      .isEmpty()
      .withMessage("Email is required!")
      .isEmail()
      .normalizeEmail()
      .withMessage("Email is invalid.")
      .custom((value) => {
        return User.findOne({
          email: value,
        }).then((user) => {
          if (!user) {
            return Promise.reject("User Doesn't exists");
          }
        });
      }),
    check("login")
      .not()
      .isEmpty()
      .withMessage("Username is required!")
      .matches(/^[a-zA-Z][a-zA-Z0-9\_\.]{3,}$/)
      .withMessage("User Doesn't exists")
      .custom((value) => {
        return User.findOne({
          username: value,
        }).then((user) => {
          if (!user) {
            return Promise.reject("User Doesn't exists");
          }
        });
      }),
  ]),
  body("password")
    .not()
    .isEmpty()
    .withMessage("Password is required!")
    .matches(/^[a-zA-Z0-9\#\@\.\_\-\^\$\*\=\+\{\}\(\)]{6,}$/)
    .withMessage("User Doesn't exists!"),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      } else {
        let login_sentence = /\S+@\S+\.\S+/.test(req.body.login)
          ? "email"
          : "username";

        User.findOne({ [login_sentence]: req.body.login }).then((user) => {
          bcrypt.compare(req.body.password, user.password, (err, result) => {
            if (err) {
              console.error("Bcrypt Error: " + err);
            }

            if (!result) {
              res.status(401).send({
                status: 401,
                message: "User Doesn't exists",
              });
            } else {
              res.status(200).send({
                status: 200,
                message: "Authorized successfully!",
                token: generateAccessToken({
                  username: user.username,
                  email: user.email,
                  name: user.name,
                }),
              });
            }
          });
        }).catch(err => {
          console.error(err);
          res.status(500).send({
            message: "no user exists!"
          });
        });
      }
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

/**
 * @name is_email_available
 * @summary Checks email availability
 * @param email
 */
router.get(
  "/is_email_available/:email",
  param("email")
    .not()
    .isEmpty()
    .withMessage("Email is required!")
    .isEmail()
    .normalizeEmail()
    .withMessage("Email is invalid."),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      } else {
        let email = req.params.email;

        try {
          User.findOne({ email: email }).then((user) => {
            if (!user) {
              res.status(200).send({
                status: 200,
                availability: true,
                message: "Email is available!",
              });
            } else {
              res.status(200).send({
                status: 200,
                availability: false,
                message: "Email is not available!",
              });
            }
          }).catch(err => {
            console.error(err);
            res.status(500).send({
              message: "User exists!"
            });
          });
        } catch (e) {
          res.status(400).send({
            status: 400,
            message: "Bad Request, ID is invalid!",
          });
        }
      }
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

/**
 * @name is_username_available
 * @summary Checks if username is available
 * @param username
 */
router.get(
  "/is_username_available/:username",
  param("username")
    .not()
    .isEmpty()
    .withMessage("Username is required!")
    .matches(/^[a-zA-Z][a-zA-Z0-9\_\.]{3,}$/)
    .withMessage(
      "Username is invalid. Use Digits, English alphabets, underlines and dots. It has to begin with a letter."
    ),
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }

      let username = req.params.username;

      try {
        User.findOne({
          username: username,
        }).then((user) => {
          if (!user) {
            res.status(200).send({
              status: 200,
              availability: true,
              message: "Username is available!",
            });
          } else {
            res.status(200).send({
              status: 200,
              availability: false,
              message: "Username is not available!",
            });
          }
        }).catch(e => {
          console.log(e);
          res.status(400).send({
            status: 400,
            message: "Bad Request, ID is invalid!",
          });
        });
      } catch (e) {
        res.status(400).send({
          status: 400,
          message: "Bad Request, ID is invalid!",
        });
      }
    } catch (err) {
      console.log(err);
      res.sendStatus(501);
    }
  }
);

router.delete(
  "/",
  body("target"),
  body("reason"),
  body("password")
    .not()
    .isEmpty()
    .withMessage("Password is required!")
    .matches(/^[a-zA-Z0-9\#\@\.\_\-\^\$\*\=\+\{\}\(\)]{6,}$/)
    .withMessage("Password is incorrect!"),
  authenticateToken,
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      } else {
        if (req.user.role == "reviewer") {
          if (!req.body.target || !req.body.reason) {
            res.status(403).send({
              status: 403,
              message: "Specify account to ban and reason",
            });
          } else {
            User.deleteOne({ username: req.body.target }, (err) => {
              if (err) {
                console.error(err);
                res.status(500).send({
                  status: 500,
                  message: "There was an error while deleting the account!",
                });
              } else {
                let reviewerLog = new reviewlog({
                  reviewer: req.user.username,
                  target: req.body.target,
                  action: "Ban user",
                  reason: req.body.reason,
                });
                reviewerLog.save((err) => {
                  if (err) {
                    res.status(400).send({
                      status: 400,
                      message: "error processing ban user",
                    });
                  } else {
                    res.status(200).send({
                      status: 200,
                      message: "Account banned successfully!",
                    });
                    let avatar = 'https://filmclub.top/img/icons/maskable_icon_x512.png'
                    sendSingleNotification(req.body.target, ' Unfortunately your account has been banned.', `/`)
                  }
                });
              }
            });
          }
        } else {
          let user = req.user;
          if (!user) {
            res.sendStatus(403);
          } else {
            bcrypt
              .compare(req.body.password, user.password)
              .then((result) => {
                if (!result) {
                  res.status(403).send({
                    status: 403,
                    message: "Password is incorrect.",
                  });
                } else {
                  User.deleteOne({ _id: user._id }, (err) => {
                    if (err) {
                      console.error(err);
                      res.status(500).send({
                        status: 500,
                        message: "There was an error while deleting account!",
                      });
                    } else {
                      res.status(200).send({
                        status: 200,
                        message: "Account deleted successfully!",
                      });
                    }
                  });
                }
              })
              .catch((err) => {
                console.error(err);
                res.sendStatus(501);
              });
          }
        }
      }
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);

router.put("/update/bio", authenticateToken, (req, res, next) => {
  try {
    let user = req.user;
    user.biography = req.body.bio;
    user.save((err) => {
      if (err) {
        console.error("Error on update bio:" + err);
        res.status(400).send({
          status: 400,
          message: "Something went wrong...",
        });
      } else {
        res.status(200).send({
          status: 200,
          message: "Bio updated successfully!",
        });
      }
    });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});

const avatar_upload = upload.single("avatar");
router.put(
  "/upload_avatar",
  authenticateToken,
  (req, res, next) => {
    try {
      avatar_upload(req, res, (err) => {
        if (err || !req.file) {
          console.error("Avatar upload error: " + err);
          return res.status(400).send({
            status: 400,
            message: "Unknown feild sent!",
          });
        } else {
          if (typeof req.file === "undefined") {
            return res.status(400).send({
              status: 400,
              errors: [
                {
                  msg: "Avatar is required!",
                  param: "avatar",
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
              fs.unlinkSync(file_exact_path);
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
              fs.unlinkSync(file_exact_path);
              return res.status(400).send({
                status: 400,
                errors: [
                  {
                    msg: "Avatar file type is not valid!",
                    param: "avatar",
                    location: "body",
                  },
                ],
              });
            } else {
              let old_avatar = req.user.avatar;

              if (
                old_avatar !== "" &&
                fs.existsSync(process.cwd() + old_avatar)
              ) {
                fs.unlinkSync(process.cwd() + old_avatar);
              }

              sharp(file_exact_path)
                .resize(100, 100)
                .toFile(file_exact_path + ".webp")
                .then((_) => {
                  fs.unlinkSync(file_exact_path);
                  file_exact_path = file_exact_path + ".webp";
                  let sub_uri = `/public/images/avatars/${req.user.username}.webp`;
                  let file_new_path = process.cwd() + sub_uri;
                  fs.rename(file_exact_path, file_new_path, (err) => {
                    if (err) {
                      console.err("Uploading avatar error: " + err);
                      res.sendStatus(501);
                    } else {
                      req.user.avatar = sub_uri;

                      req.user.save((err, doc) => {
                        if (err) {
                          console.log("Saving avatar error: " + err);
                          res.sendStatus(501);
                        } else {
                          res.status(200).send({
                            status: 200,
                            message: "Avatar uploaded successfully!",
                            uri: encodeURI(process.env.APP_URL + sub_uri),
                          });
                        }
                      });
                    }
                  });
                })
                .catch((err) => {
                  console.error(err);
                  res.sendStatus(500);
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

const header_upload = upload.single("header");
router.put(
  "/upload_header",
  authenticateToken,
  (req, res, next) => {
    try {
      header_upload(req, res, (err) => {
        if (err || !req.file) {
          console.error("Header upload error: " + err);
          res.status(400).send({
            status: 400,
            message: "Unknown feild sent!",
          });
        } else {
          if (typeof req.file === "undefined") {
            return res.status(400).send({
              status: 400,
              errors: [
                {
                  msg: "Header is required!",
                  param: "Header",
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
              fs.unlinkSync(file_exact_path);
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
              fs.unlinkSync(file_exact_path);
              return res.status(400).send({
                status: 400,
                errors: [
                  {
                    msg: "Header file type is not valid!",
                    param: "header",
                    location: "body",
                  },
                ],
              });
            } else {
              let old_header = req.user.header;

              if (
                old_header !== "" &&
                fs.existsSync(process.cwd() + old_header)
              ) {
                fs.unlinkSync(process.cwd() + old_header);
              }

              let sub_uri =
                "/public/images/headers/" +
                req.file.filename +
                "." +
                req.file.originalname;
              let file_new_path = process.cwd() + sub_uri;
              fs.rename(file_exact_path, file_new_path, (err) => {
                if (err) {
                  console.error("Uploading header error: " + err);
                  res.sendStatus(501);
                } else {
                  req.user.header = sub_uri;

                  req.user.save((err, doc) => {
                    if (err) {
                      console.log("Saving avatar error: " + err);
                      res.sendStatus(500);
                    } else {
                      res.status(200).send({
                        status: 200,
                        message: "Header uploaded successfully!",
                        uri: encodeURI(process.env.APP_URL + sub_uri),
                      });
                    }
                  });
                }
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

router.put(
  "/update/name",
  body("name")
    .not()
    .isEmpty()
    .withMessage("Please enter your name!")
    .matches(/^[A-Za-z\. ]+$/)
    .withMessage("Please enter your name in English!"),
  authenticateToken,
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }

      let user = req.user;
      user.name = req.body.name;
      user.save((err) => {
        if (err) {
          res.status(400).send({
            status: 400,
            message: "Something went wrong...",
          });
        } else {
          res.status(200).send({
            status: 200,
            message: "Name updated successfully!",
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
  "/follow/:username",
  param("username")
    .not()
    .isEmpty()
    .withMessage("Username is required!")
    .withMessage(
      "User Doesn't Exists!"
    ).custom((value) => {
      return User.findOne({
        username: value,
      }).then((user) => {
        if (!user) {
          return Promise.reject("User Doesn't Exists!");
        }
      });
    }),
  authenticateToken,
  (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
        });
      }

      if (req.params.username.toString() === req.user.username.toString()) {
        res.status(400).send({
          status: 400,
          message: "You can't follow yourself!",
        });
      } else {
        User.findOne({ username: req.params.username })
          .then((user) => {
            Following.findOne({
              followerUsername: req.user._id,
              followingUsername: user._id,
            }).then((followRecord) => {
              if (!!followRecord) {
                followRecord.remove((err) => {
                  if (err) {
                    res.status(500).send({
                      status: 500,
                      message: "There was an error while unfollowing user!",
                    });
                  } else {
                    res.status(200).send({
                      status: 200,
                      message: "User unfollowed successfully!",
                    });
                  }
                });
              } else {
                let newFollowRecord = new Following({
                  followerUsername: req.user._id,
                  followingUsername: user._id,
                });
                newFollowRecord.save((err) => {
                  if (err) {
                    res.status(500).send({
                      status: 500,
                      message: "There was an error while following user.",
                    });
                  } else {
                    let followNotification = new notification({
                      commiter: req.user._id,
                      message: "started following you",
                      isSeen: false,
                      icon: "normal",
                      customNotif: false,
                      receiver: user._id,
                      link: {
                        url: `/users/${req.user.username}`,
                      },
                    });
                    followNotification.save((err) => {
                      if (err) {
                        console.error(err);
                      }
                    });
                    res.status(200).send({
                      status: 200,
                      message: "User followed successfully!",
                    });
                    let avatar = req.user.avatar ? 'https://api.filmclub.top' + req.user.avatar : 'https://api.filmclub.top/public/images/avatars/circleAvatar.png'
                    sendSingleNotification(user._id, req.user.username + ' started following you', `/users/${req.user.username}`, avatar)
                  }
                });
              }
            });
          })
          .catch((err) => {
            console.error(err);
            res.status(404).send({
              status: 404,
              message: "Can't find user",
            });
          });
      }
    } catch (err) {
      console.error(err);
      res.sendStatus(501);
    }
  }
);
router.get("/checkFollow/:username", authenticateToken, body(''), (req, res, next) => {
  try {
    User.findOne({ username: req.params.username })
      .then((user) => {
        Following.findOne(
          {
            followerUsername: req.user._id,
            followingUsername: user._id,
          },
          (err, result) => {
            if (err || result == null) {
              res.status(200).send({
                status: 200,
                isFollowed: false,
              });
            } else {
              res.status(200).send({
                status: 200,
                isFollowed: true,
              });
            }
          }
        );
      })
      .catch((err) => {
        res.status(400).send({
          status: 400,
          message: "Can't find user",
        });
      });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});
router.get("/followers", authenticateToken, (req, res, next) => {
  try {
    Following.find({
      followingUsername: req.user._id,
    })
      .select("_id followerUsername")
      .populate("followerUsername", "username avatar -_id")
      .then((followers) => {
        res.send({
          status: 200,
          followers: followers,
        });
      })
      .catch((err) => {
        res.status(400).send({
          status: 400,
          message: "Can't find user",
        });
      });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});
router.get("/followings", authenticateToken, (req, res, next) => {
  try {
    Following.find({
      followerUsername: req.user._id,
    })
      .select("_id followingUsername")
      .populate("followingUsername", "username avatar -_id")
      .then((followings) => {
        res.send({
          status: 200,
          followings: followings,
        });
      })
      .catch((err) => {
        res.status(400).send({
          status: 400,
          message: "Can't find user",
        });
      });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});
router.get("/userfollowers/:userId", authenticateToken, body(''), (req, res, next) => {
  try {
    Following.find({ followingUsername: req.params.userId }).select("_id followerUsername")
      .populate("followerUsername", "username avatar -_id").then((users) => {
        res.status(200).send({
          status: 200,
          followers: users
        })
      }).catch((err) => {
        res.status(400).send({
          status: 400,
          message: "Can't find user",
        });
      })
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});
router.get("/userfollowings/:userId", authenticateToken, body(''), (req, res, next) => {
  try {
    Following.find({ followerUsername: req.params.userId }).select("_id followingUsername")
      .populate("followingUsername", "username avatar -_id").then((users) => {
        res.status(200).send({
          status: 200,
          followings: users
        })
      }).catch((err) => {
        res.status(400).send({
          status: 400,
          message: "Can't find user",
        });
      })
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});
router.get("/notifications", authenticateToken, (req, res, next) => {
  try {
    notification
      .find({
        receiver: req.user._id,
      })
      .then((notifications) => {
        let notificationsList = [];
        notifications.forEach((notificationItem) => {
          User.findOne({ _id: notificationItem.commiter })
            .then((user) => {
              let obj = {
                commiter: user.username,
                avatar: user.avatar,
                message: notificationItem.message,
                icon: notificationItem.icon,
                isSeen: notificationItem.isSeen,
                date: notificationItem.createdAt,
                customNotif: notificationItem.customNotif,
                link: notificationItem.link[0]
              };
              notificationsList.push(obj);
              if (notificationsList.length == notifications.length) {
                res.status(200).send({
                  status: 200,
                  notifications: notificationsList,
                });
              }
            })
            .catch(() => {
              res.status(500).send({
                status: 500,
                message: "Can't get notifications list",
              });
            });
        });
      })
      .catch((err) => {
        console.error(err);
        res.status(500).send({
          status: 500,
          message: "Can't get notifications list",
        });
      });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});

router.put("/seenNotifications", authenticateToken, (req, res, next) => {
  try {
    notification
      .updateMany({ receiver: req.user._id }, { $set: { isSeen: true } })
      .then((response) => {
        res.status(200).send({
          status: 200,
          message: "Notifications set to seen successfully",
        });
      })
      .catch((err) => {
        res.status(500).send({
          status: 500,
          message: "Can't change notifications status",
        });
      });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});

// get follower , following and post count
router.get("/userstatitic", authenticateToken, (req, res, next) => {
  try {
    Following.countDocuments({ followerUsername: req.user._id })
      .then((FollowingCount) => {
        Following.countDocuments({ followingUsername: req.user._id })
          .then((FollowerCount) => {
            Post.countDocuments({ authorId: req.user._id })
              .then((PostsCount) => {
                res.status(200).send({
                  status: 200,
                  followers: FollowerCount,
                  following: FollowingCount,
                  posts: PostsCount,
                });
              })
              .catch((err) => {
                res.status(500).send({
                  status: 500,
                  message: "Can't get posts count",
                });
              });
          })
          .catch((err) => {
            res.status(500).send({
              status: 500,
              message: "Can't get follower count",
            });
          });
      })
      .catch((err) => {
        res.status(500).send({
          status: 500,
          message: "Can't get following count",
        });
      });
  } catch (err) {
    console.error(err);
    res.sendStatus(501);
  }
});
router.put(
  "/lastDate",
  authenticateToken,
  body("date")
    .not()
    .isEmpty()
    .withMessage("date is requried"),
  (req, res, next) => {
    try {
      let options = { upsert: true, new: true, setDefaultsOnInsert: true };
      dateModel.findOneAndUpdate({ userId: req.user._id }, { date: req.body.date }, options).then(() => {
        res.sendStatus(200)
      }).catch(() => {
        res.sendStatus(500)
      })
    }
    catch (e) {
      console.log(e)
      res.status(500).send({
        status: 500,
        message: "Error getting date"
      })
    }
  }
);
router.get(
  "/lastDate",
  authenticateToken,
  (req, res, next) => {
    try {
      dateModel.findOne({ userId: req.user._id }).select('-_id date').then((date) => {
        if (date) {
          res.status(200).send({
            status: 200,
            date: date.date
          })
        }
        else {
          res.status(200).send({
            status: 200,
            date: '2021-07-09T15:19:28.750Z'
          })
        }
      }).catch(() => {
        res.sendStatus(500)
      })
    }
    catch (e) {
      console.log(e)
      res.status(500).send({
        status: 500,
        message: "Error getting date"
      })
    }
  }
);
/* This has to be sticked to end of file cause can confuse routing */
router.get(
  "/users/:username",
  param("username")
    .not()
    .isEmpty()
    .withMessage("Username is required!")
    .matches(/^[a-zA-Z][a-zA-Z0-9\_\.]{3,}$/)
    .withMessage(
      "Username is invalid. Use Digits, English alphabets, underlines and dots. It has to begin with a letter."
    ),
  (req, res, next) => {
    try {
      let username = req.params.username;
      User.findOne({
        username: username,
      })
        .then((user) => {
          if (!user) {
            res.status(404).send({
              status: 404,
              message: "user not found!",
            });
          } else {
            Following.countDocuments({ followingUsername: user._id }).then((followersCount) => {
              Following.countDocuments({ followerUsername: user._id }).then((followingsCount) => {
                Post.countDocuments({ authorId: user._id }).then((postsCount) => {
                  res.status(200).send({
                    user: {
                      id: user._id,
                      name: user.name,
                      biography: user.biography,
                      header: user.header,
                      role: user.role,
                      avatar: user.avatar,
                      followings: followingsCount,
                      followers: followersCount,
                      posts: postsCount
                    },
                  });
                }).catch((err) => {
                  res.status(404).send({
                    status: 404,
                    message: "user not found!",
                  });
                })
              }).catch((err) => {
                res.status(404).send({
                  status: 404,
                  message: "user not found!",
                });
              })
            }).catch((err) => {
              res.status(404).send({
                status: 404,
                message: "user not found!",
              });
            })
          }
        })
        .catch((err) => {
          console.log(err);
          res.status(500).send({
            status: 500,
            message: "Can't find user!",
          });
        });
    } catch (e) {
      res.status(400).send({
        status: 400,
        message: "Bad Request, username is invalid!",
      });
    }
  }
);

module.exports = router;
