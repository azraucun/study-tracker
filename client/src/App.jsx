import { Routes, Route } from "react-router-dom";
import TasksPage from "./pages/TasksPage";
import CoursePage from "./pages/CoursePage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<TasksPage />} />
      <Route path="/courses/:id" element={<CoursePage />} />
    </Routes>
  );
}

export default App;