const IniciarSesion = require("../db/iniciarSesion");
const { crearUsuario } = require("../db/crearUsuario");
const { sequelize, Publicacion, Imagen, Sesion } = require("../models");
const { parseEtiquetas, guardarEtiquetas } = require("../utils/etiquetas");
const sharp = require('sharp');

function escaparXml(texto) {
  return String(texto).replace(/[&<>"']/g, (caracter) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
  })[caracter]);
}

exports.getLogin = (req, res) => {
  if (req.session.user) {
    return res.redirect("/");
  }

  res.render("auth/login", {
    title: "Iniciar sesión",
    error: null,
    username: "",
    registered: req.query.registered === "true",
    loggedout: req.query.loggedout === "true",
  });
};

exports.postLogin = async (req, res) => {
  const { email, password } = req.body;

  try {
    const resultado = await IniciarSesion(email, password);

    if (resultado.success) {
      req.session.token = resultado.token;
      req.session.user = resultado.usuario;
      req.session.unreadNotifications = 0;
      return res.redirect("/");
    }
    res.render("auth/login", {
      title: "Iniciar sesión",
      error: resultado.message,
      email,
      registered: false,
      loggedout: false,
    });
  } catch (error) {
    console.error("Error en el login", error);
    return res.render("auth/login", {
      title: "Iniciar sesión",
      error: "Error del servidor. Intenta de nuevo.",
      email: email,
      registered: false,
      loggedout: false,
    });
  }
};

exports.getRegister = (req, res) => {
  if (req.session.user) {
    return res.redirect("/");
  }

  res.render("auth/register", {
    title: "Registrarse",
    error: null,
    username: "",
    email: "",
  });
};

exports.postRegister = async (req, res) => {
  const { username, email, password, confirm_password } = req.body;

  if (!username || !email || !password || !confirm_password) {
    return res.render("auth/register", {
      title: "Registrarse",
      error: "Todos los campos son requeridos",
      username,
      email,
    });
  }

  if (password !== confirm_password) {
    return res.render("auth/register", {
      title: "Registrarse",
      error: "Las contraseñas no coinciden",
      username,
      email,
    });
  }

  if (password.length < 6) {
    return res.render("auth/register", {
      title: "Registrarse",
      error: "La contraseña debe tener al menos 6 caracteres",
      username,
      email,
    });
  }

  try {
    const resultado = await crearUsuario(username, email, password);

    if (resultado.success) {
      return res.redirect("/auth/login?registered=true");
    }
    return res.render("auth/register", {
      title: "Registrarse",
      error: "No se pudo completar el registro",
      username,
      email,
    });
  } catch (error) {
    console.error("Error en el registro", error);
    res.render("auth/register", {
      title: "Registrarse",
      error: error.message || "Error al crear el usuario. Intenta de nuevo.",
      username,
      email,
    });
  }
};

exports.getLogout = (req, res) => {
  if (!req.session.user) {
    return res.redirect("/auth/login");
  }

  res.render("auth/logout", {
    title: "Cerrar sesion",
  });
};

exports.postLogout = async (req, res) => {
  try {
    if (req.session.token) {
      await Sesion.update({ activa: false }, { where: { token: req.session.token } });
    }
  } catch (error) {
    console.error("Error al desactivar sesión:", error);
  }

  req.session.destroy((err) => {
    if (err) {
      console.error("Error al cerrar sesión:", err);
      return res.redirect("/");
    }
    res.clearCookie("connect.sid");
    res.redirect("/auth/login?loggedout=true");
  });
};

exports.getSubirFoto = async (req, res) => {
  try {
    const fotos = await Publicacion.findAll({
      attributes: ['id', 'titulo', 'descripcion', ['ruta_archivo', 'url'], 'create_timestamp'],
      where: { estado: "activa" },
      order: [['create_timestamp', 'DESC']],
      limit: 24,
      raw: true
    });

    res.render("auth/subirFoto", {
      fotos,
      title: "Subir Foto",
      currentUser: req.session.user,
    });
  } catch (err) {
    console.error("Error al obtener fotos:", err);
    res.render("auth/subirFoto", {
      fotos: [],
      title: "Subir Foto",
      currentUser: req.session.user,
    });
  }
};

exports.postSubirFoto = async (req, res) => {
  try {
    const archivos = Array.isArray(req.files) ? req.files : [];
    if (!archivos.length) {
      req.flash("error_msg", "Selecciona al menos una imagen.");
      return res.redirect("/auth/subirFoto");
    }

    const titulo = (req.body.titulo || "").trim() || "Sin título";
    const descripcion = (req.body.descripcion || "").trim() || null;
    const etiquetas = parseEtiquetas(req.body.etiquetas);
    if (etiquetas.error) {
      req.flash("error_msg", etiquetas.error);
      return res.redirect("/auth/subirFoto");
    }
    const imagenesProcesadas = [];
    for (const [indice, archivo] of archivos.entries()) {
      const licencia = req.body[`licencia_${indice}`] || (archivos.length === 1 ? req.body.licencia : "libre");
      if (licencia !== "libre" && licencia !== "copyright") {
        req.flash("error_msg", `Selecciona una licencia válida para la imagen ${indice + 1}.`);
        return res.redirect("/auth/subirFoto");
      }
      const textoMarca = ((typeof req.body[`texto_marca_${indice}`] === "string" ? req.body[`texto_marca_${indice}`].trim() : "") || req.session.user.nombre || "").slice(0, 100);
      let finalBuffer = await sharp(archivo.buffer)
        .resize({ width: 1200, withoutEnlargement: true })
        .toFormat("jpeg", { quality: 80 })
        .toBuffer();

      if (licencia === "copyright") {
        const metadata = await sharp(finalBuffer).metadata();
        const overlayHeight = Math.min(96, Math.max(48, Math.round(metadata.width * 0.09)));
        const fontSize = Math.max(18, Math.min(34, Math.round(overlayHeight * 0.42)));
        const svgTexto = `
          <svg width="${metadata.width}" height="${overlayHeight}" xmlns="http://www.w3.org/2000/svg">
            <rect width="${metadata.width}" height="${overlayHeight}" fill="black" fill-opacity="0.4"/>
            <text x="50%" y="50%" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="${fontSize}" fill="white" text-anchor="middle">© ${escaparXml(textoMarca)}</text>
          </svg>`;
        finalBuffer = await sharp(finalBuffer)
          .composite([{ input: Buffer.from(svgTexto), gravity: "south" }])
          .toBuffer();
      }

      imagenesProcesadas.push({
        nombre_archivo: archivo.originalname,
        ruta_archivo: `data:image/jpeg;base64,${finalBuffer.toString("base64")}`,
        tipo_archivo: "image/jpeg",
        tamano_bytes: finalBuffer.length,
        licencia,
        marca_agua: licencia === "copyright",
        texto_marca: licencia === "copyright" ? textoMarca : null,
      });
    }

    await sequelize.transaction(async (transaction) => {
      const primeraImagen = imagenesProcesadas[0];
      const publicacion = await Publicacion.create({
        titulo,
        descripcion,
        nombre_archivo: primeraImagen.nombre_archivo,
        ruta_archivo: primeraImagen.ruta_archivo,
        tipo_archivo: primeraImagen.tipo_archivo,
        tamaño_bytes: primeraImagen.tamano_bytes,
        usuario_id: req.session.user.id,
      }, { transaction });

      await Imagen.bulkCreate(
        imagenesProcesadas.map((imagen, orden) => ({
          ...imagen,
          publicacion_id: publicacion.id,
          orden,
        })),
        { transaction },
      );
      await guardarEtiquetas(publicacion.id, etiquetas.nombres, transaction);
    });

    req.flash("success_msg", "Publicación publicada");
    return res.redirect("/publicaciones");
  } catch (e) {
    console.error("Error al crear publicación:", e);
    req.flash("error_msg", "Error al publicar. Intenta de nuevo.");
    return res.redirect("/auth/subirFoto");
  }
};
