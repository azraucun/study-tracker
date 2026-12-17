import { request } from "./request.js";

export const getTasks = (filters = {}) => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "" && value !== undefined && value !== null) {
      params.set(key, value);
    }
  });

  return request(`/api/tasks?${params.toString()}`);
};

export const getTask = (id) => {
  return request(`/api/tasks/${id}`);
};

export const createTask = (task) => {
  return request("/api/tasks", {
    method: "POST",
    body: JSON.stringify(task)
  });
};

export const updateTask = (id, task) => {
  return request(`/api/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(task)
  });
};

export const deleteTask = (id) => {
  return request(`/api/tasks/${id}`, {
    method: "DELETE"
  });
};