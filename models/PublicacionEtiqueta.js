const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const PublicacionEtiqueta = sequelize.define("PublicacionEtiqueta", {
  publicacion_id: { type: DataTypes.INTEGER, primaryKey: true, allowNull: false },
  etiqueta_id: { type: DataTypes.INTEGER, primaryKey: true, allowNull: false },
}, {
  tableName: "publicacion_etiqueta",
  timestamps: false,
});

module.exports = PublicacionEtiqueta;
