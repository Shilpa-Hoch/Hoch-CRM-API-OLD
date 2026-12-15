module.exports.paginate = ({ page, pageSize }) => {
  page = parseInt(page) - 1;
  const offset = parseInt(page * pageSize);
  const limit = parseInt(pageSize);

  return {
    offset,
    limit,
  };
};
