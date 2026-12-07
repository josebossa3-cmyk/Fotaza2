const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Guardado = sequelize.define(
  "Guardado",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    coleccion_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: "guardados",
    timestamps: true,
    createdAt: "fecha",
    updatedAt: false,
    indexes: [{ unique: true, fields: ["usuario_id", "coleccion_id", "publicacion_id"] }],
  }
);

module.exports = Guardado;
