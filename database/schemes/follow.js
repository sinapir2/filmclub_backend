const mongoose = require("mongoose");

const followingSchema = new mongoose.Schema({
  followerUsername: {
    type: mongoose.Types.ObjectId,
    required: true,
    ref: "User"
  },
  followingUsername: {
    type: mongoose.Types.ObjectId,
    required: true,
    ref: "User"
  }
});

const FollowingModel = mongoose.model("Following", followingSchema, "follows");

module.exports = {
  followSchema: followingSchema,
  FollowingModel: FollowingModel,
};
