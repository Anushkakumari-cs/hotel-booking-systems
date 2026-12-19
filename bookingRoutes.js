import { Router } from "express";
import Booking from "../models/Booking.js";
import Room from "../models/Room.js";
import { protect, adminOnly } from "../middleware/auth.js";
const router = Router();

router.post("/", protect, async (req, res, next) => {
  try {
    const { roomId, checkIn, checkOut, guests } = req.body;
    const start = new Date(checkIn), end = new Date(checkOut);
    if (!roomId || !checkIn || !checkOut || !Number.isInteger(Number(guests)) ||
        Number(guests) < 1 || Number.isNaN(start.getTime()) || end <= start || start < new Date(new Date().toDateString()))
      return res.status(400).json({ message: "Enter valid dates and guest details." });
    const room = await Room.findOne({ _id: roomId, isActive: true });
    if (!room) return res.status(404).json({ message: "Room not found." });
    if (Number(guests) > room.capacity) return res.status(400).json({ message: "Guest count exceeds room capacity." });
    const conflict = await Booking.exists({
      room: roomId, status: "confirmed", checkIn: { $lt: end }, checkOut: { $gt: start }
    });
    if (conflict) return res.status(409).json({ message: "This room is not available for those dates." });
    const nights = Math.ceil((end - start) / 86400000);
    const booking = await Booking.create({
      user: req.user.id, room: roomId, checkIn: start, checkOut: end,
      guests: Number(guests), totalAmount: nights * room.pricePerNight
    });
    res.status(201).json(await booking.populate("room"));
  } catch (e) { next(e); }
});
router.get("/mine", protect, async (req, res, next) => {
  try { res.json(await Booking.find({ user: req.user.id }).populate("room").sort({ createdAt: -1 })); } catch (e) { next(e); }
});
router.patch("/:id/cancel", protect, async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user.id });
    if (!booking) return res.status(404).json({ message: "Booking not found." });
    if (booking.status !== "confirmed") return res.status(400).json({ message: "Only confirmed bookings can be cancelled." });
    booking.status = "cancelled";
    await booking.save();
    res.json(booking);
  } catch (e) { next(e); }
});
router.get("/admin/all", protect, adminOnly, async (_req, res, next) => {
  try { res.json(await Booking.find().populate("user", "name email").populate("room").sort({ createdAt: -1 })); } catch (e) { next(e); }
});
router.get("/admin/summary", protect, adminOnly, async (_req, res, next) => {
  try {
    const [rooms, bookings, guests, revenue] = await Promise.all([
      Room.countDocuments({ isActive: true }),
      Booking.countDocuments({ status: "confirmed" }),
      Booking.distinct("user", { status: "confirmed" }),
      Booking.aggregate([{ $match: { status: { $in: ["confirmed", "completed"] } } }, { $group: { _id: null, total: { $sum: "$totalAmount" } } }])
    ]);
    res.json({ rooms, bookings, guests: guests.length, revenue: revenue[0]?.total || 0 });
  } catch (e) { next(e); }
});
export default router;
