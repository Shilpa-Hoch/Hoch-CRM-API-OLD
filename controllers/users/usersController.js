const { User, FormMaster, FormAccess, DesignationMaster, Employee, EmployeeModule, Company, FavouriteChat } = require("../../config/database");
const { Op } = require("sequelize");
const { paginate } = require("../../common/pagination");
const { addErrorHandling } = require("../../common/errorHandling");

module.exports.getUsers = async (req, res) => {
  try {
    const page = req.query.page;
    const pageSize = req.query.pageSize;
    const sort = req?.query?.sortedColumn || "userId";
    const sortOrder = req?.query?.sortOrder || "DESC";
    let search = req?.query?.search;

    let query = {
      status: true,
      isAdmin: false,
      companyId: req?.user?.companyId,
    };

    if (search) {
      query[Op.or] = [
        { userId: { [Op.like]: "%" + search + "%" } },
        { firstName: { [Op.like]: "%" + search + "%" } },
        { lastName: { [Op.like]: "%" + search + "%" } },
        { email: { [Op.like]: "%" + search + "%" } },
        { "$employeeData.designation.name$": { [Op.like]: `%${search}%` } },
      ];
    }

    const users = await User.findAndCountAll({
      where: query,
      ...paginate({ page, pageSize }),
      include: [
        {
          model: Employee,
          as: "employeeData",
          attributes: ["firstName", "lastName", "designationId"],
          include: [
            {
              model: DesignationMaster,
              as: "designation",
              attributes: ["name"],
            },
          ],
        },
      ],
      order: [[sort, sortOrder]],
    });

    return res.status(200).json({
      status: 200,
      page: page,
      pageSize: pageSize,
      data: [...users?.rows],
      count: users?.count,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllUsers = async (req, res) => {
  try {
    const authUserId = req?.user?.userId;

    const queryObj = req.query;
    let query = {
      status: true,
      companyId: req?.user?.companyId,
    };

    if (queryObj?.search) {
      query[Op.or] = [{ firstName: { [Op.like]: "%" + queryObj?.search + "%" } }, { lastName: { [Op.like]: "%" + queryObj?.search + "%" } }];
      query["userId"] = { [Op.ne]: authUserId };
    }

    if (queryObj?.isAdmin) {
      query["isAdmin"] = queryObj?.isAdmin;
    }

    const users = await User.findAll({
      where: query,
    });

    if (queryObj?.withFav) {
      const updatedUsers = await Promise.all(
        users.map(async (user) => {
          const favChat = await FavouriteChat.findOne({
            where: {
              status: true,
              memberId: user.userId, // Assuming `userId` exists in `user`
              userId: authUserId,
            },
            attributes: ["favouriteChatId", "memberId", "userId", "status"],
          });

          return {
            ...user.get({ plain: true }), // Convert Sequelize instance to plain object
            favChat, // Attach the fetched favChat object
          };
        })
      );

      return res.status(200).json({
        status: 200,
        data: updatedUsers,
      });
    } else {
      return res.status(200).json({
        status: 200,
        data: users,
      });
    }
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllUsersByCompanyId = async (req, res) => {
  try {
    const authUserId = req?.user?.userId;

    const queryObj = req.query;
    let query = {
      status: true,
      companyId: req?.body?.companyId,
    };

    if (queryObj?.search) {
      query[Op.or] = [{ firstName: { [Op.like]: "%" + queryObj?.search + "%" } }, { lastName: { [Op.like]: "%" + queryObj?.search + "%" } }];
      query["userId"] = { [Op.ne]: authUserId };
    }

    if (queryObj?.isAdmin) {
      query["isAdmin"] = queryObj?.isAdmin;
    }

    const users = await User.findAll({
      where: query,
    });

    return res.status(200).json({
      status: 200,
      data: users,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getAllUsersWithInactive = async (req, res) => {
  try {
    const authUserId = req?.user?.userId;

    const queryObj = req.query;
    let query = {
      companyId: req?.user?.companyId,
    };

    if (queryObj?.search) {
      query[Op.or] = [{ firstName: { [Op.like]: "%" + queryObj?.search + "%" } }, { lastName: { [Op.like]: "%" + queryObj?.search + "%" } }];
      query["userId"] = { [Op.ne]: authUserId };
    }

    if (queryObj?.isAdmin) {
      query["isAdmin"] = queryObj?.isAdmin;
    }

    const users = await User.findAll({
      where: query,
      // attributes: ["firstname", "lastName", "userId"],
    });

    return res.status(200).json({
      status: 200,
      data: users,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
module.exports.getAllUsersFromCompany = async (req, res) => {
  try {
    let query = {
      status: true,
      companyId: req?.params?.companyId,
    };

    const users = await User.findAll({
      where: query,
      attributes: ["userId", "firstName", "lastName"],
    });

    return res.status(200).json({
      status: 200,
      data: users,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getAllUsersFromMultipleCompany = async (req, res) => {
  try {
    const companyIds = req?.body?.companyIds;
    let query = {
      status: true,
      companyId: companyIds,
      isAdmin: false,
    };

    const users = await User.findAll({
      where: query,
      attributes: ["userId", "firstName", "lastName", "companyId"],
      include: [
        {
          model: Company,
          as: "companyDetail",
          attributes: ["name", "companyId"],
        },
      ],
    });

    return res.status(200).json({
      status: 200,
      data: users,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getDevelopers = async (req, res) => {
  try {
    let designations = await DesignationMaster.findAll({
      where: { designationLabelId: 4 },
      attributes: ["designationId"],
    });

    let result = designations.map((designation) => {
      return designation.dataValues;
    });

    let developers = await Employee.findAll({
      where: {
        status: true,
        [Op.or]: result,
        companyId: req?.user?.companyId,
        isActive: true,
      },
      include: [
        {
          model: User,
          as: "userName",
          attributes: ["firstName", "lastName"],
        },
      ],
      attributes: ["userId"],
    });
    return res.status(200).json({
      status: 200,
      data: developers,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getQAList = async (req, res) => {
  try {
    let designations = await DesignationMaster.findAll({
      where: { designationLabelId: 5 },
      attributes: ["designationId"],
    });

    let result = designations.map((designation) => {
      return designation.dataValues;
    });

    let developers = await Employee.findAll({
      where: {
        status: true,
        [Op.or]: result,
        companyId: req?.user?.companyId,
        isActive: true,
      },
      include: [
        {
          model: User,
          as: "userName",
          attributes: ["firstName", "lastName"],
        },
      ],
      attributes: ["userId"],
    });
    return res.status(200).json({
      status: 200,
      data: developers,
    });
  } catch (error) {
    console.log(error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.getUser = async (req, res) => {
  const userId = req.params.id;
  try {
    const authUser = req?.user;
    if (!userId) {
      return res.status(400).send({ error: "User Id Not Found" });
    }
    let user = await User.findOne({
      where: {
        userId: userId,
        status: true,
      },
    });

    user = user.toJSON();

    let masters = await FormMaster.findAll({
      where: {
        status: true,
        [Op.and]: [{ roleId: { [Op.not]: 54 } }, { parentId: { [Op.not]: 54 } }],
      },
    });

    let result = [];

    if (!authUser?.isSuperAdmin) {
      const employeeModules = await EmployeeModule.findAll({
        where: {
          userId: userId,
          status: true,
          isActive: true,
        },
      });

      const roleIds = employeeModules?.map((mod) => mod?.roleId);
      masters = await FormMaster.findAll({
        where: {
          status: true,
          [Op.or]: [{ roleId: roleIds }, { parentId: roleIds }],
        },
      });
    }

    masters.map((master) => {
      if (master?.dataValues?.parentId === -1) {
        result.push({ parent: master?.dataValues, childs: [] });
      }
    });
    result = result.sort((a, b) => a.parent.order - b.parent.order);

    for (let masterRole of masters) {
      masterRole = masterRole?.dataValues;
      if (masterRole?.parentId !== -1) {
        const permission = await FormAccess.findOne({
          where: {
            roleId: masterRole.roleId,
            status: true,
            userId: user.userId,
            companyId: req?.user?.companyId,
          },
        });
        if (!permission) {
          const parentIndex = result.findIndex((p) => p.parent.roleId === masterRole.parentId);

          result[parentIndex].childs.push({
            isAdd: "n",
            isEdit: "n",
            isView: "n",
            isDelete: "n",
            isList: "n",
            formMaster: masterRole,
          });
          result[parentIndex].childs = result[parentIndex].childs.sort((a, b) => a.formMaster.order - b.formMaster.order);
        } else {
          const parentIndex = result.findIndex((p) => p.parent.roleId === masterRole.parentId);

          result[parentIndex].childs.push({
            ...permission.dataValues,
            formMaster: masterRole,
          });
          result[parentIndex].childs = result[parentIndex].childs.sort((a, b) => a.formMaster.order - b.formMaster.order);
        }
      }
    }

    user.modules = result;

    return res.status(200).send({ status: 200, data: user });
  } catch (error) {
    console.error("get user Error :", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports.updateAdminProfile = async (req, res) => {
  const data = req.body;
  try {
    if (!(data && data?.userId)) {
      return res.status(400).send({ error: "All input is required" });
    }

    if (req?.files?.profileImage?.length) {
      data.profileImage = req.files.profileImage[0].location;
    }

    const user = await User.findByPk(data?.userId);
    if (!user) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    data.updatedBy = req?.user?.userId;

    const updatedUser = await User.update(data, {
      where: {
        userId: data?.userId,
      },
    }).then(() => {
      return User.findByPk(data?.userId);
    });
    return res.status(200).json({ status: 200, data: updatedUser });
  } catch (error) {
    console.error("Error update User:", error);
    let newErr = addErrorHandling(req, error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

//@User to archived list update
//Method => PUT
module.exports.updateArchivedStatus = async (req, res) => {
  const data = req.body;
  const iLoggedId = req?.user?.userId;

  try {
    if (!(data && data?.userId)) {
      return res.status(400).send({ error: "All input is required" });
    }

    const user = await User.findByPk(iLoggedId);
    if (!user) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    let dataUpdate = {};
    dataUpdate.updatedBy = iLoggedId;
    if (data?.isArchived) {
      //Remove User from archived list
      if (user.vArchivedUser != "" && user.vArchivedUser != null) {
        const ArchiveListArr = String(user.vArchivedUser).split(",");
        const filterRemoveUser = ArchiveListArr.filter((c) => c != data?.userId);
        dataUpdate.vArchivedUser = filterRemoveUser.toString();
      }
    } else {
      //Add user to archived list
      if (user.vArchivedUser == "" || user.vArchivedUser == null) {
        dataUpdate.vArchivedUser = data.userId;
      } else {
        dataUpdate.vArchivedUser = user.vArchivedUser + "," + data.userId;
      }
    }

    const updatedUser = await User.update(dataUpdate, {
      where: {
        userId: iLoggedId,
      },
    }).then(() => {
      return User.findByPk(iLoggedId);
    });

    return res.status(200).json({
      status: 200,
      data: updatedUser.vArchivedUser,
    });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
};

//@Group to archived list update
//Method => PUT
module.exports.updateGroupArchivedStatus = async (req, res) => {
  const data = req.body;
  const iLoggedId = req?.user?.userId;

  try {
    if (!(data && data?.groupMasterId)) {
      return res.status(400).send({ error: "All input is required" });
    }

    const user = await User.findByPk(iLoggedId);
    if (!user) {
      return res.status(404).json({ status: 404, error: "Not found!" });
    }

    let dataUpdate = {};
    dataUpdate.updatedBy = iLoggedId;
    if (data?.isArchived) {
      //Remove Group from archived list
      if (user.vArchivedGroup != "" && user.vArchivedGroup != null) {
        const ArchiveListArr = String(user.vArchivedGroup).split(",");
        const filterRemoveGroup = ArchiveListArr.filter((c) => c != data?.groupMasterId);
        dataUpdate.vArchivedGroup = filterRemoveGroup.toString();
      }
    } else {
      //Add Group to archived list
      if (user.vArchivedGroup == "" || user.vArchivedGroup == null) {
        dataUpdate.vArchivedGroup = data.groupMasterId;
      } else {
        dataUpdate.vArchivedGroup = user.vArchivedGroup + "," + data.groupMasterId;
      }
    }

    const updatedUser = await User.update(dataUpdate, {
      where: {
        userId: iLoggedId,
      },
    }).then(() => {
      return User.findByPk(iLoggedId);
    });

    return res.status(200).json({
      status: 200,
      data: updatedUser.vArchivedGroup,
    });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
};
