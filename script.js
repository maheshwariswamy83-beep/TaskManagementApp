const API_URL = "https://taskmanagementapp-7kgk.onrender.com";


let token = localStorage.getItem("token");

const authSection = document.getElementById("authSection");
const taskSection = document.getElementById("taskSection");
const authMessage = document.getElementById("authMessage");

// Signup
async function register() {
    const username = document.getElementById("username").value;
    const email = document.getElementById("authEmail").value;
    const password = document.getElementById("authPassword").value;

    try {
        const response = await fetch(`${API_URL}/api/auth/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();
        authMessage.textContent = data.message;
    } catch (error) {
        authMessage.textContent = "Unable to connect to server.";
    }
}

// Login
async function login() {
    const email = document.getElementById("authEmail").value;
    const password = document.getElementById("authPassword").value;

    try {
        const response = await fetch(`${API_URL}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            authMessage.textContent = data.message;
            return;
        }

        token = data.token;
        localStorage.setItem("token", token);
        showTasks();
        loadTasks();

    } catch (error) {
        authMessage.textContent = "Unable to connect to server.";
    }
}

// Show task section
function showTasks() {
    authSection.hidden = true;
    taskSection.hidden = false;
}

// Logout
function logout() {
    localStorage.removeItem("token");
    token = null;
    taskSection.hidden = true;
    authSection.hidden = false;
}

// Add task
document.getElementById("taskForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = document.getElementById("taskTitle").value;
    const description = document.getElementById("taskDescription").value;
    const status = document.getElementById("taskStatus").value;

    const response = await fetch(`${API_URL}/api/tasks`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ title, description, status })
    });

    if (response.ok) {
        this.reset();
        loadTasks();
    } else {
        alert("Could not add task.");
    }
});

// Load tasks
async function loadTasks() {
    const response = await fetch(`${API_URL}/api/tasks`, {
        headers: {
            "Authorization": `Bearer ${token}`
        }
    });

    const tasks = await response.json();
    const taskList = document.getElementById("taskList");

    taskList.innerHTML = "";

    tasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "task-card";

        const title = document.createElement("h3");
        title.textContent = task.title;

        const description = document.createElement("p");
        description.textContent = task.description || "";

        const status = document.createElement("p");
        status.textContent = "Status: " + task.status;

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.onclick = () => editTask(task._id, task);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.onclick = () => deleteTask(task._id);

        card.append(title, description, status, editButton, deleteButton);
        taskList.appendChild(card);
    });
}

// Edit task
async function editTask(id, task) {
    const title = prompt("Enter new task title:", task.title);
    if (title === null || !title.trim()) return;

    const status = prompt("Enter status: Pending, In Progress, Completed", task.status);
    if (status === null) return;

    const response = await fetch(`${API_URL}/api/tasks/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ title: title.trim(), status })
    });

    if (response.ok) loadTasks();
    else alert("Could not update task.");
}

// Delete task
async function deleteTask(id) {
    if (!confirm("Delete this task?")) return;

    const response = await fetch(`${API_URL}/api/tasks/${id}`, {
        method: "DELETE",
        headers: {
            "Authorization": `Bearer ${token}`
        }
    });

    if (response.ok) loadTasks();
    else alert("Could not delete task.");
}

// Restore login session
if (token) {
    showTasks();
    loadTasks();
}