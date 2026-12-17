import express from "express";
import Task from "../models/Task.js";
import Course from "../models/Course.js";
import HttpError from "../middleware/HttpError.js";

const router = express.Router();

router.get("/", async (req, res) => {
  const tasks = await Task.find()
    .populate("course", "name code")
    .sort({ createdAt: -1 });

  res.status(200).json({
    items: tasks,
    page: 1,
    limit: 10,
    total: tasks.length
  });
});

router.get("/:id", async (req, res) => {
  const task = await Task.findById(req.params.id)
    .populate("course", "name code");

  if (!task) {
    throw new HttpError(404, "Task not found");
  }

  res.status(200).json(task);
});

router.post("/", async (req, res) => {
  const { title, course, status, dueDate } = req.body ?? {};

  if (!course) {
    throw new HttpError(400, "Course is required");
  }

  const existingCourse = await Course.findById(course);

  if (!existingCourse) {
    throw new HttpError(404, "Course does not exist");
  }

  const task = await Task.create({
    title,
    course,
    status,
    dueDate
  });

  await task.populate("course", "name code");

  res.status(201).json(task);
});

router.patch("/:id", async (req, res) => {
  const { title, status, dueDate } = req.body ?? {};
  const updates = {};

  if (title !== undefined) {
    updates.title = title;
  }

  if (status !== undefined) {
    updates.status = status;
  }

  if (dueDate !== undefined) {
    updates.dueDate = dueDate;
  }

  if (Object.keys(updates).length === 0) {
    throw new HttpError(400, "No valid fields to update");
  }

  const task = await Task.findByIdAndUpdate(
    req.params.id,
    updates,
    {
      returnDocument: "after",
      runValidators: true
    }
  ).populate("course", "name code");

  if (!task) {
    throw new HttpError(404, "Task not found");
  }

  res.status(200).json(task);
});

router.delete("/:id", async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);

  if (!task) {
    throw new HttpError(404, "Task not found");
  }

  res.status(204).end();
});

export default router;