function allowFields(...allowedFields) {
  const allowed = new Set(allowedFields);

  return (req, res, next) => {
    const unexpected = Object.keys(req.body || {}).filter((field) => !allowed.has(field));
    if (unexpected.length > 0) {
      return res.status(400).json({
        message: 'Unexpected fields are not allowed',
        fields: unexpected,
      });
    }

    return next();
  };
}

module.exports = allowFields;
