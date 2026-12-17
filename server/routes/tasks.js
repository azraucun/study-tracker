import mongoose from "mongoose";
import express from "express";
import Task from "../models/Task.js";
import Course from "../models/Course.js";
import HttpError from "../middleware/HttpError.js";

const router = express.Router();

router.get("/", async (req, res) => {
  const {
    status,
    course,
    page = "1",
    limit = "10"
  } = req.query;

  const filter = {};

  if (status !== undefined) {
    if (!["todo", "doing", "done"].includes(status)) {
      throw new HttpError(400, "Invalid status");
    }

    filter.status = status;
  }

  if (course !== undefined) {
    if (!mongoose.isObjectIdOrHexString(course)) {
      throw new HttpError(400, "Invalid course id");
    }

    filter.course = course;
  }

  const pageNumber = Number(page);
  const limitNumber = Number(limit);

  if (
    typeof page !== "string" ||
    !/^[1-9]\d*$/.test(page) ||
    !Number.isSafeInteger(pageNumber)
  ) {
    throw new HttpError(400, "Invalid page");
  }

  if (
    typeof limit !== "string" ||
    !/^[1-9]\d*$/.test(limit) ||
    !Number.isSafeInteger(limitNumber) ||
    limitNumber > 50
  ) {
    throw new HttpError(400, "Invalid limit");
  }

  const skip = (pageNumber - 1) * limitNumber;

  if (!Number.isSafeInteger(skip)) {
    throw new HttpError(400, "Invalid page");
  }

  const total = await Task.countDocuments(filter);

  const tasks = await Task.find(filter)
    .populate("course", "name code")
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limitNumber);

  res.status(200).json({
    items: tasks,
    page: pageNumber,
    limit: limitNumber,
    total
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