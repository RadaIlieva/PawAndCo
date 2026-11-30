import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import { createAdmin, loginAdmin } from "../controllers/AdminController.js";
import { mockRequest, mockResponse } from "./helpers/httpMocks.js";

jest.mock("bcryptjs");
jest.mock("jsonwebtoken");
jest.mock("../models/Admin.js", () => {
  function MockAdmin(data) {
    Object.assign(this, data);
  }
  MockAdmin.prototype.save = jest.fn().mockResolvedValue(undefined);
  MockAdmin.findOne = jest.fn();
  return { __esModule: true, default: MockAdmin };
});

describe("createAdmin", () => {
  test("връща 400 ако вече съществува администратор", async () => {
    Admin.findOne.mockResolvedValue({ email: "existing@admin.com" });
    const req = mockRequest({ body: { email: "a@a.com", password: "123456" } });
    const res = mockResponse();

    await createAdmin(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("вече съществува") })
    );
  });

  test("създава администратор успешно", async () => {
    Admin.findOne.mockResolvedValue(null);
    const req = mockRequest({ body: { email: "a@a.com", password: "123456" } });
    const res = mockResponse();

    await createAdmin(req, res);

    expect(Admin.prototype.save).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(201);
  });
});

describe("loginAdmin", () => {
  test("връща 400 ако администраторът не съществува", async () => {
    Admin.findOne.mockResolvedValue(null);
    const req = mockRequest({ body: { email: "nope@a.com", password: "123456" } });
    const res = mockResponse();

    await loginAdmin(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("имейл или парола") })
    );
  });

  test("връща 400 при невалидна парола", async () => {
    Admin.findOne.mockResolvedValue({ _id: "1", password: "hashed" });
    bcrypt.compare.mockResolvedValue(false);
    const req = mockRequest({ body: { email: "a@a.com", password: "wrong" } });
    const res = mockResponse();

    await loginAdmin(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("Невалидна парола") })
    );
  });

  test("връща токен при успешен вход", async () => {
    Admin.findOne.mockResolvedValue({ _id: "1", password: "hashed" });
    bcrypt.compare.mockResolvedValue(true);
    jwt.sign.mockReturnValue("signed.jwt.token");
    const req = mockRequest({ body: { email: "a@a.com", password: "correct" } });
    const res = mockResponse();

    await loginAdmin(req, res);

    expect(jwt.sign).toHaveBeenCalledWith({ id: "1", role: "admin" }, expect.any(String));
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ token: "signed.jwt.token" })
    );
  });
});
