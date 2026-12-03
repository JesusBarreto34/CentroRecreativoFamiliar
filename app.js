const express = require('express');
const path = require('path');
const pool = require('./Conexion');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Validación en el servidor para reservaciones
function validarReservacion(datos) {
    const { cliente, area, paquete, personas, fecha } = datos;
    const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });

    if (
        cliente === undefined || area === undefined || paquete === undefined ||
        personas === undefined || fecha === undefined
    ) {
        return 'Todos los campos son obligatorios.';
    }

    if (
        String(cliente).trim() === '' ||
        String(area).trim() === '' ||
        String(paquete).trim() === '' ||
        String(fecha).trim() === ''
    ) {
        return 'Ningún campo de texto puede estar vacío ni contener solo espacios.';
    }

    const numPersonas = Number(personas);
    if (!Number.isInteger(numPersonas) || numPersonas <= 0) {
        return 'La cantidad de personas debe ser un número entero mayor a cero.';
    }

    if (fecha < hoy) {
        return 'La fecha de reservación no puede ser anterior al día de hoy.';
    }

    return null;
}

// 1. GET /reservaciones - Consultar todas
app.get('/reservaciones', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM reservaciones ORDER BY id DESC');
        res.status(200).json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al consultar las reservaciones.' });
    }
});

// 2. GET /reservaciones/:id - Consultar una por ID
app.get('/reservaciones/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await pool.query('SELECT * FROM reservaciones WHERE id = ?', [id]);

        if (rows.length === 0) {
            return res.status(404).json({ mensaje: 'Reservación no encontrada.' });
        }

        res.status(200).json(rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al buscar la reservación.' });
    }
});

// 3. POST /reservaciones - Registrar
app.post('/reservaciones', async (req, res) => {
    try {
        const errorValidacion = validarReservacion(req.body);
        if (errorValidacion) {
            return res.status(400).json({ mensaje: errorValidacion });
        }

        const cliente = req.body.cliente.trim();
        const area = req.body.area.trim();
        const paquete = req.body.paquete.trim();
        const personas = Number(req.body.personas);
        const fecha = req.body.fecha;

        const [result] = await pool.query(
            'INSERT INTO reservaciones (cliente, area, paquete, personas, fecha) VALUES (?, ?, ?, ?, ?)',
            [cliente, area, paquete, personas, fecha]
        );

        res.status(201).json({
            mensaje: 'Reservación registrada correctamente.',
            id: result.insertId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al registrar la reservación.' });
    }
});

// 4. PUT /reservaciones/:id - Actualizar
app.put('/reservaciones/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const errorValidacion = validarReservacion(req.body);
        if (errorValidacion) {
            return res.status(400).json({ mensaje: errorValidacion });
        }

        const cliente = req.body.cliente.trim();
        const area = req.body.area.trim();
        const paquete = req.body.paquete.trim();
        const personas = Number(req.body.personas);
        const fecha = req.body.fecha;

        const [result] = await pool.query(
            'UPDATE reservaciones SET cliente = ?, area = ?, paquete = ?, personas = ?, fecha = ? WHERE id = ?',
            [cliente, area, paquete, personas, fecha, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Reservación no encontrada para actualizar.' });
        }

        res.status(200).json({ mensaje: 'Reservación actualizada correctamente.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al actualizar la reservación.' });
    }
});

// 5. DELETE /reservaciones/:id - Eliminar
app.delete('/reservaciones/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await pool.query('DELETE FROM reservaciones WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ mensaje: 'Reservación no encontrada para eliminar.' });
        }

        res.status(200).json({ mensaje: 'Reservación eliminada correctamente.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al eliminar la reservación.' });
    }
});

// 6. POST /contacto - Guardar mensaje del formulario de contacto
app.post('/contacto', async (req, res) => {
    try {
        const { nombre, correo, telefono, motivo, personas, fecha, mensaje } = req.body;

        if (!nombre || !correo || !mensaje || String(nombre).trim() === '' || String(correo).trim() === '' || String(mensaje).trim() === '') {
            return res.status(400).json({ mensaje: 'Nombre, correo y mensaje son obligatorios.' });
        }

        const [result] = await pool.query(
            'INSERT INTO contactos (nombre, correo, telefono, motivo, personas, fecha, mensaje) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
                String(nombre).trim(),
                String(correo).trim(),
                telefono ? String(telefono).trim() : null,
                motivo ? String(motivo).trim() : null,
                personas ? Number(personas) : null,
                fecha && String(fecha).trim() !== '' ? fecha : null,
                String(mensaje).trim()
            ]
        );

        res.status(201).json({
            mensaje: '¡Gracias! Tu mensaje fue enviado correctamente.',
            id: result.insertId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al enviar el mensaje de contacto.' });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});