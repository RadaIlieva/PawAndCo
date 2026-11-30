import Product from "../models/Product.js";
import {
  getProductById,
  updateProduct,
  deleteProduct,
} from "../controllers/ProductsController.js";
import { mockRequest, mockResponse } from "./helpers/httpMocks.js";

jest.mock("../models/Product.js", () => ({
  __esModule: true,
  default: {
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn(),
  },
}));

jest.mock("../config/cloudinary.js", () => ({
  __esModule: true,
  default: { uploader: { upload_stream: jest.fn() } },
}));

describe("getProductById", () => {
  test("връща 404 ако продуктът не съществува", async () => {
    Product.findById.mockResolvedValue(null);
    const req = mockRequest({ params: { id: "missing" } });
    const res = mockResponse();

    await getProductById(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  test("връща продукта при успех", async () => {
    const product = { _id: "1", name: "Нашийник" };
    Product.findById.mockResolvedValue(product);
    const req = mockRequest({ params: { id: "1" } });
    const res = mockResponse();

    await getProductById(req, res);

    expect(res.json).toHaveBeenCalledWith(product);
  });
});

describe("updateProduct", () => {
  test("връща 404 ако продуктът не съществува", async () => {
    Product.findById.mockResolvedValue(null);
    const req = mockRequest({ params: { id: "missing" } });
    const res = mockResponse();

    await updateProduct(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  test("отказва обновяване при повече от MAX_IMAGES (4) снимки общо", async () => {
    Product.findById.mockResolvedValue({
      images: ["http://a/1.png", "http://a/2.png", "http://a/3.png"],
      image: "http://a/1.png",
    });
    const req = mockRequest({
      params: { id: "1" },
      files: [{ buffer: Buffer.from("x") }, { buffer: Buffer.from("y") }],
    });
    const res = mockResponse();

    await updateProduct(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("максимум 4 снимки") })
    );
    expect(Product.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  test("запазва само избраните чрез existingImages снимки и обновява цената", async () => {
    Product.findById.mockResolvedValue({
      images: ["http://a/1.png", "http://a/2.png", "http://a/3.png"],
      image: "http://a/1.png",
    });
    const updated = { _id: "1", images: ["http://a/1.png"], priceBGN: 50 };
    Product.findByIdAndUpdate.mockResolvedValue(updated);

    const req = mockRequest({
      params: { id: "1" },
      body: {
        existingImages: JSON.stringify(["http://a/1.png"]),
        priceBGN: "50",
      },
      files: [],
    });
    const res = mockResponse();

    await updateProduct(req, res);

    expect(Product.findByIdAndUpdate).toHaveBeenCalledWith(
      "1",
      expect.objectContaining({
        images: ["http://a/1.png"],
        image: "http://a/1.png",
        priceBGN: 50,
      }),
      { new: true, runValidators: true }
    );
    expect(res.json).toHaveBeenCalledWith(updated);
  });

  test("игнорира невалиден JSON в existingImages и пази текущите снимки", async () => {
    Product.findById.mockResolvedValue({
      images: ["http://a/1.png", "http://a/2.png"],
      image: "http://a/1.png",
    });
    Product.findByIdAndUpdate.mockResolvedValue({ _id: "1" });

    const req = mockRequest({
      params: { id: "1" },
      body: { existingImages: "{not valid json" },
      files: [],
    });
    const res = mockResponse();

    await updateProduct(req, res);

    expect(Product.findByIdAndUpdate).toHaveBeenCalledWith(
      "1",
      expect.objectContaining({ images: ["http://a/1.png", "http://a/2.png"] }),
      { new: true, runValidators: true }
    );
  });
});

describe("deleteProduct", () => {
  test("връща 404 ако продуктът не съществува", async () => {
    Product.findByIdAndDelete.mockResolvedValue(null);
    const req = mockRequest({ params: { id: "missing" } });
    const res = mockResponse();

    await deleteProduct(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  test("изтрива продукт успешно", async () => {
    Product.findByIdAndDelete.mockResolvedValue({
      _id: "1",
      images: ["http://a/1.png"],
    });
    const req = mockRequest({ params: { id: "1" } });
    const res = mockResponse();

    await deleteProduct(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("изтрит") })
    );
  });
});
