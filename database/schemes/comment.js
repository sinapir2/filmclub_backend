const mongoose = require("mongoose");
const connection = require("../connection");
const mongoosePaginate = require("mongoose-paginate-v2");
const { ReportModel } = require("./report");

const commentSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Types.ObjectId,
      required: true,
      ref: "Post"
    },
    userId: {
      type: mongoose.Types.ObjectId,
      required: true,
      ref: "User"
    },
    parent: {
      type: mongoose.Types.ObjectId,
      default: null,
      ref: "Comment"
    },
    content: {
      required: true,
      type: String,
    },
      hasChild: {
          type: Boolean,
          required: true,
          default: false
      }
  },
  { timestamps: true }
);

commentSchema.pre("deleteOne",{document:true}, (next) => {
  try {
    connection.db.collection("comments", (err, comment) => {
      if (err) {
        console.error("Error on deleting child comments: " + err);
      } else {
        comment.deleteMany({ parent: this.getFilter()["_id"] }, (err) => {
          if (err) {
            console.error("Error on deleting child comments: " + err);
          }
        });
      }
    });
    ReportModel.deleteMany({ reportedContentType: 'Comment', reffedContent: this.getFilter()["_id"] }, (err) => {
      if (err) {
        console.err("There was an error on cascading Report: " + err);
      }
    });
  } catch (err) {
    console.error(err);
  }
});

commentSchema.plugin(mongoosePaginate);

const CommentModel = mongoose.model("Comment", commentSchema);

module.exports = {
  commentSchema: commentSchema,
  CommentModel: CommentModel,
};
