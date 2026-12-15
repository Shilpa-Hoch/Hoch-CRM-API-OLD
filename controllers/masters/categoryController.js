const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { CategoryMaster } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.createCategory = async (req, res) => {
  try {
    let data = req.body;
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req?.user?.userId;
    data.companyId = req?.user?.companyId;
    const categoryMaster = await CategoryMaster.findOne({
      where: {
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (categoryMaster) {
      return res.status(409).json({ error: "Category already exists" });
    }

    const newCategory = await CategoryMaster.create(data);
    return res.status(200).json({ status: 200, data: newCategory });
  } catch (error) {
    console.error("Error creating category:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getCategoriesWithPagination = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "categoryId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    const categories = await CategoryMaster.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...categories?.rows],
      count: categories?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllCategory = async (req, res) => {
  try {
    const sort = req?.query?.sortedColumn || "categoryId";
    const sortOrder = req?.query?.sortOrder || "DESC";

    const allCategory = await CategoryMaster.findAll({
      where: {
        status: true,
        companyId: req?.user?.companyId,
      },
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({ status: 200, data: allCategory });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getCategory = async (req, res) => {
  const categoryId = req.params.id;
  try {
    if (!categoryId) {
      return res.status(400).send({ error: "Category Id Not Found" });
    }
    const category = await CategoryMaster.findOne({
      where: {
        categoryId: categoryId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });
    return res.status(200).json({ status: 200, data: category });
  } catch (error) {
    console.error(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.updateCategory = async (req, res) => {
  const categoryId = req.params.id;
  const data = req.body;
  try {
    if (!(data && data?.name)) {
      return res.status(400).send({ error: "All input is required" });
    }
    const category = await CategoryMaster.findByPk(categoryId);
    if (!category) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const checkAlreadyExists = await CategoryMaster.findOne({
      where: {
        categoryId: { [Op.ne]: categoryId },
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (checkAlreadyExists) {
      return res.status(409).json({ error: "Category already exists" });
    }

    const updatedCategory = await CategoryMaster.update(data, {
      where: {
        categoryId: categoryId,
      },
    }).then(() => {
      return CategoryMaster.findByPk(categoryId);
    });
    return res.status(200).json({ status: 200, data: updatedCategory });
  } catch (error) {
    console.error("Error update category:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.deleteCategory = async (req, res) => {
  const categoryId = req.params.id;
  const data = req.body;
  try {
    const category = await CategoryMaster.findByPk(categoryId);
    if (!category) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    const updatedCategory = await CategoryMaster.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          categoryId: categoryId,
        },
      }
    ).then(() => {
      return CategoryMaster.findByPk(categoryId);
    });
    return res.status(200).json({ status: 200, data: updatedCategory });
  } catch (error) {
    console.error("Error delete category:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
