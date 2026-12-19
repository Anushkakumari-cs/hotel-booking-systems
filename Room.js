import mongoose from "mongoose";
const roomSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  type: { type: String, required: true },
  description: { type: String, default: "" },
  pricePerNight: { type: Number, required: true, min: 0 },
  capacity: { type: Number, default: 2, min: 1 },
  imageUrl: { type: String, default: "" },
  amenities: [{ type: String }],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });
export default mongoose.model("Room", roomSchema);
