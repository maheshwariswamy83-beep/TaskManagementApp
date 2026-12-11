const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;

mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log("MongoDB Connected Successfully!"))
    .catch(error => console.log("MongoDB Error:", error.message));

const User = mongoose.model("User", new mongoose.Schema({
    username: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }
}));

const Task = mongoose.model("Task", new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    description: String,
    status: {
        type: String,
        enum: ["Pending", "In Progress", "Completed"],
        default: "Pending"
    }
}, { timestamps: true }));

function authenticate(req, res, next) {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) return res.status(401).json({ message: "Please login first." });

    try {
        req.userId = jwt.verify(token, JWT_SECRET).userId;
        next();
    } catch {
        res.status(401).json({ message: "Invalid or expired login." });
    }
}

// Register
app.post("/api/auth/register", async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password || password.length < 8) {
            return res.status(400).json({
                message: "Enter all details. Password must be at least 8 characters."
            });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ message: "Email already registered." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await User.create({ username, email, password: hashedPassword });

        res.status(201).json({ message: "Registration successful! Please login." });
    } catch {
        res.status(500).json({ message: "Registration failed." });
    }
});

// Login
app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "Incorrect email or password." });
        }

        const token = jwt.sign(
            { userId: user._id.toString() },
            JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({ token });
    } catch {
        res.status(500).json({ message: "Login failed." });
    }
});

// Get tasks
app.get("/api/tasks", authenticate, async (req, res) => {
    const tasks = await Task.find({ userId: req.userId });
    res.json(tasks);
});

// Create task
app.post("/api/tasks", authenticate, async (req, res) => {
    const { title, description, status } = req.body;

    if (!title?.trim()) {
        return res.status(400).json({ message: "Task title is required." });
    }

    if (status && !["Pending", "In Progress", "Completed"].includes(status)) {
        return res.status(400).json({ message: "Invalid task status." });
    }

    const task = await Task.create({
        userId: req.userId,
        title: title.trim(),
        description,
        status
    });

    res.status(201).json(task);
});

// Update task
app.put("/api/tasks/:id", authenticate, async (req, res) => {
    const { title, status } = req.body;

    if (status && !["Pending", "In Progress", "Completed"].includes(status)) {
        return res.status(400).json({ message: "Invalid task status." });
    }

    const task = await Task.findOneAndUpdate(
        { _id: req.params.id, userId: req.userId },
        { title, status },
        { new: true, runValidators: true }
    );

    if (!task) return res.status(404).json({ message: "Task not found." });

    res.json(task);
});

// Delete task
app.delete("/api/tasks/:id", authenticate, async (req, res) => {
    const task = await Task.findOneAndDelete({
        _id: req.params.id,
        userId: req.userId
    });

    if (!task) return res.status(404).json({ message: "Task not found." });

    res.json({ message: "Task deleted successfully." });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});