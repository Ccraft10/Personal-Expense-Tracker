/* db.js — tiny wrapper around IndexedDB (the free, built-in, offline browser database) */
const DB = (() => {
  let db;
 
  function open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open("expense-tracker", 2);   // version 2 adds settings, households, badges
      req.onupgradeneeded = e => {
        const d = e.target.result;
        if (e.oldVersion < 1) {                     // original stores (kept exactly as before)
          d.createObjectStore("users", { keyPath: "username" });
          ["expenses", "goals", "recurring"].forEach(name => {
            const st = d.createObjectStore(name, { keyPath: "id", autoIncrement: true });
            st.createIndex("user", "user");
          });
          d.createObjectStore("budgets", { keyPath: "user" });
        }
        if (e.oldVersion < 2) {                     // NEW stores (old data is kept safely)
          d.createObjectStore("settings", { keyPath: "user" });      // currency, rates, flags, household code
          d.createObjectStore("households", { keyPath: "code" });    // household name, admin, members
          const b = d.createObjectStore("badges", { keyPath: "id", autoIncrement: true });
          b.createIndex("user", "user");                             // badges each user has earned
        }
      };
      req.onsuccess = () => { db = req.result; resolve(); };
      req.onerror = () => reject(req.error);
    });
  }
 
  const store = (name, mode) => db.transaction(name, mode).objectStore(name);
  const wrap = rq => new Promise((resolve, reject) => {
    rq.onsuccess = () => resolve(rq.result);
    rq.onerror = () => reject(rq.error);
  });
 
  return {
    open,
    get:    (s, key)  => wrap(store(s, "readonly").get(key)),
    all:    s         => wrap(store(s, "readonly").getAll()),
    put:    (s, val)  => wrap(store(s, "readwrite").put(val)),
    add:    (s, val)  => wrap(store(s, "readwrite").add(val)),
    del:    (s, key)  => wrap(store(s, "readwrite").delete(key)),
    byUser: (s, user) => wrap(store(s, "readonly").index("user").getAll(user))
  };
})();
