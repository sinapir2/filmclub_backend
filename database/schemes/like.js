const mongoose = require("mongoose");

const likeSchema = new mongoose.Schema({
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
});

const LikeModel = mongoose.model("Like", likeSchema);

module.exports = {
  likeSchema: likeSchema,
  LikeModel: LikeModel,
};
