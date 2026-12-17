import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getCourse, updateCourse } from "../api/courses";
import { getTasks } from "../api/tasks";
import TaskList from "../components/TaskList";

function CoursePage() {
  const { id } = useParams();

  const [course, setCourse] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editError, setEditError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const limit = 10;

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const courseData = await getCourse(id);
        const taskData = await getTasks({
          course: id,
          page,
          limit
        });

        if (active) {
          setCourse(courseData);
          setTasks(taskData.items);
          setTotal(taskData.total);

          if (taskData.items.length === 0 && page > 1) {
            setPage((previous) => previous - 1);
          }
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [id, refresh, page]);

  const handleUpdate = async (event) => {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    try {
      setEditError("");

      await updateCourse(id, {
        name: form.get("name"),
        code: form.get("code")
      });

      setRefresh((previous) => previous + 1);
    } catch (err) {
      setEditError(err.message);
    }
  };

  return (
    <main>
      <Link className="back-link" to="/">
        ← Back to Tasks
      </Link>

      {loading && <p>Loading course...</p>}

      {error && <p className="error">{error}</p>}

      {!loading && !error && course && (
        <>
          <header>
            <h1>{course.name}</h1>
            <p>{course.code}</p>
          </header>

          <section className="card">
            <h2>Edit Course</h2>

            <form onSubmit={handleUpdate}>
              <input
                name="name"
                aria-label="Course name"
                defaultValue={course.name}
                required
              />

              <input
                name="code"
                aria-label="Course code"
                defaultValue={course.code}
                required
              />

              <button>Save Changes</button>
            </form>

            {editError && <p className="error">{editError}</p>}
          </section>

          <section className="card">
            <h2>Course Tasks ({total})</h2>

            <TaskList
              tasks={tasks}
              onChange={() =>
                setRefresh((previous) => previous + 1)
              }
            />

            <div className="pagination">
              <button
                disabled={page === 1}
                onClick={() => setPage((previous) => previous - 1)}
              >
                Previous
              </button>

              <span>
                Page {page} of {Math.max(1, Math.ceil(total / limit))}
              </span>

              <button
                disabled={page * limit >= total}
                onClick={() => setPage((previous) => previous + 1)}
              >
                Next
              </button>
            </div>
          </section>
        </>
      )}
    </main>
  );
}

export default CoursePage;