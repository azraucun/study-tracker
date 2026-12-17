import mongoose from "mongoose";
import transform from "./transform.js";

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true
    },
    status: {
      type: String,
      enum: ["todo", "doing", "done"],
      default: "todo",
      required: true
    },
    dueDate: {
      type: Date
    }
  },
  {
    timestamps: true,
    toJSON: { transform }
  }
);

const Task = mongoose.model("Task", taskSchema);

export default Task;