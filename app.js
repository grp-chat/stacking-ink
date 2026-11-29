require("dotenv").config();
const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");
const WordDeck = require("./worddeck");
const { createDrawSession } = require("./drawsession");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const wordDeck = new WordDeck();
const drawSession = createDrawSession(io, wordDeck);

app.use(express.static(path.join(__dirname, "client")));

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);
  drawSession.registerSocket(socket);

  socket.emit("word-history", wordDeck.getHistory());

  socket.on("get-word-history", () => {
    socket.emit("word-history", wordDeck.getHistory());
  });

  socket.on("restart-game", () => {
    wordDeck.startNewGame();
    io.emit("word-history", wordDeck.getHistory());
  });

  socket.on("next-word", () => {
    setImmediate(() => {
      io.emit("word-history", wordDeck.getHistory());
    });
  });

  socket.on("mark-scored", () => {
    setImmediate(() => {
      io.emit("word-history", wordDeck.getHistory());
    });
  });

  socket.emit("provisions-updated", drawSession.getProvisions());

  socket.on("get-provisions", () => {
    socket.emit("provisions-updated", drawSession.getProvisions());
  });

  socket.on("set-provisions", (nextProvisions) => {
    const updated = drawSession.setProvisions(nextProvisions);
    io.emit("provisions-updated", updated);
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`stacking-ink listening on http://localhost:${PORT}`);
});