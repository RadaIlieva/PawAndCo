module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/unit-tests"],
  transform: {
    "^.+\\.js$": "babel-jest",
  },
  clearMocks: true,
};
