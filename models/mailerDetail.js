const defineMailerDetail = (sequelize, DataTypes) => {
  const MailerDetail = sequelize.define(
    "MailerDetail",
    {
      mailerDetailId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      mailerId: {
        type: DataTypes.INTEGER,
        references: { model: "Mailers", key: "mailerId" },
      },
      status: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      createdBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
      updatedBy: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "userId" },
      },
    },
    {
      timestamps: true,
    }
  );

  MailerDetail.associate = (models) => {
    MailerDetail.belongsTo(models.User, {
      foreignKey: "userId",
      as: "userDetail",
    });
    MailerDetail.belongsTo(models.Company, {
      foreignKey: "companyId",
      as: "company",
    });
  };
  return MailerDetail;
};

module.exports = defineMailerDetail;
