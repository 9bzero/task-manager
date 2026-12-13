import { TaskStore, defaultDbPath } from "./db";

// Idempotent: only inserts demo tasks when the table is empty.
const store = new TaskStore(defaultDbPath(), false);
const inserted = store.seedDemo();
console.log(
  inserted > 0
    ? `Seeded ${inserted} demo tasks into ${defaultDbPath()}`
    : `Database already has tasks; nothing seeded (${defaultDbPath()})`,
);
store.close();
