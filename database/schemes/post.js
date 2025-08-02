const mongoose = require("mongoose");
const { CommentModel } = require("./comment");
const { LikeModel } = require("./like");
const fs = require("fs");
const mongoosePaginate = require("mongoose-paginate-v2");
const { ReportModel } = require("./report");

const postSchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Types.ObjectId,
      required: true,
      ref: "User",
    },
    poster: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    spoiler: {
      type: Boolean,
      required: true,
      default: false,
    },
    critic: {
      type: Boolean,
      required: true,
      default: false,
    },
    imdbId: {
      type: String,
      required: true,
    },
    body: {
      type: String,
      required: true,
    },
      score:{
        type: Number,
          required: true,
          default: 0
      }
  },
  { timestamps: true }
);

postSchema.pre("deleteOne", {document:true},function(next) {
  try {
    fs.unlinkSync(process.cwd() + this.poster);
    LikeModel.deleteMany({ postId: this.getFilter()["_id"] }, (err) => {
      if (err) {
        console.err("There was an error on cascading Lile: " + err);
      }
    });
    CommentModel.deleteMany({ postId: this.getFilter()["_id"] }, (err) => {
      if (err) {
        console.err("There was an error on cascading Comment: " + err);
      }
    });
    ReportModel.deleteMany({ reportedContentType: 'Post', reffedContent: this.getFilter()["_id"] }, (err) => {
      if (err) {
        console.err("There was an error on cascading Report: " + err);
      }
    });
    next();
  } catch (err) {
    console.error(err);
  }
});

postSchema.plugin(mongoosePaginate);
postSchema.methods.comments = async function () {
  let comments_save;
  await CommentModel.find({ postId: this._id, parent: null }).populate("userId", "username avatar name -_id").then(comments => {
    comments_save = comments;
  });
  return comments_save;
};

const Post = mongoose.model("Post", postSchema);

module.exports = {
  postSchema: postSchema,
  PostModel: Post,
};
