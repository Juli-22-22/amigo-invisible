'use strict';
const app = document.getElementById('app');
const aviso = document.getElementById('aviso');
const CAMPOS = [
  { id: 'edad', t: 'Edad', corto: true, num: true },
  { id: 'ropa_arriba', t: 'Talla de camiseta', corto: true, talla: true, h: 'Ej.: M' },
  { id: 'ropa_abajo', t: 'Talla de pantalón', corto: true, talla: true, h: 'Ej.: 42' },
  { id: 'calzado', t: 'Número de pie', corto: true, talla: true, num: true, h: 'Ej.: 39' },
  { id: 'aficiones', t: 'Aficiones', h: 'Lo que te gusta hacer en tu tiempo libre: cocinar, leer, el fútbol, las plantas…' },
  { id: 'estilo', t: 'Colores y estilo', h: 'Colores que te gustan, si vistes más clásico o deportivo, cómo es tu casa…' },
  { id: 'deseos', t: 'Me gustaría que me regalaran', h: 'Pon varias ideas. Así quien te toque puede elegir y sigue siendo sorpresa.' },
  { id: 'no_quiero', t: 'Ya lo tengo o no lo quiero', h: 'Para que no te regalen algo repetido.', ojo: true },
  { id: 'alergias', t: 'Alergias o cosas que no puedo tomar o usar', h: 'Solo si quieres ponerlo. Sirve por si alguien regala comida o cosmética.', ojo: true },
  { id: 'algo_mas', t: 'Cuéntanos algo más', h: 'Lo que tú quieras.' },
];

// --- utilidades ---
const mem = {};
const guarda = (k, v) => { mem[k] = v; try { v == null ? localStorage.removeItem('ai_' + k) : localStorage.setItem('ai_' + k, v); } catch {} };
const lee = k => { try { return localStorage.getItem('ai_' + k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } };

function el(tag, props = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...hijos.flat().filter(h => h != null && h !== false));
  return e;
}
async function rpc(fn, args) {
  const r = await fetch(`${CONFIG.url}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CONFIG.clave }, body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error('http ' + r.status);
  return r.json();
}
let tAviso;
function avisa(texto) {
  aviso.textContent = texto; aviso.classList.add('on');
  clearTimeout(tAviso); tAviso = setTimeout(() => { aviso.classList.remove('on'); aviso.textContent = ''; }, 3500);
}
function pinta(...n) {
  app.replaceChildren(...n); window.scrollTo(0, 0);
  const h = app.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
const SIN_RED = 'No se ha podido conectar. Mira si tienes internet y prueba otra vez.';
const rellena = p => Object.keys(p.ficha || {}).length > 0;

// --- estado y navegación (el botón «atrás» del móvil funciona) ---
let codigo, token, gente = [], datos = null;
const ir = v => { history.pushState(v, ''); muestra(v); };
const vuelve = () => { history.replaceState({ v: 'inicio' }, ''); muestra({ v: 'inicio' }); };
window.addEventListener('popstate', () => muestra(history.state || { v: 'inicio' }));

async function muestra(s) {
  if (!codigo) return sinEnlace();
  try {
    if (!token) {
      if (!gente.length) {
        const r = await rpc('ai_personas', { p_codigo: codigo });
        if (r.error) { guarda('codigo', null); return sinEnlace(); }
        gente = r.personas;
      }
      const p = s.v === 'pin' && gente.find(x => x.id === s.id);
      return p ? pantallaPin(p) : portada();
    }
    if (!datos || s.v === 'inicio') await carga();
    if (!token) return muestra({ v: 'inicio' });
    if (s.v === 'editar') return editar();
    if (s.v === 'sorteo' && datos.admin) return prepararSorteo();
    const p = s.v === 'ficha' && datos.personas.find(x => x.id === s.id);
    return p ? verFicha(p) : inicio();
  } catch (e) { console.error(e); return fallo(s); }
}
async function carga() {
  const r = await rpc('ai_fichas', { p_token: token });
  if (r.error) return fuera();
  datos = r;
}
function fuera() { token = null; datos = null; gente = []; guarda('token', null); }

// --- pantallas ---
function sinEnlace() {
  pinta(el('div', { class: 'ancho hoja' }, el('h1', {}, 'Falta un trozo del enlace'),
    el('p', {}, 'Abre la web pulsando el enlace completo que te han mandado. Si no te funciona, pídeselo otra vez a quien te lo pasó.')));
}
function fallo(s) {
  pinta(el('div', { class: 'ancho hoja' }, el('h1', {}, 'No se ha podido abrir'), el('p', {}, SIN_RED),
    el('div', { class: 'acciones' }, el('button', { class: 'boton', onclick: () => muestra(s) }, 'Probar otra vez'))));
}
const LAZO = `<svg viewBox="0 0 2400 168" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<path fill="#ffc62e" d="M0 92h2400v30H0zM1185 0h30v168h-30z"/>
<g stroke="#2440a8" stroke-width="4" stroke-linejoin="round"><path fill="#e9a800" d="M1196 110l-52 52 26-2 8 20 34-62zM1204 110l52 52-26-2-8 20-34-62z"/>
<path fill="#ffc62e" d="M1200 106c-34 6-104 4-108-36-3-36 50-46 78-14 14 16 24 34 30 50zM1200 106c34 6 104 4 108-36 3-36-50-46-78-14-14 16-24 34-30 50z"/>
<path fill="#e9a800" d="M1190 98c-22-4-66-6-66-26 0-16 24-18 38-6 12 10 22 20 28 32zM1210 98c22-4 66-6 66-26 0-16-24-18-38-6-12 10-22 20-28 32z"/>
<rect fill="#ffc62e" x="1182" y="86" width="36" height="38" rx="9"/></g></svg>`;
function portada() {
  const lazo = el('div', { class: 'lazo' }); lazo.innerHTML = LAZO; // dibujo fijo, sin datos de nadie
  pinta(el('div', { class: 'regalo' }, lazo, el('div', { class: 'ancho' },
    el('div', { class: 'texto' }, el('h1', {}, '¿Quién eres?'), el('p', {}, 'Pulsa tu nombre para entrar.')),
    el('ul', { class: 'nombres' }, gente.map(p => el('li', {},
      el('button', { class: 'etiqueta', onclick: () => ir({ v: 'pin', id: p.id }) }, p.nombre)))))));
}
function pantallaPin(p) {
  const nuevo = !p.tiene_pin;
  const error = el('p', { class: 'error', role: 'alert' });
  const pin = el('input', { id: 'pin', class: 'pin', type: nuevo ? 'text' : 'password', inputmode: 'numeric', maxlength: 4, autocomplete: 'off', required: true });
  pin.addEventListener('input', () => { pin.value = pin.value.replace(/\D/g, ''); error.textContent = ''; });
  const boton = el('button', { class: 'boton', type: 'submit' }, 'Entrar');
  const form = el('form', { novalidate: true, onsubmit: async ev => {
    ev.preventDefault();
    if (pin.value.length !== 4) { error.textContent = 'El PIN tiene que tener cuatro números.'; pin.focus(); return; }
    boton.disabled = true; boton.textContent = 'Entrando…';
    try {
      const r = await rpc('ai_entrar', { p_codigo: codigo, p_persona: p.id, p_pin: pin.value, p_crear: nuevo });
      if (r.token) {
        token = r.token; guarda('token', token); await carga();
        if (nuevo && !rellena(yo())) { history.replaceState({ v: 'inicio' }, ''); return ir({ v: 'editar' }); }
        return vuelve();
      }
      if (r.error === 'ya_tiene_pin' || r.error === 'sin_pin') { gente = []; return muestra({ v: 'pin', id: p.id }); }
      error.textContent = r.error === 'pin' ? `Ese PIN no es. ${r.quedan === 1 ? 'Te queda 1 intento.' : `Te quedan ${r.quedan} intentos.`}`
        : r.error === 'bloqueado' ? `Demasiados intentos. Espera ${r.minutos} ${r.minutos === 1 ? 'minuto' : 'minutos'} y prueba otra vez.`
        : 'No se ha podido entrar. Vuelve a abrir el enlace que te mandaron.';
      pin.value = ''; pin.focus();
    } catch (e) { console.error(e); error.textContent = SIN_RED; }
    boton.disabled = false; boton.textContent = 'Entrar';
  } },
    el('div', { class: 'campo' }, el('label', { for: 'pin' }, nuevo ? 'Tu PIN nuevo' : 'Tu PIN'), pin),
    !nuevo && el('label', { class: 'ver' }, el('input', { type: 'checkbox', onchange: e => { pin.type = e.target.checked ? 'text' : 'password'; } }), 'Ver los números'),
    error,
    el('div', { class: 'acciones' }, boton, el('button', { class: 'boton claro', type: 'button', onclick: () => history.back() }, `No soy ${p.nombre}`)));
  pinta(el('div', { class: 'ancho hoja' }, el('h1', {}, `Hola, ${p.nombre}`),
    el('p', {}, nuevo ? 'Es la primera vez que entras. Elige cuatro números que recuerdes y apúntatelos: te los pediremos cuando vuelvas a entrar.' : 'Escribe tus cuatro números.'),
    form, !nuevo && el('div', { class: 'pie' }, el('p', {}, '¿No te acuerdas? Díselo a Julián y te lo borra para que elijas otro. Tu ficha no se pierde.'))));
  pin.focus();
}
const yo = () => datos.personas.find(p => p.id === datos.yo);
const barra = atras => el('header', { class: 'barra' }, el('div', { class: 'ancho' },
  atras ? el('button', { onclick: atras }, 'Volver') : el('strong', {}, 'Amigo invisible'),
  atras ? el('strong', {}, 'Amigo invisible') : el('button', { onclick: salir }, 'Salir')));
async function salir() {
  const t = token; fuera(); rpc('ai_salir', { p_token: t }).catch(() => {}); vuelve();
}
function inicio() {
  const mia = yo(), llena = rellena(mia);
  const otros = datos.personas.filter(p => p.id !== datos.yo);
  pinta(barra(), el('div', { class: 'ancho hoja' }, el('h1', {}, `Hola, ${mia.nombre}`),
    el('section', { class: 'mia' }, el('h2', {}, llena ? 'Tu ficha está rellena' : 'Tu ficha está vacía'),
      el('p', {}, llena ? 'Puedes cambiarla cuando quieras.' : 'Rellénala para que sepan qué regalarte.'),
      el('button', { class: 'boton amarillo', onclick: () => ir({ v: 'editar' }) }, llena ? 'Ver o cambiar mi ficha' : 'Rellenar mi ficha')),
    datos.sorteo && tarjetaSorteo(),
    el('h2', {}, 'Los demás'), el('p', {}, 'Pulsa un nombre para ver qué le gusta.'),
    el('ul', { class: 'lista' }, otros.map(p => el('li', {}, el('button', { onclick: () => ir({ v: 'ficha', id: p.id }) },
      el('b', {}, p.nombre), el('span', { class: 'estado' + (rellena(p) ? ' lleno' : '') }, rellena(p) ? 'Ver ficha' : 'Sin rellenar'))))),
    datos.admin && el('div', { class: 'pie' }, el('h2', {}, 'El sorteo'),
      el('p', {}, datos.sorteo ? `Hecho el ${fecha(datos.sorteo)}. Esto solo lo ves tú.` : 'Todavía no se ha hecho. Esto solo lo ves tú.'),
      el('button', { class: 'boton claro', onclick: () => ir({ v: 'sorteo' }) }, datos.sorteo ? 'Repetir el sorteo' : 'Preparar el sorteo'))));
}
const fecha = f => new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
function tarjetaSorteo() {
  const p = datos.personas.find(x => x.id === datos.me_toca);
  if (!p) return el('section', { class: 'toca' }, el('h2', {}, 'El sorteo ya está hecho'), el('p', {}, 'Esta vez no participas.'));
  const caja = el('section', { class: 'toca' });
  const tapado = () => caja.replaceChildren(el('h2', {}, 'El sorteo ya está hecho'), el('p', {}, 'Mira a quién le regalas cuando no haya nadie delante.'),
    el('button', { class: 'boton', onclick: () => {
      caja.replaceChildren(el('h2', { tabindex: '-1' }, 'Le regalas a'), el('p', { class: 'nombre-toca' }, p.nombre),
        el('div', { class: 'acciones' }, el('button', { class: 'boton', onclick: () => ir({ v: 'ficha', id: p.id }) }, 'Ver su ficha'),
          el('button', { class: 'boton claro', onclick: tapado }, 'Ocultar')));
      caja.firstChild.focus();
    } }, 'Ver a quién le regalo'));
  tapado(); return caja;
}
function prepararSorteo() {
  const repetir = !!datos.sorteo;
  const casillas = datos.personas.map(p => el('input', { type: 'checkbox', value: p.id, checked: !repetir || p.participa }));
  const error = el('p', { class: 'error', role: 'alert' });
  const caja = el('div', { class: 'acciones' });
  const ids = () => casillas.filter(c => c.checked).map(c => +c.value);
  const normal = () => caja.replaceChildren(el('button', { class: 'boton', onclick: () => {
    if (ids().length < 3) { error.textContent = 'Tienen que participar tres personas como mínimo.'; return; }
    pregunta();
  } }, `Hacer el sorteo con ${ids().length} personas`));
  const pregunta = () => {
    const si = el('button', { class: 'boton', onclick: async () => {
      si.disabled = true; si.textContent = 'Sorteando…';
      try {
        const r = await rpc('ai_sortear', { p_token: token, p_participantes: ids() });
        if (r.error) throw new Error(r.error);
        avisa('Sorteo hecho'); return history.back();
      } catch (e) { console.error(e); normal(); error.textContent = 'No se ha podido hacer el sorteo. ' + SIN_RED; }
    } }, repetir ? 'Sí, repetirlo' : 'Sí, hacer el sorteo');
    caja.replaceChildren(el('p', { class: 'pregunta' }, repetir ? 'El sorteo anterior se borra y a todos les tocará otra persona. ¿Lo repito?' : `Van a participar ${ids().length} personas. ¿Lo hago ya?`),
      si, el('button', { class: 'boton claro', onclick: normal }, 'Todavía no'));
    si.focus();
  };
  casillas.forEach(c => c.addEventListener('change', () => { error.textContent = ''; normal(); }));
  normal();
  pinta(barra(() => history.back()), el('div', { class: 'ancho hoja' }, el('h1', {}, repetir ? 'Repetir el sorteo' : 'Hacer el sorteo'),
    el('p', {}, 'Quita la marca a quien no participe. Cada uno verá solo a quién le regala él, y tú también verás solo el tuyo.'),
    el('div', { class: 'casillas' }, datos.personas.map((p, i) => el('label', { class: 'ver' }, casillas[i], el('span', {}, p.nombre), !rellena(p) && el('span', { class: 'estado' }, 'Sin rellenar')))),
    error, caja));
}
function verFicha(p) {
  const f = p.ficha || {};
  pinta(barra(() => history.back()), el('div', { class: 'ancho hoja' }, el('h1', {}, p.nombre),
    rellena(p) ? el('dl', { class: 'ficha' }, CAMPOS.filter(c => f[c.id]).map(c => el('div', { class: c.ojo ? 'ojo' : null }, el('dt', {}, c.t), el('dd', {}, f[c.id]))))
      : el('p', { class: 'vacia' }, `${p.nombre} todavía no ha rellenado su ficha. Recuérdaselo cuando hables con esa persona.`),
    datos.admin && p.tiene_pin && p.id !== datos.yo && borrarPin(p)));
}
function borrarPin(p) {
  const caja = el('div', { class: 'pie' });
  const pregunta = () => caja.replaceChildren(el('p', {}, `¿Borrar el PIN de ${p.nombre}? La próxima vez que entre elegirá uno nuevo. Su ficha no se toca.`),
    el('div', { class: 'acciones' }, el('button', { class: 'boton', onclick: async ev => {
      ev.target.disabled = true;
      try { const r = await rpc('ai_borrar_pin', { p_token: token, p_persona: p.id });
        if (r.error) throw new Error(r.error);
        p.tiene_pin = false; caja.remove(); avisa('PIN borrado');
      } catch (e) { console.error(e); avisa(SIN_RED); ev.target.disabled = false; }
    } }, 'Sí, borrar el PIN'), el('button', { class: 'boton claro', onclick: normal }, 'No')));
  const normal = () => caja.replaceChildren(el('p', {}, 'Esto solo lo ves tú.'), el('button', { class: 'boton claro', onclick: pregunta }, `${p.nombre} ha olvidado su PIN`));
  normal(); return caja;
}
function editar() {
  const mia = yo(), clave = 'borrador_' + mia.id;
  let borrador = null; try { borrador = JSON.parse(lee(clave)); } catch {}
  const f = borrador || mia.ficha || {};
  const entrada = c => el(c.corto ? 'input' : 'textarea', { id: c.id, name: c.id, type: c.corto ? 'text' : null, inputmode: c.num ? 'numeric' : null,
    maxlength: c.corto ? 30 : 1500, rows: c.corto ? null : 3, autocomplete: 'off', 'aria-describedby': c.h ? 'h_' + c.id : null });
  const campo = c => el('div', { class: c.talla ? 'campo-t' : 'campo' }, el('label', { for: c.id }, c.t), c.h && el('p', { class: 'ayuda', id: 'h_' + c.id }, c.h), entrada(c));
  const error = el('p', { class: 'error', role: 'alert' });
  const boton = el('button', { class: 'boton', type: 'submit' }, 'Guardar mi ficha');
  const lo = () => Object.fromEntries(CAMPOS.map(c => [c.id, form.elements[c.id].value.trim()]).filter(x => x[1]));
  const form = el('form', { novalidate: true, oninput: () => guarda(clave, JSON.stringify(lo())), onsubmit: async ev => {
    ev.preventDefault(); boton.disabled = true; boton.textContent = 'Guardando…'; error.textContent = '';
    const ficha = lo();
    try {
      const r = await rpc('ai_guardar', { p_token: token, p_ficha: ficha });
      if (r.error === 'sesion') { fuera(); avisa('Vuelve a entrar con tu PIN. Lo que has escrito no se pierde.'); return vuelve(); }
      if (r.error) throw new Error(r.error);
      guarda(clave, null); mia.ficha = ficha; avisa('Ficha guardada'); return history.back();
    } catch (e) { console.error(e); error.textContent = 'No se ha podido guardar. Lo que has escrito sigue aquí: mira si tienes internet y prueba otra vez.'; }
    boton.disabled = false; boton.textContent = 'Guardar mi ficha';
  } },
    campo(CAMPOS[0]), el('div', { class: 'tallas' }, CAMPOS.filter(c => c.talla).map(campo)), CAMPOS.slice(4).map(campo),
    el('div', { class: 'guardar' }, error, boton));
  for (const c of CAMPOS) form.elements[c.id].value = f[c.id] || '';
  pinta(barra(() => history.back()), el('div', { class: 'ancho hoja' }, el('h1', {}, 'Tu ficha'),
    el('p', {}, 'Rellena lo que quieras y deja en blanco lo que no. Lo verá toda la familia que entre en la web.'), form));
}

// --- arranque: la clave de la familia viaja en el enlace, detrás de la almohadilla ---
history.scrollRestoration = 'manual';
codigo = (location.hash.match(/familia=([a-z0-9]+)/i) || [])[1] || lee('codigo');
if (codigo) guarda('codigo', codigo);
token = lee('token');
muestra(history.state || { v: 'inicio' });
