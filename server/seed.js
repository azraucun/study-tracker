import mongoose from "mongoose";
import config from "./config.js";
import Course from "./models/Course.js";
import Task from "./models/Task.js";

const seed = async () => {
  try {
    await mongoose.connect(config.mongodbUri);

    console.log("Connected to MongoDB");

    const courses = [
      { name: "Web Programming", code: "WEB101" },
      { name: "Database Systems", code: "DB101" },
      { name: "Software Engineering", code: "SE101" }
    ];

    const tasks = [
      {
        title: "Study Express routers",
        code: "WEB101",
        status: "todo"
      },
      {
        title: "Practice React hooks",
        code: "WEB101",
        status: "doing"
      },
      {
        title: "Learn Docker Compose",
        code: "WEB101",
        status: "done"
      },
      {
        title: "Write SQL queries",
        code: "DB101",
        status: "todo"
      },
      {
        title: "Study database normalization",
        code: "DB101",
        status: "doing"
      },
      {
        title: "Practice MongoDB",
        code: "DB101",
        status: "done"
      },
      {
        title: "Create UML diagrams",
        code: "SE101",
        status: "todo"
      },
      {
        title: "Review software requirements",
        code: "SE101",
        status: "doing"
      },
      {
        title: "Prepare project documentation",
        code: "SE101",
        status: "done"
      }
    ];

    for (const course of courses) {
      await Course.updateOne(
        { code: course.code },
        { $setOnInsert: course },
        { upsert: true, runValidators: true }
      );
    }

    for (const task of tasks) {
      const course = await Course.findOne({
        code: task.code
      });

      await Task.updateOne(
        {
          title: task.title,
          course: course._id
        },
        {
          $setOnInsert: {
            title: task.title,
            course: course._id,
            status: task.status
          }
        },
        { upsert: true, runValidators: true }
      );
    }

    console.log("Database seeded successfully");
    console.log("Courses:", await Course.countDocuments());
    console.log("Tasks:", await Task.countDocuments());
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();