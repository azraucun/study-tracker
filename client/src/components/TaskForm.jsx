import { useState } from "react";
import { createTask } from "../api/tasks";

function TaskForm({ courses, onCreated }) {
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      await createTask({
        title,
        course,
        dueDate: dueDate || undefined
      });

      setTitle("");
      setCourse("");
      setDueDate("");

      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card">
      <h2>Add Task</h2>

      <form onSubmit={handleSubmit}>
        <input
          placeholder="Task title"
          aria-label="Task title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
        />

        <select
          aria-label="Select course"
          value={course}
          onChange={(event) => setCourse(event.target.value)}
          required
        >
          <option value="">Select course</option>

          {courses.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Due date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
        />

        <button disabled={saving}>
          {saving ? "Adding..." : "Add Task"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}
    </section>
  );
}

export default TaskForm;