import Booking from "../models/Booking.js";
import {
  createBooking,
  updateBooking,
  deleteBooking,
  getBookedSlots,
} from "../controllers/BookingController.js";
import { mockRequest, mockResponse } from "./helpers/httpMocks.js";

jest.mock("../models/Booking.js", () => {
  function MockBooking(data) {
    Object.assign(this, data);
  }
  MockBooking.prototype.save = jest.fn().mockResolvedValue(undefined);
  MockBooking.findOne = jest.fn();
  MockBooking.findById = jest.fn();
  MockBooking.findByIdAndUpdate = jest.fn();
  MockBooking.findByIdAndDelete = jest.fn();
  MockBooking.find = jest.fn();
  return { __esModule: true, default: MockBooking };
});

const validBody = {
  ownerName: "Иван",
  dogName: "Рекс",
  breed: "Хъски",
  phone: "0888123456",
  date: "2026-12-01",
  hour: 10,
};

describe("createBooking", () => {
  test("връща 400 при липсващо задължително поле", async () => {
    const req = mockRequest({ body: { ...validBody, ownerName: "" } });
    const res = mockResponse();

    await createBooking(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "❌ Моля, попълнете всички полета." });
  });

  test("връща 400 при невалиден телефон", async () => {
    const req = mockRequest({ body: { ...validBody, phone: "abc123" } });
    const res = mockResponse();

    await createBooking(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("телефонен номер") })
    );
  });

  test("връща 400 ако часът вече е зает", async () => {
    Booking.findOne.mockResolvedValue({ _id: "existing" });
    const req = mockRequest({ body: validBody });
    const res = mockResponse();

    await createBooking(req, res);

    expect(Booking.findOne).toHaveBeenCalledWith({ date: validBody.date, hour: validBody.hour });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("вече е зает") })
    );
  });

  test("създава резервация успешно при валидни данни", async () => {
    Booking.findOne.mockResolvedValue(null);
    const req = mockRequest({ body: validBody });
    const res = mockResponse();

    await createBooking(req, res);

    expect(Booking.prototype.save).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("успешно") })
    );
  });
});

describe("updateBooking", () => {
  test("връща 400 ако няма подадено нито едно поле", async () => {
    const req = mockRequest({ params: { id: "1" }, body: {} });
    const res = mockResponse();

    await updateBooking(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("връща 400 при невалиден телефон", async () => {
    const req = mockRequest({ params: { id: "1" }, body: { phone: "not-a-phone" } });
    const res = mockResponse();

    await updateBooking(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("връща 404 ако резервацията не съществува (при смяна на дата/час)", async () => {
    Booking.findById.mockResolvedValue(null);
    const req = mockRequest({ params: { id: "missing" }, body: { hour: 11 } });
    const res = mockResponse();

    await updateBooking(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  test("връща 400 при конфликт с друга резервация на нов час/дата", async () => {
    Booking.findById.mockResolvedValue({ date: "2026-12-01", hour: 10 });
    Booking.findOne.mockResolvedValue({ _id: "other" });
    const req = mockRequest({ params: { id: "1" }, body: { hour: 11 } });
    const res = mockResponse();

    await updateBooking(req, res);

    expect(Booking.findOne).toHaveBeenCalledWith({
      date: "2026-12-01",
      hour: 11,
      _id: { $ne: "1" },
    });
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("обновява успешно резервацията", async () => {
    Booking.findByIdAndUpdate.mockResolvedValue({ _id: "1", ownerName: "Петър" });
    const req = mockRequest({ params: { id: "1" }, body: { ownerName: "Петър" } });
    const res = mockResponse();

    await updateBooking(req, res);

    expect(res.status).not.toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ booking: { _id: "1", ownerName: "Петър" } })
    );
  });

  test("връща 404 ако findByIdAndUpdate не намери резервацията", async () => {
    Booking.findByIdAndUpdate.mockResolvedValue(null);
    const req = mockRequest({ params: { id: "missing" }, body: { ownerName: "Петър" } });
    const res = mockResponse();

    await updateBooking(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe("deleteBooking", () => {
  test("връща 404 ако резервацията не е намерена", async () => {
    Booking.findByIdAndDelete.mockResolvedValue(null);
    const req = mockRequest({ params: { id: "missing" } });
    const res = mockResponse();

    await deleteBooking(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  test("изтрива резервация успешно", async () => {
    Booking.findByIdAndDelete.mockResolvedValue({ _id: "1" });
    const req = mockRequest({ params: { id: "1" } });
    const res = mockResponse();

    await deleteBooking(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("изтрита") })
    );
  });
});

describe("getBookedSlots (SEC-03 fix: публичен endpoint без лични данни)", () => {
  test("връща само date/hour, без лични данни на клиента", async () => {
    const select = jest.fn().mockResolvedValue([
      { date: "2026-12-10", hour: 10 },
      { date: "2026-12-10", hour: 14 },
    ]);
    Booking.find.mockReturnValue({ select });

    const req = mockRequest();
    const res = mockResponse();

    await getBookedSlots(req, res);

    expect(select).toHaveBeenCalledWith("date hour -_id");
    expect(res.json).toHaveBeenCalledWith([
      { date: "2026-12-10", hour: 10 },
      { date: "2026-12-10", hour: 14 },
    ]);
  });

  test("връща 500 при грешка в базата", async () => {
    Booking.find.mockReturnValue({ select: jest.fn().mockRejectedValue(new Error("db down")) });

    const req = mockRequest();
    const res = mockResponse();

    await getBookedSlots(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});
