const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Coleccion = sequelize.define("Coleccion", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nombre: { type: DataTypes.STRING(80), allowNull: false },
}, {
  tableName: "colecciones",
  timestamps: true,
  createdAt: "fecha",
  updatedAt: false,
  indexes: [{ unique: true, fields: ["usuario_id", "nombre"] }],
});

module.exports = Coleccion;
