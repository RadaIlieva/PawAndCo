import Order from "../models/Order.js";
import {
  getOrders,
  createOrder,
  deleteOrder,
  updateOrderStatus,
} from "../controllers/OrderController.js";
import { mockRequest, mockResponse } from "./helpers/httpMocks.js";

jest.mock("../models/Order.js", () => {
  function MockOrder(data) {
    Object.assign(this, data);
  }
  MockOrder.prototype.save = jest.fn().mockResolvedValue(undefined);
  MockOrder.find = jest.fn();
  MockOrder.findByIdAndDelete = jest.fn();
  MockOrder.findByIdAndUpdate = jest.fn();
  return { __esModule: true, default: MockOrder };
});

describe("getOrders", () => {
  test("връща поръчките сортирани по createdAt", async () => {
    const sort = jest.fn().mockResolvedValue([{ _id: "1" }]);
    Order.find.mockReturnValue({ sort });
    const req = mockRequest();
    const res = mockResponse();

    await getOrders(req, res);

    expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(res.json).toHaveBeenCalledWith([{ _id: "1" }]);
  });

  test("връща 500 при грешка", async () => {
    Order.find.mockReturnValue({
      sort: jest.fn().mockRejectedValue(new Error("db down")),
    });
    const req = mockRequest();
    const res = mockResponse();

    await getOrders(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });
});

describe("createOrder", () => {
  test("създава поръчка успешно", async () => {
    const req = mockRequest({
      body: { customerName: "Иван", totalPrice: 25.5 },
    });
    const res = mockResponse();

    await createOrder(req, res);

    expect(Order.prototype.save).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test("връща 400 при грешка при запис", async () => {
    Order.prototype.save.mockRejectedValueOnce(new Error("validation failed"));
    const req = mockRequest({ body: {} });
    const res = mockResponse();

    await createOrder(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
  });
});

describe("deleteOrder", () => {
  test("връща 404 ако поръчката не е намерена", async () => {
    Order.findByIdAndDelete.mockResolvedValue(null);
    const req = mockRequest({ params: { id: "missing" } });
    const res = mockResponse();

    await deleteOrder(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  test("изтрива поръчка успешно", async () => {
    Order.findByIdAndDelete.mockResolvedValue({ _id: "1" });
    const req = mockRequest({ params: { id: "1" } });
    const res = mockResponse();

    await deleteOrder(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("изтрита") })
    );
  });
});

describe("updateOrderStatus", () => {
  test("връща 404 ако поръчката не е намерена", async () => {
    Order.findByIdAndUpdate.mockResolvedValue(null);
    const req = mockRequest({ params: { id: "missing" }, body: { status: "изпратена" } });
    const res = mockResponse();

    await updateOrderStatus(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  test("обновява статуса успешно", async () => {
    const updated = { _id: "1", status: "изпратена" };
    Order.findByIdAndUpdate.mockResolvedValue(updated);
    const req = mockRequest({ params: { id: "1" }, body: { status: "изпратена" } });
    const res = mockResponse();

    await updateOrderStatus(req, res);

    expect(Order.findByIdAndUpdate).toHaveBeenCalledWith(
      "1",
      { status: "изпратена" },
      { new: true }
    );
    expect(res.json).toHaveBeenCalledWith(updated);
  });
});
