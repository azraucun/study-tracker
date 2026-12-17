import HttpError from "./HttpError.js";

const notFound = (req, res, next) => {
  next(new HttpError(404, `Cannot ${req.method} ${req.originalUrl}`));
};

export default notFound;