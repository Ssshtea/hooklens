import { Router } from 'express';
import { loadTemplates } from '../templates';

export function createTemplatesRouter(): Router {
  const router = Router();

  // GET /api/templates - Dynamically load all JSON templates from /templates
  router.get('/templates', (_req, res) => {
    const templates = loadTemplates();
    res.json({
      count: templates.length,
      templates,
    });
  });

  return router;
}
