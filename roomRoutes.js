import { Router } from "express";
import Room from "../models/Room.js";
import Booking from "../models/Booking.js";
import { protect, adminOnly } from "../middleware/auth.js";
const router = Router();

router.get("/", async (_req, res, next) => {
  try { res.json(await Room.find({ isActive: true }).sort({ createdAt: -1 })); } catch (e) { next(e); }
});
router.get("/:id/availability", async (req, res, next) => {
  try {
    const { checkIn, checkOut } = req.query;
    if (!checkIn || !checkOut || new Date(checkOut) <= new Date(checkIn))
      return res.status(400).json({ message: "Provide a valid check-in and check-out date." });
    const conflict = await Booking.exists({
      room: req.params.id, status: "confirmed",
      checkIn: { $lt: new Date(checkOut) }, checkOut: { $gt: new Date(checkIn) }
    });
    res.json({ available: !conflict });
  } catch (e) { next(e); }
});
router.post("/", protect, adminOnly, async (req, res, next) => {
  try {
    const room = await Room.create(req.body);
    res.status(201).json(room);
  } catch (e) { next(e); }
});
router.put("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const room = await Room.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!room) return res.status(404).json({ message: "Room not found." });
    res.json(room);
  } catch (e) { next(e); }
});
router.delete("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const room = await Room.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!room) return res.status(404).json({ message: "Room not found." });
    res.json({ message: "Room archived." });
  } catch (e) { next(e); }
});
export default router;
