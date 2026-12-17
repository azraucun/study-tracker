import { useState } from "react";
import { createCourse } from "../api/courses";

function CourseForm({ onCreated }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      const course = await createCourse({ name, code });

      onCreated(course);
      setName("");
      setCode("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card">
      <h2>Add Course</h2>

      <form onSubmit={handleSubmit}>
        <input
          placeholder="Course name"
          aria-label="Course name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />

        <input
          placeholder="Course code"
          aria-label="Course code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          required
        />

        <button disabled={saving}>
          {saving ? "Adding..." : "Add Course"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}
    </section>
  );
}

export default CourseForm;