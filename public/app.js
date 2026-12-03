const formReservacion = document.getElementById('form-reservacion');
const tablaReservaciones = document.getElementById('tabla-reservaciones');
const mensajeDiv = document.getElementById('mensaje');

document.addEventListener('DOMContentLoaded', consultarReservaciones);

formReservacion.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('reservacion-id').value;

    if (id) {
        await actualizarReservacion();
    } else {
        await guardarReservacion();
    }
});

function obtenerYValidarDatos() {
    const cliente = document.getElementById('cliente').value;
    const area = document.getElementById('area').value;
    const paquete = document.getElementById('paquete').value;
    const personasRaw = document.getElementById('personas').value;
    const fecha = document.getElementById('fecha').value;
    const hoy = new Date().toISOString().split('T')[0];

    if (
        cliente.trim() === '' ||
        area.trim() === '' ||
        paquete.trim() === '' ||
        personasRaw.trim() === '' ||
        fecha.trim() === ''
    ) {
        mostrarMensaje('Todos los campos son obligatorios y no pueden contener solo espacios.', 'error');
        return null;
    }

    const personas = Number(personasRaw);
    if (!Number.isInteger(personas) || personas <= 0) {
        mostrarMensaje('La cantidad de personas debe ser un número entero mayor a cero.', 'error');
        return null;
    }

    if (fecha < hoy) {
        mostrarMensaje('La fecha de visita no puede ser anterior al día de hoy.', 'error');
        return null;
    }

    return {
        cliente: cliente.trim(),
        area: area.trim(),
        paquete: paquete.trim(),
        personas,
        fecha
    };
}

// 1. Consultar todas las reservaciones (GET /reservaciones)
async function consultarReservaciones() {
    try {
        const respuesta = await fetch('/reservaciones');
        const datos = await respuesta.json();

        if (!respuesta.ok) {
            mostrarMensaje(datos.mensaje || 'Error al consultar reservaciones.', 'error');
            return;
        }

        renderizarTabla(datos);
    } catch (error) {
        mostrarMensaje('Error de conexión con el servidor.', 'error');
    }
}

// Buscar por ID (GET /reservaciones/:id)
async function buscarPorId() {
    const id = document.getElementById('buscar-id').value.trim();
    if (!id || Number(id) <= 0) {
        mostrarMensaje('Ingresa un ID válido para buscar.', 'error');
        return;
    }

    try {
        const respuesta = await fetch(`/reservaciones/${id}`);
        const datos = await respuesta.json();

        if (!respuesta.ok) {
            mostrarMensaje(datos.mensaje || 'Reservación no encontrada.', 'error');
            renderizarTabla([]);
            return;
        }

        renderizarTabla([datos]);
        mostrarMensaje(`Mostrando reservación con ID ${id}.`, 'exito');
    } catch (error) {
        mostrarMensaje('Error al buscar la reservación.', 'error');
    }
}

// 2. Registrar reservación (POST /reservaciones)
async function guardarReservacion() {
    const reservacion = obtenerYValidarDatos();
    if (!reservacion) return;

    try {
        const respuesta = await fetch('/reservaciones', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(reservacion)
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            mostrarMensaje(datos.mensaje || 'Error al registrar.', 'error');
            return;
        }

        mostrarMensaje(datos.mensaje, 'exito');
        limpiarFormulario();
        consultarReservaciones();
    } catch (error) {
        mostrarMensaje('Error de red al guardar la reservación.', 'error');
    }
}

// 3. Cargar datos para editar (GET /reservaciones/:id)
async function seleccionarReservacion(id) {
    try {
        const respuesta = await fetch(`/reservaciones/${id}`);
        const resv = await respuesta.json();

        if (!respuesta.ok) {
            mostrarMensaje(resv.mensaje || 'No se pudo cargar la reservación.', 'error');
            return;
        }

        document.getElementById('reservacion-id').value = resv.id;
        document.getElementById('cliente').value = resv.cliente;
        document.getElementById('area').value = resv.area;
        document.getElementById('paquete').value = resv.paquete;
        document.getElementById('personas').value = resv.personas;
        document.getElementById('fecha').value = resv.fecha.split('T')[0];

        document.getElementById('form-titulo').textContent = `Editando Reservación #${resv.id}`;
        document.getElementById('btn-guardar').textContent = 'Actualizar Reservación';
        document.getElementById('btn-cancelar').classList.remove('oculto');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        mostrarMensaje('Error al seleccionar la reservación.', 'error');
    }
}

// 4. Actualizar reservación (PUT /reservaciones/:id)
async function actualizarReservacion() {
    const id = document.getElementById('reservacion-id').value;
    const reservacion = obtenerYValidarDatos();
    if (!reservacion) return;

    try {
        const respuesta = await fetch(`/reservaciones/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(reservacion)
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            mostrarMensaje(datos.mensaje || 'Error al actualizar.', 'error');
            return;
        }

        mostrarMensaje(datos.mensaje, 'exito');
        limpiarFormulario();
        consultarReservaciones();
    } catch (error) {
        mostrarMensaje('Error de red al actualizar la reservación.', 'error');
    }
}

// 5. Eliminar reservación (DELETE /reservaciones/:id)
async function eliminarReservacion(id) {
    const confirmar = confirm(`¿Estás seguro de eliminar la reservación con ID ${id}?`);
    if (!confirmar) return;

    try {
        const respuesta = await fetch(`/reservaciones/${id}`, {
            method: 'DELETE'
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            mostrarMensaje(datos.mensaje || 'Error al eliminar.', 'error');
            return;
        }

        mostrarMensaje(datos.mensaje, 'exito');
        consultarReservaciones();
    } catch (error) {
        mostrarMensaje('Error de red al eliminar la reservación.', 'error');
    }
}

// 6. Limpiar formulario
function limpiarFormulario() {
    formReservacion.reset();
    document.getElementById('reservacion-id').value = '';
    document.getElementById('form-titulo').textContent = 'Nueva Reservación';
    document.getElementById('btn-guardar').textContent = 'Registrar Reservación';
    document.getElementById('btn-cancelar').classList.add('oculto');
}

// 7. Mostrar mensajes
function mostrarMensaje(texto, tipo) {
    mensajeDiv.textContent = texto;
    mensajeDiv.className = `mensaje ${tipo}`;
    mensajeDiv.classList.remove('oculto');

    setTimeout(() => {
        mensajeDiv.classList.add('oculto');
    }, 4000);
}

// Renderizar tabla
function renderizarTabla(lista) {
    tablaReservaciones.innerHTML = '';

    if (lista.length === 0) {
        tablaReservaciones.innerHTML = '<tr><td colspan="7" style="text-align:center;">No hay reservaciones registradas.</td></tr>';
        return;
    }

    lista.forEach(item => {
        const fechaFormateada = item.fecha.split('T')[0];
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td>${item.id}</td>
            <td>${item.cliente}</td>
            <td>${item.area}</td>
            <td>${item.paquete}</td>
            <td>${item.personas}</td>
            <td>${fechaFormateada}</td>
            <td>
                <button class="btn-crud btn-editar" onclick="seleccionarReservacion(${item.id})">Editar</button>
                <button class="btn-crud btn-eliminar" onclick="eliminarReservacion(${item.id})">Eliminar</button>
            </td>
        `;
        tablaReservaciones.appendChild(fila);
    });
}