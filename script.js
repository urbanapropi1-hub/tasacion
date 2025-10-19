// Asegúrate de que jsPDF y autoTable estén disponibles
const { jsPDF } = window.jspdf;

// Mapa de nombres de estado para mostrar en resultados y PDF
const estadoNombres = {
  '0.95': 'Excelente',
  '0.90': 'Muy Bueno',
  '0.85': 'Bueno',
  '0.70': 'Regular',
  '0.50': 'A Refaccionar',
  '0.30': 'En Ruinas',
  '0.0': 'Demolición'
};

// Función para actualizar el factor de estado según el tipo de construcción
function updateFactorEstado(select) {
  const factorEstadoSelect = document.getElementById('factor_estado');
  const tipo = select.value;
  const factoresSugeridos = {
    casa: '0.95', // Excelente
    departamento: '0.90', // Muy Bueno
    local: '0.80', // Bueno
    oficina: '0.85', // Bueno
    otro: '0.70' // Regular
  };
  factorEstadoSelect.value = factoresSugeridos[tipo] || '0.95';
}

// Añadir tooltips dinámicamente
document.querySelectorAll('.input-container').forEach(container => {
  const input = container.querySelector('input, select');
  const tooltip = container.querySelector('.tooltip');
  if (input && tooltip) {
    const tooltipText = input.getAttribute('data-tooltip');
    tooltip.textContent = tooltipText;

    input.addEventListener('mouseover', () => {
      tooltip.style.display = 'block';
    });
    input.addEventListener('mouseout', () => {
      tooltip.style.display = 'none';
    });
    input.addEventListener('focus', () => {
      tooltip.style.display = 'block';
    });
    input.addEventListener('blur', () => {
      tooltip.style.display = 'none';
    });
  }
});

// Procesar formulario
document.getElementById('tasacionForm').addEventListener('submit', function(e) {
  e.preventDefault();

  // Obtener valores del formulario
  const tipoConstruccion = document.getElementById('tipo_construccion').value;
  const antiguedad = parseFloat(document.getElementById('antiguedad').value);
  const superficieCubierta = parseFloat(document.getElementById('superficie_cubierta').value);
  const superficieSemicubierta = parseFloat(document.getElementById('superficie_semicubierta').value);
  const valorNuevoM2 = parseFloat(document.getElementById('valor_nuevo_m2').value);
  const factorEstado = parseFloat(document.getElementById('factor_estado').value);
  const vidaUtil = parseFloat(document.getElementById('vida_util').value); // Fijo en 100
  const valorTerreno = parseFloat(document.getElementById('valor_terreno').value);

  // Validaciones
  if (!tipoConstruccion) {
    alert('Por favor, selecciona un tipo de construcción.');
    return;
  }
  if (isNaN(antiguedad) || antiguedad < 0) {
    alert('Por favor, ingresa una antigüedad válida (número positivo).');
    return;
  }
  if (isNaN(superficieCubierta) || superficieCubierta <= 0) {
    alert('Por favor, ingresa una superficie cubierta válida (mayor a 0).');
    return;
  }
  if (isNaN(superficieSemicubierta) || superficieSemicubierta < 0) {
    alert('Por favor, ingresa una superficie semicubierta válida (0 o mayor).');
    return;
  }
  if (isNaN(valorNuevoM2) || valorNuevoM2 <= 0) {
    alert('Por favor, ingresa un valor nuevo por m² válido (mayor a 0).');
    return;
  }
  if (isNaN(factorEstado)) {
    alert('Por favor, selecciona un estado válido.');
    return;
  }
  if (isNaN(vidaUtil) || vidaUtil !== 100) {
    alert('La vida útil debe ser 100 años.');
    return;
  }
  if (isNaN(valorTerreno) || valorTerreno < 0) {
    alert('Por favor, ingresa un valor de terreno válido (0 o mayor).');
    return;
  }

  // Calcular depreciación anual Ross-Heidecke
  const depreciacionAnual = (100 / vidaUtil) * 2; // 2% con vida útil 100 años
  const depreciacionAcumulada = (depreciacionAnual * antiguedad) / 100;
  const factorDepreciacion = Math.max(0, 1 - depreciacionAcumulada); // No negativo

  // Valor de construcción depreciado
  const superficieTotal = superficieCubierta + (superficieSemicubierta * 0.5); // Semicubierta al 50%
  const valorConstruccionNueva = superficieTotal * valorNuevoM2;
  const valorConstruccionDepreciado = valorConstruccionNueva * factorDepreciacion * factorEstado;

  // Tasación total
  const tasacionTotal = valorConstruccionDepreciado + valorTerreno;

  // Mostrar resultados
  const resultadosDiv = document.getElementById('resultados');
  resultadosDiv.innerHTML = `
    <h2>Resultados de Tasación</h2>
    <p><strong>Tipo de Construcción:</strong> ${tipoConstruccion.charAt(0).toUpperCase() + tipoConstruccion.slice(1)}</p>
    <p><strong>Estado:</strong> ${estadoNombres[factorEstado]}</p>
    <p><strong>Depreciación Anual:</strong> ${depreciacionAnual.toFixed(2)}%</p>
    <p><strong>Depreciación Acumulada:</strong> ${(depreciacionAcumulada * 100).toFixed(2)}%</p>
    <p><strong>Factor de Depreciación:</strong> ${factorDepreciacion.toFixed(4)}</p>
    <p><strong>Superficie Total Efectiva:</strong> ${superficieTotal.toFixed(2)} m²</p>
    <p><strong>Valor Construcción Nueva:</strong> $${valorConstruccionNueva.toLocaleString()}</p>
    <p><strong>Valor Construcción Depreciado:</strong> $${valorConstruccionDepreciado.toLocaleString()}</p>
    <p><strong>Valor Terreno:</strong> $${valorTerreno.toLocaleString()}</p>
    <p><strong>Tasación Total:</strong> $${tasacionTotal.toLocaleString()}</p>
  `;

  // Guardar datos para exportación a PDF
  window.tasacionData = {
    tipoConstruccion,
    estado: estadoNombres[factorEstado],
    factorEstado,
    antiguedad,
    superficieCubierta,
    superficieSemicubierta,
    valorNuevoM2,
    vidaUtil,
    valorTerreno,
    depreciacionAnual,
    depreciacionAcumulada,
    factorDepreciacion,
    superficieTotal,
    valorConstruccionNueva,
    valorConstruccionDepreciado,
    tasacionTotal
  };
});

// Exportar a PDF
document.getElementById('exportPdf').addEventListener('click', function() {
  if (!window.tasacionData) {
    alert('Por favor, calcula la tasación primero.');
    return;
  }

  const doc = new jsPDF();
  doc.setFont("helvetica", "normal");
  doc.setFontSize(14);
  doc.text('Tasación Ross-Heidecke', 10, 10);

  // Crear tabla con autoTable
  doc.autoTable({
    startY: 20,
    head: [['Campo', 'Valor']],
    body: [
      ['Tipo de Construcción', window.tasacionData.tipoConstruccion.charAt(0).toUpperCase() + window.tasacionData.tipoConstruccion.slice(1)],
      ['Estado', window.tasacionData.estado],
      ['Antigüedad', `${window.tasacionData.antiguedad} años`],
      ['Superficie Cubierta', `${window.tasacionData.superficieCubierta.toFixed(2)} m²`],
      ['Superficie Semicubierta', `${window.tasacionData.superficieSemicubierta.toFixed(2)} m²`],
      ['Valor Nuevo por m²', `$${window.tasacionData.valorNuevoM2.toLocaleString()}`],
      ['Factor de Estado', window.tasacionData.factorEstado.toFixed(2)],
      ['Vida Útil Estimada', `${window.tasacionData.vidaUtil} años`],
      ['Valor Terreno', `$${window.tasacionData.valorTerreno.toLocaleString()}`],
      ['Depreciación Anual', `${window.tasacionData.depreciacionAnual.toFixed(2)}%`],
      ['Depreciación Acumulada', `${(window.tasacionData.depreciacionAcumulada * 100).toFixed(2)}%`],
      ['Factor de Depreciación', window.tasacionData.factorDepreciacion.toFixed(4)],
      ['Superficie Total Efectiva', `${window.tasacionData.superficieTotal.toFixed(2)} m²`],
      ['Valor Construcción Nueva', `$${window.tasacionData.valorConstruccionNueva.toLocaleString()}`],
      ['Valor Construcción Depreciado', `$${window.tasacionData.valorConstruccionDepreciado.toLocaleString()}`],
      ['Tasación Total', `$${window.tasacionData.tasacionTotal.toLocaleString()}`]
    ],
    theme: 'striped',
    styles: { fontSize: 10, cellPadding: 2 },
    headStyles: { fillColor: [40, 167, 69] }, // Verde
    margin: { top: 20 }
  });

  doc.save('tasacion-ross-heidecke.pdf');
});

// Actualizar factor de estado al cargar la página
document.addEventListener('DOMContentLoaded', () => {
  updateFactorEstado(document.getElementById('tipo_construccion'));
});