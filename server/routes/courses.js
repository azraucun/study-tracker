import express from "express";
import Course from "../models/Course.js";
import Task from "../models/Task.js";
import HttpError from "../middleware/HttpError.js";

const router = express.Router();

router.get("/", async (req, res) => {
  const courses = await Course.find();

  res.status(200).json(courses);
});

router.get("/:id", async (req, res) => {
  const course = await Course.findById(req.params.id);

  if (!course) {
    throw new HttpError(404, "Course not found");
  }

  res.status(200).json(course);
});

router.post("/", async (req, res) => {
  const { name, code } = req.body ?? {};

  const course = await Course.create({ name, code });

  res.status(201).json(course);
});

router.patch("/:id", async (req, res) => {
  const { name, code } = req.body ?? {};
  const updates = {};

  if (name !== undefined) {
    updates.name = name;
  }

  if (code !== undefined) {
    updates.code = code;
  }

  if (Object.keys(updates).length === 0) {
    throw new HttpError(400, "No valid fields to update");
  }

  const course = await Course.findByIdAndUpdate(
    req.params.id,
    updates,
    {
      returnDocument: "after",
      runValidators: true
    }
  );

  if (!course) {
    throw new HttpError(404, "Course not found");
  }

  res.status(200).json(course);
});

router.delete("/:id", async (req, res) => {
  const course = await Course.findById(req.params.id);

  if (!course) {
    throw new HttpError(404, "Course not found");
  }

  const hasTasks = await Task.exists({
    course: req.params.id
  });

  if (hasTasks) {
    throw new HttpError(409, "Cannot delete a course with tasks");
  }

  await Course.findByIdAndDelete(req.params.id);

  res.status(204).end();
});

export default router;