const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");
const ACTIONS = require("./src/Actions");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

app.use(express.static(path.join(__dirname, "build")));
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "build", "index.html"));
});

// socketId -> { username, roomId }
const userSocketMap = {};

function getAllConnectedClients(roomId) {
  const room = io.sockets.adapter.rooms.get(roomId) || new Set();
  return Array.from(room).map((socketId) => ({
    socketId,
    username: userSocketMap[socketId]?.username,
  }));
}

io.on("connection", (socket) => {
  console.log("[connect]", socket.id);

  socket.on(ACTIONS.JOIN, ({ roomId, username }) => {
    userSocketMap[socket.id] = { username, roomId };
    socket.join(roomId);

    const clients = getAllConnectedClients(roomId);
    clients.forEach(({ socketId }) => {
      io.to(socketId).emit(ACTIONS.JOINED, {
        clients,
        username,
        socketId: socket.id,
      });
    });
  });

  socket.on(ACTIONS.CODE_CHANGE, ({ roomId, code }) => {
    socket.in(roomId).emit(ACTIONS.CODE_CHANGE, { code });
  });

  socket.on(ACTIONS.SYNC_CODE, ({ socketId, code }) => {
    io.to(socketId).emit(ACTIONS.CODE_CHANGE, { code });
  });

  socket.on(ACTIONS.LANGUAGE_CHANGE, ({ roomId, language }) => {
    socket.in(roomId).emit(ACTIONS.LANGUAGE_CHANGE, { language });
  });

  socket.on(ACTIONS.SYNC_LANGUAGE, ({ socketId, language }) => {
    io.to(socketId).emit(ACTIONS.LANGUAGE_CHANGE, { language });
  });

  socket.on(ACTIONS.LEAVE, ({ roomId }) => {
    socket.leave(roomId);
    delete userSocketMap[socket.id];
  });

  socket.on("disconnecting", () => {
    const info = userSocketMap[socket.id];
    const rooms = [...socket.rooms].filter((room) => room !== socket.id);

    rooms.forEach((roomId) => {
      delete userSocketMap[socket.id];
      const clients = getAllConnectedClients(roomId);
      socket.to(roomId).emit(ACTIONS.DISCONNECTED, {
        socketId: socket.id,
        username: info?.username,
        clients,
      });
    });
  });

  socket.on("disconnect", () => {
    console.log("[disconnect]", socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 CodeSync Pro server listening on port ${PORT}`));
