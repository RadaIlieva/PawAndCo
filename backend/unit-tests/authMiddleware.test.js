import jwt from "jsonwebtoken";
import { verifyAdmin } from "../middleware/authMiddleware.js";
import { mockRequest, mockResponse } from "./helpers/httpMocks.js";

jest.mock("jsonwebtoken");

// middleware/authMiddleware.js дублира логиката на middleware/verifyAdmin.js,
// затова покриваме същите случаи и тук, за да не се разминат при бъдещи промени.
describe("authMiddleware verifyAdmin", () => {
  test("връща 401 при липсващ authorization header", () => {
    const req = mockRequest({ headers: {} });
    const res = mockResponse();
    const next = jest.fn();

    verifyAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("връща 403 ако ролята не е admin", () => {
    jwt.verify.mockReturnValue({ role: "user" });
    const req = mockRequest({ headers: { authorization: "Bearer sometoken" } });
    const res = mockResponse();
    const next = jest.fn();

    verifyAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test("извиква next() при валиден admin токен", () => {
    jwt.verify.mockReturnValue({ id: "1", role: "admin" });
    const req = mockRequest({ headers: { authorization: "Bearer validtoken" } });
    const res = mockResponse();
    const next = jest.fn();

    verifyAdmin(req, res, next);

    expect(req.admin).toEqual({ id: "1", role: "admin" });
    expect(next).toHaveBeenCalledTimes(1);
  });

  test("връща 401 при невалиден/изтекъл токен", () => {
    jwt.verify.mockImplementation(() => {
      throw new Error("jwt expired");
    });
    const req = mockRequest({ headers: { authorization: "Bearer badtoken" } });
    const res = mockResponse();
    const next = jest.fn();

    verifyAdmin(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
