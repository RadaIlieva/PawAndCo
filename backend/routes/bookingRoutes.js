import express from "express";
import {
  createBooking,
  createBookingAdmin,
  getBookings,
  getBookedSlots,
  updateBooking,
  deleteBooking
} from "../controllers/BookingController.js";
import { verifyAdmin } from "../middleware/verifyAdmin.js";

const router = express.Router();

// Публично: само заети дата/час, без лични данни (виж SEC-03)
router.get("/", getBookedSlots);

router.post("/", createBooking);

router.post("/admin", verifyAdmin, createBookingAdmin);

router.get("/admin/all", verifyAdmin, getBookings);

router.patch("/:id", verifyAdmin, updateBooking);

router.delete("/:id", verifyAdmin, deleteBooking);


export default router;
