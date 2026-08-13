/**
 * GET /api/health
 * Liveness probe. Returns 200 as long as the process is up.
 */
export const getHealth = (req, res) => {
  res.status(200).json({ status: 'ok' });
};
