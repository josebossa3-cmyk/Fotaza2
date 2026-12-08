const { Etiqueta, PublicacionEtiqueta } = require("../models");

function parseEtiquetas(valor) {
  if (typeof valor !== "string") return { error: "Agregá al menos una etiqueta." };
  const nombres = [...new Set(valor.split(/[,;]/).map((nombre) => nombre.trim().toLocaleLowerCase("es")).filter(Boolean))];
  if (!nombres.length) return { error: "Agregá al menos una etiqueta." };
  if (nombres.some((nombre) => nombre.length > 80)) return { error: "Cada etiqueta debe tener 80 caracteres o menos." };
  return { nombres };
}

async function guardarEtiquetas(publicacionId, nombres, transaction) {
  const etiquetaIds = [];
  for (const nombre of nombres) {
    const [etiqueta] = await Etiqueta.findOrCreate({
      where: { nombre },
      defaults: { nombre },
      transaction,
    });
    etiquetaIds.push(etiqueta.id);
  }

  await PublicacionEtiqueta.destroy({ where: { publicacion_id: publicacionId }, transaction });
  await PublicacionEtiqueta.bulkCreate(
    etiquetaIds.map((etiqueta_id) => ({ publicacion_id: publicacionId, etiqueta_id })),
    { transaction, ignoreDuplicates: true },
  );
}

module.exports = { parseEtiquetas, guardarEtiquetas };
