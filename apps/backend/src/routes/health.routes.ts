import { Router } from "express";

const healthRouter = Router();

healthRouter.get("/", (_request, response) => {
  response.status(200).json({
    success: true,
    message: "Backend is healthy",
    data: {
      status: "UP",
    },
  });
});

export default healthRouter;
