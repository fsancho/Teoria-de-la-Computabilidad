/**
 * Turing.js — las máquinas de Turing del capítulo «Máquinas de Turing»: escribirlas como una lista de quíntuplas,
 * ejecutarlas paso a paso, ver su computación y traducir a máquina cualquier programa de GOTO.
 *
 *     cargar("Turing.js")                         // (carga también Goto.js)
 *     const masUno = turing`
 *         q0 B 1 L q1
 *     `
 *     masUno(3)                                   // 4: el número de 1 que quedan en la cinta
 *     traza(masUno, 3)                            // la computación, configuración a configuración
 *     mostrar(maquinaDe(goto`Y <- X + 1`))       // la máquina que hace lo mismo que un programa de GOTO
 *
 * UNA MÁQUINA es una lista de QUÍNTUPLAS, una por línea: «q s s' M q'», que se lee «en el estado q, si se lee s,
 * escribir s', moverse a la izquierda (M = L) o a la derecha (M = R) y pasar al estado q'». Los estados son palabras
 * (q0, q1, buscar…); los símbolos, un carácter cada uno, y B es el blanco. El estado inicial es el de la primera
 * quíntupla (q0 si no hay ninguna). No puede haber dos quíntuplas con el mismo estado y el mismo símbolo (la máquina
 * es determinista), y la máquina PARA cuando no hay ninguna para el estado y el símbolo que lee. Lo que sigue a «#»
 * en una línea es un comentario.
 *
 * LA FUNCIÓN QUE CALCULA, como en el capítulo: con las entradas x1, …, xn, la cinta empieza siendo
 * B 1^x1 B 1^x2 B … B 1^xn (y blancos en todo lo demás), con la cabeza en el primer B y la máquina en su estado
 * inicial; si para, el resultado es el número de 1 que hay en la cinta. Llamar a la máquina, M(x1, …, xn), lo
 * calcula; si no para en limiteDePasos() pasos (el límite de Goto.js), lo dice con un error, como los programas.
 *
 * Las funciones mostrar, traza, computacion y longitud valen para las máquinas y para los programas de GOTO: con un
 * programa, hacen lo de Goto.js.
 */

// Goto.js: la librería de GOTO (en la página, con cargar; en Node, con require). Sus funciones se guardan aquí antes de
// que esta librería ponga, con el mismo nombre, las que sirven para las máquinas y para los programas.
var _TG = (function () {
    if (typeof goto !== 'function' && typeof cargar === 'function') { cargar('Goto.js'); }
    if (typeof goto === 'function') {
        return {goto: goto, mostrar: mostrar, longitud: longitud, expandir: expandir, limiteDePasos: limiteDePasos,
                computacion: computacion, traza: traza};
    }
    return require('./Goto.js');
})();

// ── Las máquinas ─────────────────────────────────────────────────────────────────────────────────────────────────

var _T_BLANCO = 'B';

function _TesMaquina(M) { return typeof M === 'function' && M.esMaquinaDeTuring === true; }
function _TcomprobarMaquina(M, quien) {
    if (!_TesMaquina(M)) { throw new TypeError(quien + ': hace falta una máquina de Turing (de turing`…`)'); }
}

// La máquina, a partir de sus quíntuplas [{q, s, escribe, mueve: 'L' | 'R', a}] (en orden) y su estado inicial.
// Por dentro, cada estado y cada símbolo tienen un número (el blanco, 0; el 1, 1), y las quíntuplas van en tres
// tablas indexadas por estado · nº de símbolos + símbolo (−1 en «siguiente»: no hay quíntupla, la máquina para).
function _Tconstruir(quintuplas, inicial) {
    var estados = [inicial], simbolos = [_T_BLANCO, '1'];
    function estado(q) { var k = estados.indexOf(q); if (k < 0) { estados.push(q); k = estados.length - 1; } return k; }
    function simbolo(s) { var k = simbolos.indexOf(s); if (k < 0) { simbolos.push(s); k = simbolos.length - 1; } return k; }
    var vistas = {};
    quintuplas.forEach(function (t) {
        var clave = t.q + ' ' + t.s;
        if (vistas[clave]) {
            throw new SyntaxError('turing: dos quíntuplas para el estado ' + t.q + ' con el símbolo ' + t.s +
                                  ' (la máquina tiene que ser determinista)');
        }
        vistas[clave] = true;
        estado(t.q); estado(t.a); simbolo(t.s); simbolo(t.escribe);
    });
    var nq = estados.length, ns = simbolos.length;
    var escribe = new Int32Array(nq * ns), mueve = new Int8Array(nq * ns), siguiente = new Int32Array(nq * ns).fill(-1);
    quintuplas.forEach(function (t) {
        var k = estados.indexOf(t.q) * ns + simbolos.indexOf(t.s);
        escribe[k] = simbolos.indexOf(t.escribe);
        mueve[k] = t.mueve === 'L' ? -1 : 1;
        siguiente[k] = estados.indexOf(t.a);
    });
    var M = function () { return _Tcalcular(M, Array.prototype.slice.call(arguments)); };
    M.esMaquinaDeTuring = true;
    M.quintuplas = quintuplas.map(function (t) { return Object.freeze(Object.assign({}, t)); });
    M.estados = estados;
    M.simbolos = simbolos;
    M.inicial = inicial;
    M._tablas = {escribe: escribe, mueve: mueve, siguiente: siguiente, ns: ns};
    M.toString = function () { return _TtextoMaquina(M); };
    Object.freeze(M.quintuplas); Object.freeze(M.estados); Object.freeze(M.simbolos);
    return M;
}

/**
 * Una máquina de Turing, escrita entre comillas invertidas: una quíntupla por línea, «q s s' M q'» (en el estado q,
 * si lee s, escribe s', se mueve a la izquierda, L, o a la derecha, R, y pasa al estado q'). El estado inicial es el
 * de la primera quíntupla; B es el blanco; lo que sigue a «#» es un comentario. La máquina es también la función que
 * calcula: M(x1, …, xn) es el número de 1 que quedan en la cinta al parar.
 * @param {TemplateStringsArray} partes - el texto de la máquina
 * @returns {Function} la máquina
 */
function turing(partes) {
    var texto = typeof partes === 'string' ? partes : String.raw.apply(null, arguments);
    var quintuplas = [];
    texto.split('\n').forEach(function (linea, n) {
        var l = linea.replace(/#.*$/, '').trim();
        if (l === '') { return; }
        var t = l.split(/\s+/);
        var donde = ' (línea ' + (n + 1) + ': «' + linea.trim() + '»)';
        if (t.length !== 5) {
            throw new SyntaxError('turing: cada quíntupla tiene cinco partes, «estado símbolo escribe movimiento estado»' + donde);
        }
        if (t[1].length !== 1 || t[2].length !== 1) {
            throw new SyntaxError('turing: los símbolos son de un carácter' + donde);
        }
        if (t[3] !== 'L' && t[3] !== 'R') {
            throw new SyntaxError('turing: el movimiento es L (a la izquierda) o R (a la derecha)' + donde);
        }
        quintuplas.push({q: t[0], s: t[1], escribe: t[2], mueve: t[3], a: t[4]});
    });
    return _Tconstruir(quintuplas, quintuplas.length ? quintuplas[0].q : 'q0');
}

function _TtextoMaquina(M) {
    if (M.quintuplas.length === 0) { return '(ninguna quíntupla: para nada más empezar)'; }
    var w = [0, 0];
    M.quintuplas.forEach(function (t) { w[0] = Math.max(w[0], t.q.length); w[1] = Math.max(w[1], t.a.length); });
    return M.quintuplas.map(function (t, i) {
        return String(i + 1).padStart(String(M.quintuplas.length).length) + '  ' + t.q.padEnd(w[0]) + ' ' + t.s + ' ' +
               t.escribe + ' ' + t.mueve + ' ' + t.a;
    }).join('\n');
}

// ── La cinta y la ejecución ────────────────────────────────────────────────────────────────────────────────────

// La cinta, en un array que crece por los dos lados: la casilla p de la cinta está en celdas[p + origen].
function _TcintaInicial(M, entradas) {
    entradas.forEach(function (x) {
        if (!Number.isInteger(x) || x < 0) { throw new TypeError('las entradas de una máquina son números naturales'); }
    });
    var celdas = [0];                                        // la casilla 0: el primer B, donde empieza la cabeza
    entradas.forEach(function (x, i) {
        for (var k = 0; k < x; k++) { celdas.push(1); }
        if (i < entradas.length - 1) { celdas.push(0); }
    });
    return {celdas: celdas, origen: 0};
}

var _TpasosUltima = 0;

/**
 * El número de pasos de la última computación (de M(…), computacion o traza).
 * @returns {number}
 */
function pasos() { return _TpasosUltima; }

function _TnoPara(entradas, n) {
    var e = new Error('ψ_M(' + entradas.join(', ') + '): no ha parado en ' + n.toLocaleString('es') +
                      ' pasos. Puede que no pare nunca (y entonces ψ_M(' + entradas.join(', ') + ')↑) o que necesite ' +
                      'más: limiteDePasos(…). Saber cuál de las dos es el problema de la parada.');
    e.name = 'NoPara';
    return e;
}

// Ejecuta M con esas entradas; con «cada», llama a cada(configuración) en cada paso (también la inicial).
function _Tejecutar(M, entradas, cada) {
    var tab = M._tablas, ns = tab.ns;
    var cinta = _TcintaInicial(M, entradas);
    var tam = Math.max(64, cinta.celdas.length * 2 + 64);
    var c = new Int32Array(tam), origen = tam >> 2;            // la casilla p, en c[p + origen]
    cinta.celdas.forEach(function (s, k) { c[k + origen] = s; });
    var cabeza = origen, q = 0, n = 0, limite = _TG.limiteDePasos();
    var minimo = origen, maximo = origen + cinta.celdas.length - 1;   // lo visitado o escrito
    for (;;) {
        if (cada) { cada(_Tconfiguracion(M, q, c, cabeza, origen, minimo, maximo)); }
        var k = q * ns + c[cabeza], a = tab.siguiente[k];
        if (a < 0) { break; }                                  // no hay quíntupla: para
        if (n >= limite) { _TpasosUltima = n; throw _TnoPara(entradas, n); }
        c[cabeza] = tab.escribe[k];
        cabeza += tab.mueve[k];
        q = a;
        n++;
        if (cabeza < 0 || cabeza >= c.length) {               // la cinta se agranda por el lado que haga falta
            var nueva = new Int32Array(c.length * 2), mas = cabeza < 0 ? c.length : 0;
            nueva.set(c, mas);
            c = nueva; cabeza += mas; origen += mas; minimo += mas; maximo += mas;
        }
        if (cabeza < minimo) { minimo = cabeza; }
        if (cabeza > maximo) { maximo = cabeza; }
    }
    _TpasosUltima = n;
    var unos = 0;
    for (var p = minimo; p <= maximo; p++) { if (c[p] === 1) { unos++; } }
    return unos;
}

function _Tconfiguracion(M, q, c, cabeza, origen, minimo, maximo) {
    var celdas = [];
    for (var p = minimo; p <= maximo; p++) { celdas.push(M.simbolos[c[p]]); }
    return {estado: M.estados[q], celdas: celdas.join(''), cabeza: cabeza - minimo, desde: minimo - origen};
}

function _Tcalcular(M, entradas) { return _Tejecutar(M, entradas, null); }

/**
 * Cuántos 1 hay en la cinta de una configuración.
 * @param {{celdas: string}} c - una configuración (de computacion)
 * @returns {number}
 */
function unos(c) { return (c.celdas.match(/1/g) || []).length; }

/**
 * Una configuración escrita en una línea: la cinta (lo visitado), con la casilla de la cabeza entre corchetes, y el
 * estado. Por ejemplo, «B1[1]1B  q2».
 * @param {{estado: string, celdas: string, cabeza: number}} c - una configuración
 * @returns {string}
 */
function escribirConfiguracion(c) {
    var s = c.celdas;
    return s.slice(0, c.cabeza) + '[' + s[c.cabeza] + ']' + s.slice(c.cabeza + 1) + '  ' + c.estado;
}

// ── Las funciones que valen para máquinas y programas ─────────────────────────────────────────────────────────────

/**
 * La computación de M con esas entradas: la lista de sus configuraciones, {estado, celdas, cabeza, desde} (celdas: lo
 * visitado de la cinta, como texto; cabeza: la posición de la cabeza en celdas; desde: la casilla de la cinta en que
 * empieza celdas, con la del primer B como 0). Con un programa de GOTO, lo de Goto.js.
 * @param {Function} M - una máquina de Turing o un programa de GOTO
 * @param {...number} entradas - x1, …, xn
 * @returns {Array}
 */
var computacion = function (M) {
    if (!_TesMaquina(M)) { return _TG.computacion.apply(null, arguments); }
    var entradas = Array.prototype.slice.call(arguments, 1), cs = [];
    _Tejecutar(M, entradas, function (c) {
        if (cs.length >= 100000) { throw new RangeError('computacion: más de 100 000 configuraciones; usa M(…) para el resultado'); }
        cs.push(c);
    });
    return cs;
};

/**
 * Escribe la computación de M con esas entradas, una configuración por línea (la cinta, con la casilla de la cabeza
 * entre corchetes, y el estado), alineadas por la casilla 0. Con un programa de GOTO, lo de Goto.js.
 * @param {Function} M - una máquina de Turing o un programa de GOTO
 * @param {...number} entradas - x1, …, xn
 */
var traza = function (M) {
    if (!_TesMaquina(M)) { return _TG.traza.apply(null, arguments); }
    var cs = computacion.apply(null, arguments);
    var izq = Math.min.apply(null, cs.map(function (c) { return c.desde; }));
    var ancho = String(cs.length - 1).length;
    var lineas = cs.map(function (c, k) {
        var s = c.celdas, h = c.cabeza;
        var cinta = ' '.repeat(c.desde - izq) + s.slice(0, h) + '[' + s[h] + ']' + s.slice(h + 1);
        return String(k).padStart(ancho) + '  ' + cinta.padEnd(0) + '\u0000' + c.estado;
    });
    var w = Math.max.apply(null, lineas.map(function (l) { return l.indexOf('\u0000'); }));
    var texto = lineas.map(function (l) { var i = l.indexOf('\u0000'); return l.slice(0, i).padEnd(w + 2) + l.slice(i + 1); })
                      .join('\n');
    console.log(texto + '\n' + (cs.length - 1) + ' pasos; quedan ' + unos(cs[cs.length - 1]) + ' unos en la cinta');
};

/**
 * Escribe la máquina (sus quíntuplas, numeradas) o el programa de GOTO.
 * @param {Function} M - una máquina de Turing o un programa de GOTO
 */
var mostrar = function (M) {
    if (!_TesMaquina(M)) { return _TG.mostrar.apply(null, arguments); }
    console.log(_TtextoMaquina(M));
};

/**
 * El número de quíntuplas de la máquina (con un programa de GOTO, el de instrucciones).
 * @param {Function} M - una máquina de Turing o un programa de GOTO
 * @returns {number}
 */
var longitud = function (M) {
    if (!_TesMaquina(M)) { return _TG.longitud.apply(null, arguments); }
    return M.quintuplas.length;
};

// ── De un programa de GOTO a una máquina ──────────────────────────────────────────────────────────────────────────

/**
 * La máquina de Turing que calcula lo mismo que el programa de GOTO P con n entradas, construida como en el capítulo:
 * la cinta guarda los valores de las variables, en unario, entre separadores #: # X1 # … # Xn # Z1 # … # Y #; cada
 * instrucción es un grupo de estados que va desde la primera casilla (el primer #) al bloque de su variable, hace lo
 * que dice la instrucción (sumar 1 o restar 1 desplazando lo que hay a la izquierda una casilla, o mirar si el bloque
 * está vacío) y vuelve a la primera casilla. Al acabar, borra todos los bloques salvo el de Y. Las macros de P se
 * expanden antes.
 * @param {Function} P - un programa de GOTO
 * @param {number} [n] - el número de entradas (de entrada, el mayor índice de las X de P)
 * @returns {Function} la máquina
 */
function maquinaDe(P, n) {
    if (!(typeof P === 'function' && P.esProgramaGOTO === true)) {
        throw new TypeError('maquinaDe: hace falta un programa de GOTO (de goto`…`)');
    }
    var I = _TG.expandir(P).instrucciones, m = I.length;
    var nombres = {};
    I.forEach(function (J) { nombres[J.v] = true; });
    var maxX = 0;
    Object.keys(nombres).forEach(function (v) { if (v[0] === 'X') { maxX = Math.max(maxX, Number(v.slice(1))); } });
    if (n === undefined) { n = maxX; }
    // los bloques: X1, …, Xn; luego las demás variables (sin Y), por orden; y Y, la última
    var bloques = [];
    for (var i = 1; i <= n; i++) { bloques.push('X' + i); }
    Object.keys(nombres).filter(function (v) { return v !== 'Y' && bloques.indexOf(v) < 0; })
        .sort(function (a, b) { return a[0].localeCompare(b[0]) || Number(a.slice(1)) - Number(b.slice(1)); })
        .forEach(function (v) { bloques.push(v); });
    bloques.push('Y');
    var K = bloques.length, Q = [];
    function q5(q, s, e, mv, a) { Q.push({q: q, s: s, escribe: e, mueve: mv, a: a}); }
    function inst(k) { return k <= m ? 'I' + k : 'limpiar'; }       // el estado que empieza la instrucción k
    var vueltas = {};
    function vuelta(destino) {                                   // volver a la primera casilla y seguir en destino
        var v = 'volver_' + destino;
        if (!vueltas[v]) {
            vueltas[v] = true;
            ['1', '#'].forEach(function (s) { q5(v, s, s, 'L', v); });
            q5(v, 'B', 'B', 'R', destino);
        }
        return v;
    }
    // 1. Preparar la cinta: B 1^x1 B … B 1^xn  →  # 1^x1 # … # 1^xn # # … #
    if (n === 0) { q5('inicio', 'B', '#', 'R', 'extra1'); }
    else { q5('inicio', 'B', '#', 'R', 'entrada1'); }
    for (i = 1; i <= n; i++) {
        q5('entrada' + i, '1', '1', 'R', 'entrada' + i);
        q5('entrada' + i, 'B', '#', 'R', i < n ? 'entrada' + (i + 1) : 'extra1');
    }
    for (var e = 1; e <= K - n; e++) { q5('extra' + e, 'B', '#', e < K - n ? 'R' : 'L', e < K - n ? 'extra' + (e + 1) : vuelta(inst(1))); }
    // 2. Cada instrucción, desde la primera casilla
    I.forEach(function (J, idx) {
        var k = idx + 1, j = bloques.indexOf(J.v) + 1, sig = inst(k + 1);
        var en = 'I' + k + '_bloque';                           // la cabeza, en la primera casilla del bloque j
        // ir al bloque j: pasar j − 1 separadores tras el primero
        if (j === 1) { q5('I' + k, '#', '#', 'R', en); }
        else {
            q5('I' + k, '#', '#', 'R', 'I' + k + '_pasa1');
            for (var c = 1; c < j; c++) {
                var p = 'I' + k + '_pasa' + c;
                q5(p, '1', '1', 'R', p);
                q5(p, '#', '#', 'R', c + 1 === j ? en : 'I' + k + '_pasa' + (c + 1));
            }
        }
        switch (J.tipo) {
            case 'nula':                                        // V <- V: nada
                q5(en, '1', '1', 'L', vuelta(sig));
                q5(en, '#', '#', 'L', vuelta(sig));
                break;
            case 'salto':                                       // IF V != 0 GOTO L: ¿hay un 1 en el bloque?
                var l = I.findIndex(function (K2) { return K2.etiqueta === J.l; });
                q5(en, '1', '1', 'L', vuelta(inst(l >= 0 ? l + 1 : m + 1)));
                q5(en, '#', '#', 'L', vuelta(sig));
                break;
            case 'incremento':                                  // V <- V + 1: todo lo de la izquierda, una casilla
                var lleva = function (s) { return 'I' + k + '_lleva' + (s === '1' ? '1' : 'S'); };
                q5(en, '1', '1', 'L', lleva('1'));              // a la izquierda, y en el separador se escribe el 1
                q5(en, '#', '#', 'L', lleva('1'));
                ['1', '#'].forEach(function (s) {
                    ['1', '#'].forEach(function (r) { q5(lleva(s), r, s, 'L', lleva(r)); });
                    q5(lleva(s), 'B', s, 'L', 'I' + k + '_ajuste');
                });
                q5('I' + k + '_ajuste', 'B', 'B', 'R', sig);
                break;
            case 'decremento':                                  // V <- V - 1: si hay un 1, se quita
                q5(en, '#', '#', 'L', vuelta(sig));             // el bloque está vacío: 0 − 1 = 0
                q5(en, '1', '%', 'L', 'I' + k + '_alInicio');   // se marca el 1 que se quita
                q5('I' + k + '_alInicio', '1', '1', 'L', 'I' + k + '_alInicio');
                q5('I' + k + '_alInicio', '#', '#', 'L', 'I' + k + '_alInicio');
                q5('I' + k + '_alInicio', 'B', 'B', 'R', 'I' + k + '_traeB');
                var trae = function (s) { return 'I' + k + '_trae' + (s === '1' ? '1' : s === '#' ? 'S' : 'B'); };
                ['B', '1', '#'].forEach(function (s) {          // todo lo de la izquierda del 1, una casilla a la derecha
                    ['1', '#'].forEach(function (r) { q5(trae(s), r, s, 'R', trae(r)); });
                    q5(trae(s), '%', s, 'L', vuelta(sig));
                });
                break;
        }
    });
    // 3. Al acabar: borrar los bloques de X1, …, hasta el de Y, que es el último
    if (K > 1) {
        q5('limpiar', '#', '#', 'R', 'borra1');
        for (var b = 1; b < K; b++) {
            q5('borra' + b, '1', 'B', 'R', 'borra' + b);
            if (b + 1 < K) { q5('borra' + b, '#', '#', 'R', 'borra' + (b + 1)); }   // (en el último #, para)
        }
    }
    var M = _Tconstruir(Q, 'inicio');
    M.bloques = bloques.map(function (v) { return /^[XZ]1$/.test(v) ? v[0] : v; });
    return M;
}

// (en Node, para las prácticas y las pruebas: const T = require("../../Librerias/Turing.js"))
if (typeof module !== "undefined" && module.exports) {
    module.exports = {turing, unos, escribirConfiguracion, pasos, computacion, traza, mostrar, longitud, maquinaDe,
                      limiteDePasos: _TG.limiteDePasos, goto: _TG.goto};
}
