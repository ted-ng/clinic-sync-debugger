import { resolve } from "node:path";
import { createStore } from "./database.js";

const store = createStore(process.env.DATABASE_PATH ?? resolve(process.cwd(), "data/debugger.sqlite"));
store.reset();
console.log(`Seeded ${store.listIncidents().length} correlated incidents.`);
store.db.close();
