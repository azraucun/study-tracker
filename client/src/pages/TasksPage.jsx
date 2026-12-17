import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCourses, deleteCourse } from "../api/courses";
import { getTasks } from "../api/tasks";

import CourseForm from "../components/CourseForm";
import TaskForm from "../components/TaskForm";
import TaskList from "../components/TaskList";

function TasksPage() {
  const [courses, setCourses] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [status, setStatus] = useState("");
  const [course, setCourse] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [courseError, setCourseError] = useState("");
  const [refresh, setRefresh] = useState(0);

  const limit = 5;

  const reload = () => {
    setRefresh((previous) => previous + 1);
  };

  useEffect(() => {
    let active = true;

    const loadCourses = async () => {
      try {
        const data = await getCourses();

        if (active) {
          setCourses(data);
        }
      } catch (err) {
        if (active) {
          setCourseError(err.message);
        }
      }
    };

    loadCourses();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadTasks = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getTasks({
          status,
          course,
          page,
          limit
        });

        if (active) {
          setTasks(data.items);
          setTotal(data.total);

          if (data.items.length === 0 && page > 1) {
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

    loadTasks();

    return () => {
      active = false;
    };
  }, [status, course, page, refresh]);

  const handleDeleteCourse = async (id) => {
    try {
      setCourseError("");

      await deleteCourse(id);

      setCourses((previous) =>
        previous.filter((item) => item.id !== id)
      );

      if (course === id) {
        setCourse("");
        setPage(1);
      }
    } catch (err) {
      setCourseError(err.message);
    }
  };

  return (
    <main>
      <header>
        <h1>Study Tracker</h1>
        <p>Organize your courses and track your progress.</p>
      </header>

      <div className="forms-grid">
        <CourseForm
          onCreated={(newCourse) => {
            setCourses((previous) => [...previous, newCourse]);
            setCourseError("");
          }}
        />

        <TaskForm
          courses={courses}
          onCreated={() => {
            setPage(1);
            setStatus("");
            setCourse("");
            reload();
          }}
        />
      </div>

      <section className="card">
        <h2>My Courses</h2>

        {courseError && <p className="error">{courseError}</p>}

        <div className="course-list">
          {courses.map((item) => (
            <div className="course-item" key={item.id}>
              <Link to={`/courses/${item.id}`}>
                {item.code} - {item.name}
              </Link>

              <button
                className="delete-btn"
                onClick={() => handleDeleteCourse(item.id)}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>My Tasks ({total})</h2>

        <div className="filters">
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="todo">To Do</option>
            <option value="doing">Doing</option>
            <option value="done">Done</option>
          </select>

          <select
            aria-label="Filter by course"
            value={course}
            onChange={(event) => {
              setCourse(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All courses</option>

            {courses.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        {loading && <p>Loading tasks...</p>}

        {error && <p className="error">{error}</p>}

        {!loading && !error && (
          <TaskList tasks={tasks} onChange={reload} />
        )}

        <div className="pagination">
          <button
            disabled={page === 1 || loading}
            onClick={() => setPage((previous) => previous - 1)}
          >
            Previous
          </button>

          <span>
            Page {page} of {Math.max(1, Math.ceil(total / limit))}
          </span>

          <button
            disabled={page * limit >= total || loading}
            onClick={() => setPage((previous) => previous + 1)}
          >
            Next
          </button>
        </div>
      </section>
    </main>
  );
}

export default TasksPage;