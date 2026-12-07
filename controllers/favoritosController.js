const { sequelize, Coleccion, Guardado, Publicacion } = require("../models");

exports.ver = async (req, res) => {
  try {
    const userId = req.session.user.id;
    await sequelize.transaction(async (transaction) => {
      const legacyCount = await Guardado.count({ where: { usuario_id: userId, coleccion_id: null }, transaction });
      if (legacyCount) {
        const [favoritos] = await Coleccion.findOrCreate({
          where: { usuario_id: userId, nombre: "Favoritos" },
          defaults: { usuario_id: userId, nombre: "Favoritos" },
          transaction,
        });
        const legacy = await Guardado.findAll({
          where: { usuario_id: userId, coleccion_id: null },
          transaction,
        });
        for (const guardado of legacy) {
          const existente = await Guardado.findOne({
            where: {
              usuario_id: userId,
              coleccion_id: favoritos.id,
              publicacion_id: guardado.publicacion_id,
            },
            transaction,
          });
          if (existente) {
            await guardado.destroy({ transaction });
          } else {
            await guardado.update({ coleccion_id: favoritos.id }, { transaction });
          }
        }
      }
    });
    const colecciones = await Coleccion.findAll({
      where: { usuario_id: userId },
      include: [{
        model: Guardado,
        as: "guardados",
        include: [{ model: Publicacion, where: { estado: "activa" }, required: false }],
      }],
      order: [["nombre", "ASC"], [{ model: Guardado, as: "guardados" }, "fecha", "DESC"]],
    });
    res.render("favoritos/index", { title: "Mis colecciones", colecciones });
  } catch (error) {
    console.error("Error al cargar colecciones:", error);
    req.flash("error_msg", "No se pudieron cargar tus colecciones.");
    res.redirect("/");
  }
};

exports.crearColeccion = async (req, res) => {
  const nombre = typeof req.body.nombre === "string" ? req.body.nombre.trim() : "";
  if (!nombre || nombre.length > 80) {
    req.flash("error_msg", "El nombre debe tener entre 1 y 80 caracteres.");
    return res.redirect("/favoritos");
  }
  try {
    await Coleccion.findOrCreate({ where: { usuario_id: req.session.user.id, nombre } });
    req.flash("success_msg", "Colección creada.");
  } catch (error) {
    console.error("Error al crear colección:", error);
    req.flash("error_msg", "No se pudo crear la colección.");
  }
  return res.redirect("/favoritos");
};

exports.guardar = async (req, res) => {
  const userId = req.session.user.id;
  const pubId = Number(req.params.id);
  const collectionId = req.body && req.body.coleccion_id ? Number(req.body.coleccion_id) : null;
  const toggle = Boolean(req.body && req.body.toggle);
  if (!Number.isInteger(pubId) || pubId < 1) return res.status(400).json({ success: false, message: "Publicación inválida." });
  if (collectionId !== null && (!Number.isInteger(collectionId) || collectionId < 1)) {
    return res.status(400).json({ success: false, message: "Colección inválida." });
  }
  try {
    const pub = await Publicacion.findOne({ where: { id: pubId, estado: "activa" } });
    if (!pub) return res.status(404).json({ success: false, message: "Publicación no encontrada." });
    if (Number(pub.usuario_id) === Number(userId)) return res.status(400).json({ success: false, message: "No puedes guardar tu propia publicación." });

    const result = await sequelize.transaction(async (transaction) => {
      if (toggle) {
        const existentes = await Guardado.findAll({
          where: { usuario_id: userId, publicacion_id: pub.id },
          transaction,
        });
        if (existentes.length) {
          await Guardado.destroy({
            where: { usuario_id: userId, publicacion_id: pub.id },
            transaction,
          });
          return { created: false, saved: false, collectionName: null };
        }
      }

      let collection;
      if (collectionId) {
        collection = await Coleccion.findOne({ where: { id: collectionId, usuario_id: userId }, transaction });
        if (!collection) return { error: "La colección seleccionada no existe." };
      } else {
        [collection] = await Coleccion.findOrCreate({
          where: { usuario_id: userId, nombre: "Favoritos" },
          defaults: { usuario_id: userId, nombre: "Favoritos" },
          transaction,
        });
      }
      const [, created] = await Guardado.findOrCreate({
        where: { usuario_id: userId, coleccion_id: collection.id, publicacion_id: pub.id },
        defaults: { usuario_id: userId, coleccion_id: collection.id, publicacion_id: pub.id },
        transaction,
      });
      return { created, saved: true, collectionName: collection.nombre };
    });
    if (result.error) return res.status(404).json({ success: false, message: result.error });
    const message = result.saved
      ? (result.created ? "Guardada en la colección." : "Ya estaba guardada en esa colección.")
      : "Publicación quitada de tus colecciones.";
    if (req.accepts("json") && !req.accepts("html")) {
      return res.json({
        success: true,
        saved: result.saved,
        created: result.created,
        collection: result.collectionName,
        message,
      });
    }
    req.flash("success_msg", message);
    return res.redirect("/favoritos");
  } catch (error) {
    console.error("Error al guardar publicación:", error);
    return res.status(500).json({ success: false, message: "No se pudo guardar la publicación." });
  }
};

exports.quitar = async (req, res) => {
  try {
    const guardadoId = Number(req.params.guardadoId);
    if (!Number.isInteger(guardadoId) || guardadoId < 1) return res.status(400).json({ success: false, message: "Guardado inválido." });
    const guardado = await Guardado.findOne({
      where: { id: guardadoId, usuario_id: req.session.user.id },
    });
    if (!guardado) return res.status(404).render("404");
    await guardado.destroy();
    req.flash("success_msg", "Publicación quitada de la colección.");
    return res.redirect("/favoritos");
  } catch (error) {
    console.error("Error al quitar guardado:", error);
    return res.status(500).json({ success: false, message: "No se pudo quitar el guardado." });
  }
};

exports.estado = async (req, res) => {
  const pubId = Number(req.params.id);
  if (!Number.isInteger(pubId) || pubId < 1) {
    return res.status(400).json({ success: false, message: "Publicación inválida." });
  }
  try {
    const guardado = await Guardado.findOne({
      where: { usuario_id: req.session.user.id, publicacion_id: pubId },
      attributes: ["id"],
    });
    return res.json({ success: true, saved: Boolean(guardado) });
  } catch (error) {
    console.error("Error al consultar guardado:", error);
    return res.status(500).json({ success: false, message: "No se pudo consultar el guardado." });
  }
};
