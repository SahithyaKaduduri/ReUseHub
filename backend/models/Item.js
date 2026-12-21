
const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1000
    },

    category: {
      type: String,
      required: true,
      enum: ["Books", "Electronics", "Furniture", "Clothing", "Tools", "Others"]
    },

    condition: {
      type: String,
      default: "Good",
      enum: ["Like New", "Excellent", "Good", "Fair"]
    },

    location: {
      type: String,
      default: ""
    },

    image: {
      type: String,
      default: ""
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    type: {
      type: String,
      enum: ["Donate", "Borrow", "Lend", "Exchange"],
      default: "Donate"
    },
    status: {
      type: String,
      enum: ["Available", "Requested", "Shared", "Removed"],
      default: "Available"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Item", itemSchema);
