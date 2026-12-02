// Startup file for cPanel "Setup Node.js App" (Phusion Passenger) and other hosts.
// Passenger loads this CommonJS file; it starts the ES-module server in production mode.
process.env.NODE_ENV = process.env.NODE_ENV || "production";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(
    `AMATYA Portal needs Node.js 22.13 or newer (this server has ${process.version}). ` +
      "In cPanel → Setup Node.js App, edit the application and choose Node.js 22 or later."
  );
  process.exit(1);
}

import("./server/index.js").catch((err) => {
  console.error("AMATYA Portal failed to start:", err);
  process.exit(1);
});
