// const mongoose = require("mongoose");
// const initData = require("./data.js");
// const Listing = require("../models/listing.js");

// const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

// main()
//   .then(() => {
//     console.log("connected to DB");
//   })
//   .catch((err) => {
//     console.log(err);
//   });

// async function main() {
//   await mongoose.connect(MONGO_URL);
// }

// const initDB = async () => {
//   await Listing.deleteMany({});
//   initData.data = initData.data.map((obj) => ({ ...obj, owner: "6b1e2fd81cc14ce8f3579dea" }));
//   await Listing.insertMany(initData.data);
//   console.log("data was initialized");
// };

// initDB();

require("dotenv").config();

const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");

const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");

const geocodingClient = mbxGeocoding({
  accessToken: process.env.MAP_TOKEN,
});

const MONGO_URL = process.env.ATLASDB_URL;

async function main() {
  await mongoose.connect(MONGO_URL);
  console.log("Connected to MongoDB Atlas");

  for (let obj of initData.data) {
    const response = await geocodingClient
      .forwardGeocode({
        query: `${obj.location}, ${obj.country}`,
        limit: 1,
      })
      .send();

    if (!response.body.features.length) {
      throw new Error(`Location not found: ${obj.location}`);
    }

    obj.geometry = response.body.features[0].geometry;
    obj.owner = "6b1e2fd81cc14ce8f3579dea";
  }

  await Listing.deleteMany({});
  await Listing.insertMany(initData.data);

  console.log("All listings uploaded successfully!");

  await mongoose.connection.close();
}

main().catch(async (err) => {
  console.log(err);
  await mongoose.connection.close();
});