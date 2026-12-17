import { useState } from "react";
import { Link } from "react-router-dom";
import { updateTask, deleteTask } from "../api/tasks";

function TaskList({ tasks, onChange }) {
  const [error, setError] = useState("");

  const handleStatus = async (id, status) => {
    try {
      setError("");
      await updateTask(id, { status });
      onChange();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      setError("");
      await deleteTask(id);
      onChange();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="task-list">
      {error && <p className="error">{error}</p>}

      {tasks.length === 0 && <p>No tasks found.</p>}

      {tasks.map((task) => (
        <article className="task-card" key={task.id}>
          <div>
            <h3>{task.title}</h3>

            <Link to={`/courses/${task.course.id}`}>
              {task.course.name}
            </Link>

            <p>
              {task.dueDate
                ? `Due: ${task.dueDate.slice(0, 10)}`
                : "No due date"}
            </p>
          </div>

          <div className="task-actions">
            <select
              aria-label={`Status of ${task.title}`}
              className={`status ${task.status}`}
              value={task.status}
              onChange={(event) =>
                handleStatus(task.id, event.target.value)
              }
            >
              <option value="todo">To Do</option>
              <option value="doing">Doing</option>
              <option value="done">Done</option>
            </select>

            <button
              className="delete-btn"
              onClick={() => handleDelete(task.id)}
            >
              Delete
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}

export default TaskList;