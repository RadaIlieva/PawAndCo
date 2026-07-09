import dotenv from "dotenv";
import { v2 as cloudinary } from "cloudinary";

// dotenv.config() тук гарантира зареждане на .env независимо от реда на
// импортите - server.js го извиква твърде късно (ES import-ите се изпълняват
// преди тялото на server.js, а cloudinary.config() трябва да изпълни веднага)
dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;
