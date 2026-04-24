export function healthCheck(req, res) {
  res.status(200).json({
    success: true,
    service: 'QuantSystem API',
    status: 'healthy',
    ts: new Date().toISOString()
  });
}
