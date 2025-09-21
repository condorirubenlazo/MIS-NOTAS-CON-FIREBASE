import { initializeApp } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-app.js";
import { getFirestore, collection, getDocs, doc, setDoc, updateDoc, deleteDoc, getDoc } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDYpnE63TvMIcpENUBt2gRFgoWRdWwPXpA",
  authDomain: "registro-de-notas-ruben.firebaseapp.com",
  projectId: "registro-de-notas-ruben",
  storageBucket: "registro-de-notas-ruben.appspot.com",
  messagingSenderId: "274662478422",
  appId: "1:274662478422:web:16735c7fb12233150fa1f7"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const formEstudiante = document.getElementById('formEstudiante');
const cuerpoTabla = document.getElementById('cuerpoTabla');
const btnBuscarNotas = document.getElementById('btnBuscarNotas');
const inputIdBusqueda = document.getElementById('estudianteIDBusqueda');
const divResultado = document.getElementById('resultadoEstudiante');
const btnVistaDocente = document.getElementById('btnVistaDocente');
const btnVistaEstudiante = document.getElementById('btnVistaEstudiante');

let miGrafico = null;
const estudiantesCollectionRef = collection(db, 'estudiantes');

async function renderizarTabla() {
    cuerpoTabla.innerHTML = '<tr><td colspan="7">Cargando...</td></tr>';
    try {
        const querySnapshot = await getDocs(estudiantesCollectionRef);
        cuerpoTabla.innerHTML = '';
        querySnapshot.forEach((doc) => {
            const est = doc.data();
            const id = doc.id;
            const fila = document.createElement('tr');
            fila.dataset.id = id;
            fila.innerHTML = `<td><input type="text" class="dato-nombre" value="${est.nombre}"></td><td>${id}</td><td><input type="number" class="nota-deberes" value="${est.notas.deberes || ''}" min="0" max="10" step="0.1"></td><td><input type="number" class="nota-tareas" value="${est.notas.tareas || ''}" min="0" max="10" step="0.1"></td><td><input type="number" class="nota-trabajos" value="${est.notas.trabajos || ''}" min="0" max="10" step="0.1"></td><td><input type="number" class="nota-trimestral" value="${est.notas.trimestral || ''}" min="0" max="10" step="0.1"></td><td><button class="btn-guardar-fila">Guardar</button><button class="btn-eliminar">Eliminar</button></td>`;
            cuerpoTabla.appendChild(fila);
        });
    } catch (error) {
        console.error("Error al obtener los datos: ", error);
        cuerpoTabla.innerHTML = '<tr><td colspan="7">Error al cargar los datos.</td></tr>';
    }
}

formEstudiante.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = document.getElementById('nombreEstudiante').value.trim();
    const id = document.getElementById('idEstudiante').value.trim();
    if (!nombre || !id) return alert('Nombre e ID son requeridos.');
    try {
        const docRef = doc(db, 'estudiantes', id);
        await setDoc(docRef, { nombre: nombre, notas: { deberes: "", tareas: "", trabajos: "", trimestral: "" } });
        formEstudiante.reset();
        renderizarTabla();
    } catch (error) {
        console.error("Error al añadir estudiante: ", error);
        alert("Error al añadir estudiante.");
    }
});

cuerpoTabla.addEventListener('click', async (e) => {
    const fila = e.target.closest('tr');
    if (!fila) return;
    const id = fila.dataset.id;
    const docRef = doc(db, 'estudiantes', id);
    if (e.target.classList.contains('btn-guardar-fila')) {
        const nombre = fila.querySelector('.dato-nombre').value;
        const notas = { deberes: fila.querySelector('.nota-deberes').value, tareas: fila.querySelector('.nota-tareas').value, trabajos: fila.querySelector('.nota-trabajos').value, trimestral: fila.querySelector('.nota-trimestral').value, };
        try {
            await updateDoc(docRef, { nombre, notas });
            alert(`Datos de ${nombre} actualizados.`);
        } catch (error) { console.error("Error al actualizar: ", error); alert("No se pudo actualizar."); }
    }
    if (e.target.classList.contains('btn-eliminar')) {
        if (confirm(`¿Seguro que quieres eliminar al estudiante (ID: ${id})?`)) {
            try { await deleteDoc(docRef); renderizarTabla(); } catch (error) { console.error("Error al eliminar: ", error); alert("No se pudo eliminar."); }
        }
    }
});

btnBuscarNotas.addEventListener('click', async () => {
    const idBuscado = inputIdBusqueda.value.trim();
    if (idBuscado === "") return alert('Por favor, escribe tu número de carnet.');
    try {
        const docRef = doc(db, 'estudiantes', idBuscado);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const estudianteEncontrado = docSnap.data();
            mostrarNotasEstudiante(estudianteEncontrado);
        } else {
            divResultado.innerHTML = `<p style="color: red; font-weight: bold;">No se encontraron calificaciones para el ID proporcionado.</p>`;
            if (miGrafico) miGrafico.destroy();
        }
    } catch (error) { console.error("Error al buscar estudiante: ", error); alert("Ocurrió un error al buscar las notas."); }
});

function mostrarNotasEstudiante(estudiante) {
    divResultado.innerHTML = `<h3>Hola, ${estudiante.nombre}</h3><p>Aquí está el resumen de tus calificaciones:</p><ul><li><strong>Deberes:</strong> ${estudiante.notas.deberes || 'N/A'}</li><li><strong>Tareas:</strong> ${estudiante.notas.tareas || 'N/A'}</li><li><strong>Trabajos:</strong> ${estudiante.notas.trabajos || 'N/A'}</li><li style="font-weight: bold;"><strong>Nota Trimestral:</strong> ${estudiante.notas.trimestral || 'N/A'}</li></ul><canvas id="graficoNotas"></canvas>`;
    const ctx = document.getElementById('graficoNotas').getContext('2d');
    const etiquetas = ['Deberes', 'Tareas', 'Trabajos', 'Trimestral'];
    const datosNotas = [parseFloat(estudiante.notas.deberes) || 0, parseFloat(estudiante.notas.tareas) || 0, parseFloat(estudiante.notas.trabajos) || 0, parseFloat(estudiante.notas.trimestral) || 0];
    if (miGrafico) miGrafico.destroy();
    miGrafico = new Chart(ctx, { type: 'bar', data: { labels: etiquetas, datasets: [{ label: 'Calificaciones', data: datosNotas, backgroundColor: ['rgba(255, 99, 132, 0.5)', 'rgba(54, 162, 235, 0.5)', 'rgba(255, 206, 86, 0.5)', 'rgba(75, 192, 192, 0.5)'], borderColor: ['rgba(255, 99, 132, 1)', 'rgba(54, 162, 235, 1)', 'rgba(255, 206, 86, 1)', 'rgba(75, 192, 192, 1)'], borderWidth: 1 }] }, options: { scales: { y: { beginAtZero: true, max: 10 } }, responsive: true, plugins: { legend: { display: false }, title: { display: true, text: 'Rendimiento Académico' } } } });
}

function cambiarVista(vistaId) {
    if (vistaId === 'vistaDocente') {
        const usuario = prompt("Por favor, ingresa tu usuario:");
        if (usuario === null) return;
        const contrasena = prompt("Por favor, ingresa tu contraseña:");
        if (contrasena === null) return;
        if (usuario.toLowerCase() !== 'admin' || contrasena !== '1234') {
            return alert("Usuario o contraseña incorrectos. Acceso denegado.");
        }
    }
    document.querySelectorAll('.vista').forEach(vista => vista.classList.remove('vista-activa'));
    document.getElementById(vistaId).classList.add('vista-activa');
    if (vistaId === 'vistaDocente') {
        renderizarTabla();
    }
}

btnVistaDocente.addEventListener('click', () => cambiarVista('vistaDocente'));
btnVistaEstudiante.addEventListener('click', () => cambiarVista('vistaEstudiante'));

renderizarTabla();