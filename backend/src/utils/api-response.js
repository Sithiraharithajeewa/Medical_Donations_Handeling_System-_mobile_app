const createApiResponse = ({
  success = true,
  message = 'Success',
  data = null,
  meta = {},
} = {}) => ({
  success,
  message,
  data,
  meta,
});

module.exports = createApiResponse;
