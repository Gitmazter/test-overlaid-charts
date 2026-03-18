/* Express Api with 1 endpoint */

import express from "express";
import cors from "cors";

import { MongoClient } from "mongodb";  
const app = express();
app.use(cors());
const port = 3000;

app.get("/pools", async (req, res) => {
    const client = new MongoClient("mongodb://localhost:27018");
    try {
        await client.connect();
        const db = client.db("overlaid-charts-test");
        const collection = db.collection("ohlcv");
        const pools = await collection.find({}).toArray();
        res.json(pools);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Internal Server Error" });
    } finally {
        await client.close();
    }
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});
