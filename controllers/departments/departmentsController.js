const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { Department, User, Employee } = require("../../config/database");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getDepartments = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "departmentId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let order = [sort, sortOrder];
    if (sort === "departmentHead") {
      order = [{ model: User, as: "departmentHead" }, "firstName", sortOrder];
    }
    const totalCount = await Department.count({
      where: { status: true, companyId: req?.user?.companyId },
    });

    const departments = await Department.findAndCountAll({
      where: { status: true, companyId: req?.user?.companyId },
      ...paginate({ page, pageSize }),
      include: [
        {
          model: User,
          as: "departmentHead",
          attributes: ["firstName", "lastName", "profileImage"],
        },
        {
          model: User,
          as: "createdByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: User,
          as: "updatedByUser",
          attributes: ["firstName", "lastName"],
        },
        {
          model: Employee,
          as: "employees",
          attributes: ["firstName", "lastName"],
          where: {
            isActive: true,
          },
          required: false,
        },
      ],
      order: [order],
    });
    // .then(async (departments) => {
    //   const employeesCount = await sequelize.query(
    //     "select d.departmentId, count(e.employeeId) as Count from Departments d left outer join Employees e on d.departmentId = e.departmentId group by d.departmentId",
    //     {
    //       type: QueryTypes.SELECT,
    //     }
    //   );

    //   departments.rows = departments.rows.map((department) => {
    //     const empIndex = employeesCount.findIndex(
    //       (emp) => emp.departmentId === department.departmentId
    //     );
    //     department = department.toJSON();
    //     department["totalEmployees"] = employeesCount[empIndex].Count;

    //     return department;
    //   });
    //   return departments;
    // })
    // .catch((error) => {
    //   console.error(error);
    // });

    return res.status(200).send({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...departments?.rows],
      count: totalCount,
    });
  } catch (error) {
    console.error("Error get departments:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.geAllDepartments = async (req, res) => {
  try {
    const departments = await Department.findAll({
      where: { status: true, companyId: req?.user?.companyId },
    });

    return res.status(200).json({
      status: 200,
      data: departments,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getDepartment = async (req, res) => {
  try {
    const departmentId = req.params.id;
    const department = await Department.findOne({
      where: {
        departmentId: departmentId,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (department === null) {
      return res.status(404).send({
        status: 404,
        error: "Department not found",
      });
    } else {
      return res.status(200).send({
        status: 200,
        data: department,
      });
    }
  } catch (error) {
    console.error("Error get departments:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.createDepartment = async (req, res) => {
  try {
    let data = req.body;

    if (!(data && data.name && data.userId)) {
      return res.status(400).send({ error: "All input is required" });
    }
    data.createdBy = data.updatedBy = req.user.userId;
    data.companyId = req.user.companyId;

    const department = await Department.findOne({
      where: {
        name: data?.name,
        status: true,
        companyId: req?.user?.companyId,
      },
    });

    if (department) {
      return res.status(409).json({ error: "Department already exists" });
    }

    const newDepartment = await Department.create(data);
    return res.status(200).send({ status: 200, data: newDepartment });
  } catch (error) {
    console.error("Error creating department:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateDepartment = async (req, res) => {
  try {
    const departmentId = req.params.id;

    let data = req.body;

    if (!(data && data.name && data.userId)) {
      return res.status(400).send({ error: "All input is required" });
    }

    let department = await Department.findByPk(departmentId);

    if (department === null) {
      return res.status(404).send({
        status: 404,
        error: "Department not found",
      });
    } else {
      data.updatedBy = req?.user?.userId;

      const checkAlreadyExists = await Department.findOne({
        where: {
          departmentId: { [Op.ne]: departmentId },
          name: data?.name,
          status: true,
          companyId: req?.user?.companyId,
        },
      });

      if (checkAlreadyExists) {
        return res.status(409).json({ error: "Department already exists" });
      }
      const updated = await Department.update(data, {
        where: { departmentId: departmentId },
      }).then(() => {
        return Department.findByPk(departmentId);
      });

      return res.status(200).send({ status: 200, data: updated });
    }
  } catch (error) {
    console.error("Error update department:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.deleteDepartment = async (req, res) => {
  const departmentId = req.params.id;
  try {
    const department = await Department.findByPk(departmentId);
    if (!department) {
      return res.status(404).json({ error: "Department not found" });
    }
    const updatedDepartment = await Department.update(
      { status: false, updatedBy: req?.user?.userId },
      {
        where: {
          departmentId: departmentId,
        },
      }
    ).then(() => {
      return Department.findByPk(departmentId);
    });
    return res.status(200).json({ status: 200, data: updatedDepartment });
  } catch (error) {
    console.error("Error delete department:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
