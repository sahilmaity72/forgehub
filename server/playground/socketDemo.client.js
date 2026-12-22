// Standalone demo client ONLY — NOT imported by ForgeHub.
// Run in two terminals: `node playground/socketDemo.client.js Alice` and `... Bob`.
import readline from "node:readline";
import { io } from "socket.io-client";

const name = process.argv[2] || "Guest";
const socket = io("http://localhost:5055");

socket.on("connect", () => {
  console.log(`[${name}] connected as ${socket.id}. Type a message + Enter:`);
});

socket.on("demo:heard", ({ from, text }) => {
  console.log(`\n< ${text} (from ${from})`);
});

const rl = readline.createInterface({ input: process.stdin });
rl.on("line", (line) => {
  const text = line.trim();
  if (!text) return;
  socket.emit("demo:say", `${name}: ${text}`, (reply) => {
    if (reply?.ok) console.log("  [ack: delivered]");
  });
});
