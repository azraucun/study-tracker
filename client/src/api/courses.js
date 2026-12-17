import { request } from "./request.js";

export const getCourses = () => {
  return request("/api/courses");
};

export const getCourse = (id) => {
  return request(`/api/courses/${id}`);
};

export const createCourse = (course) => {
  return request("/api/courses", {
    method: "POST",
    body: JSON.stringify(course)
  });
};

export const updateCourse = (id, course) => {
  return request(`/api/courses/${id}`, {
    method: "PATCH",
    body: JSON.stringify(course)
  });
};

export const deleteCourse = (id) => {
  return request(`/api/courses/${id}`, {
    method: "DELETE"
  });
};