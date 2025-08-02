const mongoose = require("mongoose");
const { CommentModel } = require("./comment");
const { FollowingModel } = require("./follow");
const { LikeModel } = require("./like");
const { PostModel } = require("./post");
const { WatchlistItemModel } = require("./watchlist");
const { notifItemModel } = require("./notification");
const { najvaModel } = require("./najvaToken");
const { lastDateModel } = require("./lastDate");
const fs = require("fs");

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
    },
    name: String,
    password: {
      type: String,
      required: true,
    },
    biography: {
      type: String,
      default: "",
    },
    header: {
      type: String,
      default: "",
    },
    role: {
      type: String,
      enum: ["user", "reviewer"],
      default: "user",
    },
    avatar: {
      type: String,
      default: "",
    }
  },
  { timestamps: true }
);

userSchema.pre("deleteOne", { doc: true, query: true }, function (next) {
  try {
    try {
      if (this.avatar) fs.unlinkSync(process.cwd() + this.avatar);
      if (this.header) fs.unlinkSync(process.cwd() + this.header);
    } catch (err) {
      console.error("Error on delete account: " + err);
    }
    WatchlistItemModel.deleteMany(
      { userId: this.getFilter()["_id"] },
      (err) => {
        if (err) {
          console.err("There was an error on cascading Watchlist: " + err);
        }
      }
    );
    FollowingModel.deleteMany(
      { followerUsername: this.getFilter()["_id"] },
      (err) => {
        if (err) {
          console.err(
            "There was an error on cascading Follow(as follower): " + err
          );
        }
      }
    );
    FollowingModel.deleteMany(
      { followingUsername: this.getFilter()["_id"] },
      (err) => {
        if (err) {
          console.err(
            "There was an error on cascading Followw(as following): " + err
          );
        }
      }
    );
    PostModel.deleteMany({ authorId: this.getFilter()["_id"] }, (err) => {
      if (err) {
        console.err("There was an error on cascading Post: " + err);
      }
    });
    LikeModel.deleteMany({ userId: this.getFilter()["_id"] }, (err) => {
      console.log("deleting likes of user");
      console.log("user id: " + this._id);
      if (err) {
        console.err("There was an error on cascading Like: " + err);
      }
    });
    CommentModel.deleteMany({ userId: this.getFilter()["_id"] }, (err) => {
      if (err) {
        console.err("There was an error on cascading Comment: " + err);
      }
    });
    notifItemModel.deleteMany({ receiver: this.getFilter()["_id"] }, (err) => {
      if (err) {
        console.err("There was an error on cascading Comment: " + err);
      }
    });
    notifItemModel.deleteMany({ commiter: this.getFilter()["_id"] }, (err) => {
      if (err) {
        console.err("There was an error on cascading Comment: " + err);
      }
    });
    ReportModel.deleteMany({ reportedContentType: 'Post', reffedContent: this.getFilter()["_id"] }, (err) => {
      if (err) {
        console.err("There was an error on cascading Report: " + err);
      }
    });
      najvaModel.deleteMany({ userId: this.getFilter()["_id"] }, (err) => {
          if (err) {
              console.err("There was an error on cascading najva: " + err);
          }
      });
      lastDateModel.deleteMany({ userId: this.getFilter()["_id"] }, (err) => {
          if (err) {
              console.err("There was an error on cascading last date: " + err);
          }
      });
    next();
  } catch (err) {
    console.error(err);
  }
});

const User = mongoose.model("User", userSchema);

module.exports = {
  userSchema: userSchema,
  UserModel: User,
};
