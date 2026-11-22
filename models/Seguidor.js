const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Seguidor = sequelize.define(
  "Seguidor",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    seguidor_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    seguido_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    tableName: "seguidores",
    timestamps: true,
    createdAt: "fecha",
    updatedAt: false,
  }
);

module.exports = Seguidor;
