const defineCompanySMTPDetail = (sequelize, DataTypes) => {
  const CompanySMTPDetail = sequelize.define(
    "CompanySMTPDetail",
    {
      companySMTPDetailId: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "companyId" },
      },
      fromUserMail: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      fromUserPassword: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      host: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      port: {
        type: DataTypes.INTEGER,
        allowNull: true,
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

  CompanySMTPDetail.associate = (models) => {
    CompanySMTPDetail.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "createdByUser",
    });
    CompanySMTPDetail.belongsTo(models.User, {
      foreignKey: "updatedBy",
      as: "updatedByUser",
    });
  };
  return CompanySMTPDetail;
};

module.exports = defineCompanySMTPDetail;
