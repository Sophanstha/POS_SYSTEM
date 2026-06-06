import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

import pool from "./config/connectdb.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const run = async () => {
  const client = await pool.connect();

  try {
    console.log("running migration ........");


    const migrationPath = path.join(
      __dirname,
      "config",
      "migrate.sql"
    );

    const migrationSQL = fs.readFileSync(
      migrationPath,
      "utf-8"
    );

    await client.query(migrationSQL);

    console.log("tables created....");

  
    console.log("running the seed ....");

    const seedPath = path.join(
      __dirname,
      "seed",
      "seed.sql"
    );

    const seedSQL = fs.readFileSync(
      seedPath,
      "utf-8"
    );

    await client.query(seedSQL);

    console.log("Seed data inserted...");
    console.log("Database is ready...");
  } catch (error) {
    if (error instanceof Error) {
      console.log("error while seeding : ", error.message);
    } else {
      console.log(error);
    }
  } finally {
    client.release();
    await pool.end();
  }
};

run();