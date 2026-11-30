import jwt from "jsonwebtoken";
import { verifyAdmin } from "../middleware/verifyAdmin.js";
import { mockRequest, mockResponse } from "./helpers/httpMocks.js";

jest.mock("jsonwebtoken");

describe("verifyAdmin middleware", () => {
  test("връща 401 при липсващ authorization header", () => {
    const req = mockRequest({ headers: {} });
    const res = mockResponse();
    const next = jest.fn();

    verifyAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "❌ Няма токен. Достъпът е отказан." });
    expect(next).not.toHaveBeenCalled();
  });

  test("връща 401 при header без токен след 'Bearer'", () => {
    const req = mockRequest({ headers: { authorization: "Bearer" } });
    const res = mockResponse();
    const next = jest.fn();

    verifyAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "❌ Невалиден формат на токена." });
    expect(next).not.toHaveBeenCalled();
  });

  test("връща 403 ако декодираната роля не е admin", () => {
    jwt.verify.mockReturnValue({ role: "user" });
    const req = mockRequest({ headers: { authorization: "Bearer sometoken" } });
    const res = mockResponse();
    const next = jest.fn();

    verifyAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ message: "❌ Нямате администраторски права." });
    expect(next).not.toHaveBeenCalled();
  });

  test("извиква next() и записва req.admin при валиден admin токен (case-insensitive)", () => {
    jwt.verify.mockReturnValue({ id: "1", role: "Admin" });
    const req = mockRequest({ headers: { authorization: "Bearer validtoken" } });
    const res = mockResponse();
    const next = jest.fn();

    verifyAdmin(req, res, next);

    expect(req.admin).toEqual({ id: "1", role: "Admin" });
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test("връща 401 ако jwt.verify хвърли грешка (невалиден токен)", () => {
    jwt.verify.mockImplementation(() => {
      throw new Error("invalid signature");
    });
    const req = mockRequest({ headers: { authorization: "Bearer badtoken" } });
    const res = mockResponse();
    const next = jest.fn();

    verifyAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "❌ Невалиден токен." });
    expect(next).not.toHaveBeenCalled();
  });
});
