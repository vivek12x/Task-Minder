// TodoStorage class to handle localStorage operations
class TodoStorage {
    static save(todos) {
        try {
            localStorage.setItem('taskMinderTodos', JSON.stringify(todos));
        } catch (e) {
            console.warn('Could not save to localStorage:', e);
        }
    }

    static load() {
        try {
            const saved = localStorage.getItem('taskMinderTodos');
            return saved ? JSON.parse(saved) : [];
        } catch (e) {
            console.warn('Could not load from localStorage:', e);
            return [];
        }
    }
}

// Main Todo App functionality
let todos = [];

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    loadTodos();
    updateProgress();
});

// Load todos from storage
function loadTodos() {
    todos = TodoStorage.load();
    renderTodos();
}

// Save current todos to storage
function saveTodos() {
    TodoStorage.save(todos);
}

// Render all todos to the DOM
function renderTodos() {
    const todoList = document.getElementById('todo-list');
    todoList.innerHTML = '';

    todos.forEach((todo, index) => {
        const todoItem = createTodoElement(todo, index);
        todoList.appendChild(todoItem);
    });

    updateProgress();
}

function enableSwipeToDelete(element, index) {
    let startX = 0;
    let currentX = 0;
    let isDragging = false;
    let animationFrame;

    const threshold = 80; // Pixels needed to delete
    const redBackground = document.createElement('div');
    redBackground.style.position = 'absolute';
    redBackground.style.left = '0';
    redBackground.style.top = '0';
    redBackground.style.right = '0';
    redBackground.style.bottom = '0';
    redBackground.style.backgroundColor = 'transparent'; // iOS-style red tint
    redBackground.style.zIndex = '-1';

    element.style.position = 'relative';
    element.insertBefore(redBackground, element.firstChild);

    element.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
        currentX = startX;
        isDragging = true;
        cancelAnimationFrame(animationFrame);
    });

    element.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    currentX = e.touches[0].clientX;
    const deltaX = currentX - startX;

    if (deltaX > 0) {
        element.style.transform = `translateX(${deltaX}px)`;
        element.style.transition = 'none';

        // ✅ Smooth red background with tint based on swipe distance
        const redOpacity = Math.min(deltaX / 100, 0.2);
        redBackground.style.backgroundColor = `rgba(255, 69, 58, ${redOpacity})`;
        redBackground.style.opacity = redOpacity;
    }
});


    element.addEventListener('touchend', () => {
        if (!isDragging) return;
        isDragging = false;

        const deltaX = currentX - startX;

        if (deltaX > threshold) {
            element.style.transition = 'transform 0.3s ease, opacity 0.3s ease';
            element.style.transform = 'translateX(100%)';
            element.style.opacity = '0';

            setTimeout(() => {
                todos.splice(index, 1);
                saveTodos();
                renderTodos();
            }, 300);
        } else {
            element.style.transition = 'transform 0.3s ease';
            element.style.transform = 'translateX(0)';
            redBackground.style.opacity = '0';
        }
    });
}


// Create a single todo element
function createTodoElement(todo, index) {
    const li = document.createElement('li');
    li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    li.setAttribute('data-index', index);

    li.innerHTML = `
        <div class="todo-checkbox ${todo.completed ? 'completed' : ''}" onclick="toggleTodo(${index})"></div>
        <div class="todo-content" onclick="toggleTodo(${index})">
            <div class="todo-title">${escapeHtml(todo.title)}</div>
            ${todo.time ? `<div class="todo-time">${escapeHtml(todo.time)}</div>` : ''}
        </div>
        <button class="delete-btn" onclick="deleteTodo(${index})">×</button>
    `;

    // ✅ Enable both manual delete and swipe-to-delete
    enableSwipeToDelete(li, index); // ← Adds swipe behavior

    return li;
}


// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Update progress display
function updateProgress() {
    const total = todos.length;
    const completed = todos.filter(todo => todo.completed).length;
    const percentage = total > 0 ? (completed / total) * 100 : 0;

    // Update circle fill
    const circleFill = document.getElementById('circle-fill');
    if (circleFill) {
        circleFill.style.height = percentage + '%';
    }

    // Update progress text
    const progressText = document.getElementById('progress-text');
    if (progressText) {
        progressText.textContent = `${completed}/${total} completed`;
    }
}

// Toggle todo completion status
function toggleTodo(index) {
    if (index >= 0 && index < todos.length) {
        todos[index].completed = !todos[index].completed;
        saveTodos();
        
        // Update the specific item's appearance
        const todoItem = document.querySelector(`[data-index="${index}"]`);
        const checkbox = todoItem.querySelector('.todo-checkbox');
        
        if (todos[index].completed) {
            todoItem.classList.add('completed');
            checkbox.classList.add('completed');
        } else {
            todoItem.classList.remove('completed');
            checkbox.classList.remove('completed');
        }
        
        updateProgress();
    }
}

// Show/hide add todo form
function toggleAddForm() {
    const form = document.getElementById('add-todo-form');
    form.classList.toggle('active');

    if (form.classList.contains('active')) {
        const taskTitle = document.getElementById('task-title');
        if (taskTitle) {
            taskTitle.focus();
        }
    } else {
        // Clear form
        const taskTitle = document.getElementById('task-title');
        const taskTime = document.getElementById('task-time');
        if (taskTitle) taskTitle.value = '';
        if (taskTime) taskTime.value = '';
    }
}

// Add new todo
function addTodo() {
    const titleInput = document.getElementById('task-title');
    const timeInput = document.getElementById('task-time');
    
    if (!titleInput || !timeInput) return;
    
    const title = titleInput.value.trim();
    const time = timeInput.value.trim();

    if (!title) {
        titleInput.focus();
        return;
    }

    // Add new todo
    const newTodo = {
        id: Date.now(), // Simple ID generation
        title: title,
        time: time,
        completed: false,
        createdAt: new Date().toISOString()
    };

    todos.push(newTodo);
    saveTodos();
    
    // Add the new item to the DOM
    const todoList = document.getElementById('todo-list');
    const newItem = createTodoElement(newTodo, todos.length - 1);
    todoList.appendChild(newItem);
    
    updateProgress();
    toggleAddForm();
}

// Delete todo with animation
function deleteTodo(index) {
    if (index >= 0 && index < todos.length) {
        const todoItem = document.querySelector(`[data-index="${index}"]`);
        
        if (todoItem) {
            // Add animation
            todoItem.style.opacity = '0';
            todoItem.style.transform = 'translateX(100px)';
            todoItem.style.transition = 'all 0.3s ease';

            // Remove after animation
            setTimeout(() => {
                todos.splice(index, 1);
                saveTodos();
                renderTodos(); // Re-render to fix indices
            }, 300);
        }
    }
}

// Tab functionality (if you have tabs)
document.addEventListener('DOMContentLoaded', function() {
    const navTabs = document.querySelectorAll('.nav-tab');
    navTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            navTabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
        });
    });
});

// Handle Enter key in form
document.addEventListener('keydown', function(e) {
    const addForm = document.getElementById('add-todo-form');
    if (e.key === 'Enter' && addForm && addForm.classList.contains('active')) {
        if (e.target.id === 'task-title' || e.target.id === 'task-time') {
            addTodo();
        }
    }
});

// Handle Escape key to close form
document.addEventListener('keydown', function(e) {
    const addForm = document.getElementById('add-todo-form');
    if (e.key === 'Escape' && addForm && addForm.classList.contains('active')) {
        toggleAddForm();
    }
});

// Optional: Clear all todos function
function clearAllTodos() {
    if (confirm('Are you sure you want to delete all todos?')) {
        todos = [];
        saveTodos();
        renderTodos();
    }
}


