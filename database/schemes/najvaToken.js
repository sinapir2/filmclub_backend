const mongoose = require("mongoose");

const najvaTokenSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Types.ObjectId,
        ref: "User"
    },
    najvaToken: String
});

const NajvaTokenModel = mongoose.model("NajvaToken", najvaTokenSchema);


module.exports = {
    najvaTokenSchema: najvaTokenSchema,
    NajvaTokenModel: NajvaTokenModel,
  };
