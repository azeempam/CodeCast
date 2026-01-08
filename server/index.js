const express = require("express");
const app = express();
const http = require("http");
const { Server } = require("socket.io");
const ACTIONS = require("./Actions");
const cors = require("cors");
const axios = require("axios");
const mongoose = require("mongoose");
const authRoutes = require("./routes/auth");
const authMiddleware = require("./middleware/auth");
const server = http.createServer(app);
require("dotenv").config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/codecast")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log("MongoDB connection error:", err));

const languageConfig = {
  python3: { pistonLang: "python" },
  java: { pistonLang: "java" },
  cpp: { pistonLang: "cpp" },
  nodejs: { pistonLang: "javascript" },
  c: { pistonLang: "c" },
  ruby: { pistonLang: "ruby" },
  go: { pistonLang: "go" },
  scala: { pistonLang: "scala" },
  bash: { pistonLang: "bash" },
  sql: { pistonLang: "sql" },
  pascal: { pistonLang: "pascal" },
  csharp: { pistonLang: "csharp" },
  php: { pistonLang: "php" },
  swift: { pistonLang: "swift" },
  rust: { pistonLang: "rust" },
  r: { pistonLang: "r" },
};

// Enable CORS
app.use(cors());

// Parse JSON bodies
app.use(express.json());

// Auth routes
app.use("/api/auth", authRoutes);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

const userSocketMap = {};
const getAllConnectedClients = (roomId) => {
  return Array.from(io.sockets.adapter.rooms.get(roomId) || []).map(
    (socketId) => {
      return {
        socketId,
        username: userSocketMap[socketId],
      };
    }
  );
};

io.on("connection", (socket) => {
  // console.log('Socket connected', socket.id);
  socket.on(ACTIONS.JOIN, ({ roomId, username }) => {
    userSocketMap[socket.id] = username;
    socket.join(roomId);
    const clients = getAllConnectedClients(roomId);
    // notify that new user join
    clients.forEach(({ socketId }) => {
      io.to(socketId).emit(ACTIONS.JOINED, {
        clients,
        username,
        socketId: socket.id,
      });
    });
  });

  // sync the code
  socket.on(ACTIONS.CODE_CHANGE, ({ roomId, code }) => {
    socket.in(roomId).emit(ACTIONS.CODE_CHANGE, { code });
  });
  // when new user join the room all the code which are there are also shows on that persons editor
  socket.on(ACTIONS.SYNC_CODE, ({ socketId, code }) => {
    io.to(socketId).emit(ACTIONS.CODE_CHANGE, { code });
  });

  // leave room
  socket.on("disconnecting", () => {
    const rooms = [...socket.rooms];
    // leave all the room
    rooms.forEach((roomId) => {
      socket.in(roomId).emit(ACTIONS.DISCONNECTED, {
        socketId: socket.id,
        username: userSocketMap[socket.id],
      });
    });

    delete userSocketMap[socket.id];
    socket.leave();
  });
});

app.post("/compile", async (req, res) => {
  const { code, language } = req.body;

  try {
    const response = await axios.post("https://emkc.org/api/v2/piston/execute", {
      language: languageConfig[language].pistonLang,
      version: "*",
      files: [
        {
          name: "main",
          content: code,
        },
      ],
    });

    res.json({
      output: response.data.run.output || response.data.run.stderr || "No output",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message || "Failed to compile code" });
  }
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server is runnint on port ${PORT}`));
