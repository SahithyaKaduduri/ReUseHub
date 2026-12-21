
const express = require("express");
const Item = require("../models/Item");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

const categories = ["Books", "Electronics", "Furniture", "Clothing", "Tools", "Others"];
const conditions = ["Like New", "Excellent", "Good", "Fair"];
const itemTypes = ["Donate", "Borrow", "Lend", "Exchange"];

// CREATE ITEM
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      condition,
      location,
      image
    } = req.body;

    if (!title?.trim() || !description?.trim() || !category || !location?.trim()) {
      return res.status(400).json({
        message: "Title, description, category and location are required"
      });
    }

    if (!categories.includes(category) || !conditions.includes(condition) || !itemTypes.includes(req.body.type || "Donate")) {
      return res.status(400).json({ message: "Choose a valid category, condition and listing type" });
    }

    const newItem = await Item.create({
      title,
      description,
      category,
      condition,
      location,
      image,
      type: req.body.type || "Donate",
      owner: req.userId
    });

    const populatedItem = await newItem.populate("owner", "name email");
    res.status(201).json({
      message: "Item shared successfully",
      item: {
        ...populatedItem.toObject(),
        id: populatedItem._id.toString(),
        name: populatedItem.title,
        ownerId: populatedItem.owner._id.toString(),
        owner: populatedItem.owner.name
      }
    });

  } catch (error) {
    console.error("Share item error:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    res.status(500).json({
      message: "Unable to share item"
    });
  }
});

// GET ALL AVAILABLE ITEMS
router.get("/", async (req, res) => {
  try {
    const items = await Item.find({ status: "Available" })
      .populate("owner", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(items.map((item) => ({
      ...item.toObject(),
      id: item._id.toString(),
      name: item.title,
      ownerId: item.owner?._id?.toString(),
      owner: item.owner?.name || "Community member"
    })));

  } catch (error) {
    console.error("Get items error:", error);

    res.status(500).json({
      message: "Unable to fetch items"
    });
  }
});

// GET ITEMS SHARED BY LOGGED-IN USER
router.get("/my-items", authMiddleware, async (req, res) => {
  try {
    const items = await Item.find({ owner: req.userId, status: { $ne: "Removed" } }).populate("owner", "name").sort({ createdAt: -1 });

    res.status(200).json(items.map((item) => ({ ...item.toObject(), id: item._id.toString(), name: item.title, ownerId: item.owner._id.toString(), owner: item.owner.name })));

  } catch (error) {
    console.error("My items error:", error);

    res.status(500).json({
      message: "Unable to fetch your items"
    });
  }
});

router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const item = await Item.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId, status: { $ne: "Removed" } },
      { status: "Removed" },
      { new: true }
    );
    if (!item) return res.status(404).json({ message: "Item not found" });
    return res.json({ message: "Item removed", item });
  } catch (error) {
    if (error.name === "CastError") return res.status(400).json({ message: "Invalid item id" });
    console.error("Remove item error:", error);
    return res.status(500).json({ message: "Unable to remove item" });
  }
});

module.exports = router;
