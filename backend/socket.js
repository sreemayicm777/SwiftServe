const { Server } = require("socket.io");

let io;

const initSocket = (server) => {
    io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"]
        }
    });

    io.on("connection", (socket) => {
        console.log("A user connected:", socket.id);

        socket.on("join", (userId) => {
            socket.join(userId);
            console.log(`User ${userId} joined their private room`);
        });

        socket.on("joinRole", (role) => {
            socket.join(role);
            console.log(`User joined role room: ${role}`);
        });

        // Chat-specific events
        socket.on("join_chat", (chatId) => {
            socket.join(`chat_${chatId}`);
            console.log(`User joined chat room: ${chatId}`);
        });

        socket.on("leave_chat", (chatId) => {
            socket.leave(`chat_${chatId}`);
            console.log(`User left chat room: ${chatId}`);
        });

        socket.on("typing", ({ chatId, userName }) => {
            socket.to(`chat_${chatId}`).emit("user_typing", { userName });
        });

        socket.on("stop_typing", ({ chatId }) => {
            socket.to(`chat_${chatId}`).emit("user_stop_typing");
        });

        socket.on("disconnect", () => {
            console.log("User disconnected");
        });
    });

    return io;
};

const getIO = () => {
    if (!io) {
        throw new Error("Socket.io not initialized!");
    }
    return io;
};

module.exports = { initSocket, getIO };
