const { sequelize, Usuario, Publicacion, Notificacion, Seguidor } = require("../models");
const { Op } = require("sequelize");
const sharp = require("sharp");

exports.getEditar = (req, res) => {
  res.render("usuarios/editar", {
    title: "Editar Perfil",
    currentUser: req.session.user,
  });
};

exports.postEditar = async (req, res) => {
  try {
    const { nombre, bio } = req.body;
    const usuarioId = req.session.user.id;

    let foto_perfil = req.session.user.foto_perfil;
    if (req.file) {
      // procesar imagen en memoria y guardar como data URI
      let buf = req.file.buffer;
      buf = await sharp(buf)
        .resize({ width: 400, height: 400, fit: 'cover' })
        .toFormat('jpeg', { quality: 80 })
        .toBuffer();
      const base64 = buf.toString('base64');
      foto_perfil = `data:${req.file.mimetype};base64,${base64}`;
    }

    await Usuario.update(
      { nombre, bio, foto_perfil },
      { where: { id: usuarioId } }
    );

    const usuarioActualizado = await Usuario.findByPk(usuarioId, { raw: true });

    req.session.user = { ...req.session.user, ...usuarioActualizado };
    req.session.save((err) => {
      if (err) console.error(err);
      res.redirect(`/usuarios/${usuarioId}`);
    });
  } catch (error) {
    console.error(error);
    res.render("usuarios/editar", {
      title: "Editar Perfil",
      currentUser: req.session.user,
      error: "Error al actualizar el perfil",
    });
  }
};

exports.verPerfil = async (req, res) => {
  try {
    const usuarioModel = await Usuario.findByPk(req.params.id, {
      include: [
        { model: Usuario, as: "seguidores", attributes: ["id"], through: { attributes: [] } },
        { model: Usuario, as: "siguiendo", attributes: ["id"], through: { attributes: [] } },
      ],
    });

    if (!usuarioModel) {
      req.flash("error_msg", "Usuario no encontrado");
      return res.redirect("/");
    }

    const usuario = usuarioModel.get({ plain: true });
    usuario.seguidores_count = usuario.seguidores.length;
    usuario.siguiendo_count = usuario.siguiendo.length;

    // Obtener publicaciones del usuario
    const publicaciones = await Publicacion.findAll({
      where: { usuario_id: usuario.id },
      order: [["create_timestamp", "DESC"]],
      raw: true
    });

    // Verificar si sigue a este usuario
    let siguiendo = false;
    if (req.session.user) {
      const existeSeguidor = await Seguidor.findOne({
        where: { seguidor_id: req.session.user.id, seguido_id: usuario.id }
      });
      siguiendo = !!existeSeguidor;
    }

    res.render("usuarios/perfil", {
      title: `Perfil de ${usuario.nombre}`,
      usuario,
      publicaciones,
      siguiendo,
      currentUser: req.session.user,
    });
  } catch (error) {
    console.error(error);
    req.flash("error_msg", "Error al cargar el perfil");
    res.redirect("/");
  }
};

exports.seguir = async (req, res) => {
  const seguidorId = req.session.user.id;
  const seguidoId = Number(req.params.id);
  if (!Number.isInteger(seguidoId) || seguidoId <= 0) {
    return res.status(400).json({ success: false, message: "Usuario destino invalido." });
  }
  if (String(seguidorId) === String(seguidoId)) {
    return res.status(400).json({ success: false, message: "No puedes seguirte a ti mismo." });
  }

  try {
    const resultado = await sequelize.transaction(async (transaction) => {
      const objetivo = await Usuario.findByPk(seguidoId, {
        attributes: ["id", "activo"],
        transaction,
      });
      if (!objetivo || !objetivo.activo) return { error: "No se encontro un usuario activo.", status: 404 };

      const [, creado] = await Seguidor.findOrCreate({
        where: { seguidor_id: seguidorId, seguido_id: seguidoId },
        transaction,
      });
      if (creado) {
        await Notificacion.create({
          usuario_id: seguidoId,
          actor_id: seguidorId,
          tipo: "nuevo_seguidor",
        }, { transaction });
      }
      const followersCount = await Seguidor.count({ where: { seguido_id: seguidoId }, transaction });
      return { following: true, followers_count: followersCount };
    });

    if (resultado.error) return res.status(resultado.status).json({ success: false, message: resultado.error });
    return res.json({ success: true, ...resultado });
  } catch (error) {
    console.error("Error al seguir usuario:", error);
    return res.status(500).json({ success: false, message: "No se pudo seguir al usuario." });
  }
};

exports.dejarSeguir = async (req, res) => {
  const seguidorId = req.session.user.id;
  const seguidoId = Number(req.params.id);
  if (!Number.isInteger(seguidoId) || seguidoId <= 0) {
    return res.status(400).json({ success: false, message: "Usuario destino invalido." });
  }

  try {
    await Seguidor.destroy({ where: { seguidor_id: seguidorId, seguido_id: seguidoId } });
    const followersCount = await Seguidor.count({ where: { seguido_id: seguidoId } });
    return res.json({ success: true, following: false, followers_count: followersCount });
  } catch (error) {
    console.error("Error al dejar de seguir usuario:", error);
    return res.status(500).json({ success: false, message: "No se pudo dejar de seguir al usuario." });
  }
};

exports.estadoSeguimiento = async (req, res) => {
  const seguidoId = Number(req.params.id);
  if (!Number.isInteger(seguidoId) || seguidoId < 1) {
    return res.status(400).json({ success: false, message: "Usuario inválido." });
  }
  try {
    const seguimiento = await Seguidor.findOne({
      where: { seguidor_id: req.session.user.id, seguido_id: seguidoId },
      attributes: ["seguidor_id"],
    });
    return res.json({ success: true, following: Boolean(seguimiento) });
  } catch (error) {
    console.error("Error al consultar seguimiento:", error);
    return res.status(500).json({ success: false, message: "No se pudo consultar el seguimiento." });
  }
};

exports.buscarUsuarios = async (req, res) => {
  try {
    const query = req.query.q || '';
    let usuarios = [];
    if (query) {
      usuarios = await Usuario.findAll({
        where: {
          nombre: { [Op.iLike]: `%${query}%` }
        },
        attributes: ['id', 'nombre', 'foto_perfil', 'bio'],
        raw: true
      });
    }
    res.render("usuarios/buscar", {
      title: "Buscar Usuarios",
      query,
      usuarios,
      currentUser: req.session.user,
    });
  } catch (error) {
    console.error(error);
    res.render("usuarios/buscar", {
      title: "Buscar Usuarios",
      query: req.query.q || '',
      usuarios: [],
      error: "Error al buscar usuarios",
      currentUser: req.session.user,
    });
  }
};
