// Standalone demo ONLY — NOT imported by ForgeHub. Run on its own port (5055).
import http from "node:http";
import { Server } from "socket.io";

const httpServer = http.createServer();
const io = new Server(httpServer, { cors: { origin: "*" } });

io.on("connection", (socket) => {
  console.log(`Connected: ${socket.id}`);

  socket.on("demo:say", (text, ack) => {
    console.log(`Received from ${socket.id}: ${text}`);
    // Broadcast to every OTHER connected socket (sender gets the ack instead).
    socket.broadcast.emit("demo:heard", { from: socket.id, text });
    if (typeof ack === "function") ack({ ok: true });
  });

  socket.on("disconnect", (reason) => {
    console.log(`Disconnected: ${socket.id} (${reason})`);
  });
});

httpServer.listen(5055, () => {
  console.log("Socket.IO playground running on http://localhost:5055");
});
