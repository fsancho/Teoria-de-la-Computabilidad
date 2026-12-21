/**
 * Goto.js — el lenguaje GOTO del capítulo «Programas y Funciones Computables»: escribir programas y ejecutarlos.
 *
 * Un bloque de JavaScript la carga una vez y escribe el programa con la notación del capítulo:
 *
 *     cargar("Goto.js")
 *     const suma = goto`
 *           Y <- X1
 *           Z <- X2
 *       [B] IF Z != 0 GOTO A
 *           GOTO E
 *       [A] Z <- Z - 1
 *           Y <- Y + 1
 *           GOTO B
 *     `
 *     suma(3, 4)              // ψ_P^(2)(3, 4) = 7
 *     traza(suma, 3, 4)       // la computación, descripción instantánea a descripción instantánea
 *     mostrar(expandir(suma)) // el programa sin macros: lo que de verdad se ejecuta
 *
 * FIEL AL TEXTO: el intérprete solo ejecuta las cuatro instrucciones del lenguaje (V <- V + 1, V <- V - 1, V <- V e
 * IF V != 0 GOTO L), con la semántica de la definición de «sucesor»; todo lo demás son MACROS, que se expanden antes de
 * ejecutar, una a una, como en la sección «Macros» del capítulo (W <- f(V1, …, Vn) con el programa Q_m). Por eso un
 * programa con macros da muchos más pasos que los que se ven escritos.
 *
 * LO QUE NO SE PUEDE: decidir si un programa para (es el problema de la parada). Si no ha parado tras
 * limiteDePasos() pasos, la ejecución se corta con un error que lo dice; no significa que no pare nunca.
 */

// ── Variables y etiquetas ──────────────────────────────────────────────────────────────────────────────────────────
// Por dentro, con su nombre COMPLETO: 'Y', 'X1', 'Z3' y 'A1', 'E2'. Al escribirlas, como en el capítulo: X ≡ X1, Z ≡ Z1,
// A ≡ A1, E ≡ E1 (sin el 1).

var _VARIABLE = /^(?:Y|[XZ](?:_?\{?\d+\}?)?)$/;
var _ETIQUETA = /^[A-E](?:_?\{?\d+\}?)?$/;

function _completo(token) {                          // 'X' → 'X1', 'X_{2}' → 'X2', 'B' → 'B1', 'Y' → 'Y'
    var m = /^([A-Z])_?\{?(\d*)\}?$/.exec(token);
    if (m[1] === 'Y') { return 'Y'; }
    return m[1] + (m[2] === '' ? '1' : String(Number(m[2])));
}
function _visible(nombre) { return /^[A-Z]1$/.test(nombre) ? nombre[0] : nombre; }   // 'X1' → 'X'
function _letra(nombre) { return nombre[0]; }
function _indice(nombre) { return nombre === 'Y' ? 1 : Number(nombre.slice(1)); }

// ── Las instrucciones ──────────────────────────────────────────────────────────────────────────────────────────────
// Cada instrucción es un objeto {etiqueta, tipo, …}. Las cuatro del LENGUAJE:
//     incremento {v}        V <- V + 1
//     decremento {v}        V <- V - 1
//     nula {v}              V <- V
//     salto {v, l}          IF V != 0 GOTO L
// y las MACROS (abreviaturas de varias instrucciones, que se expanden antes de ejecutar):
//     irA {l}               GOTO L
//     cero {v}              V <- 0               constante {v, n}     V <- n
//     asignacion {v, w}     V <- W               operacion {v, op, a, b}   V <- A + B,  V <- A * B
//     llamada {v, f, args}  V <- f(V1, …, Vn)    (f: otro programa, por su nombre)
//     siCero {v, l}         IF V = 0 GOTO L      siPredicado {f, args, l}  IF p(V1, …, Vn) GOTO L

var _PRIMITIVAS = {incremento: true, decremento: true, nula: true, salto: true};

function _texto(I) {                                 // la instrucción, escrita como en el capítulo
    var v = I.v && _visible(I.v), l = I.l && _visible(I.l);
    var lista = function (xs) { return xs.map(_visible).join(', '); };
    switch (I.tipo) {
        case 'incremento': return v + ' <- ' + v + ' + 1';
        case 'decremento': return v + ' <- ' + v + ' - 1';
        case 'nula': return v + ' <- ' + v;
        case 'salto': return 'IF ' + v + ' != 0 GOTO ' + l;
        case 'irA': return 'GOTO ' + l;
        case 'cero': return v + ' <- 0';
        case 'constante': return v + ' <- ' + I.n;
        case 'asignacion': return v + ' <- ' + _visible(I.w);
        case 'operacion': return v + ' <- ' + _visible(I.a) + ' ' + I.op + ' ' + _visible(I.b);
        case 'llamada': return v + ' <- ' + _nombreDe(I.f) + '(' + lista(I.args) + ')';
        case 'siCero': return 'IF ' + v + ' = 0 GOTO ' + l;
        case 'siPredicado': return 'IF ' + _nombreDe(I.f) + '(' + lista(I.args) + ') GOTO ' + l;
    }
    return '?';
}
function _nombreDe(f) { return typeof f === 'string' ? f : (f.nombre || 'f'); }

// ── Leer un programa ───────────────────────────────────────────────────────────────────────────────────────────────

function _errorLinea(n, linea, porque) {
    return new SyntaxError('línea ' + n + ': «' + linea.trim() + '»: ' + porque);
}

function _leerLinea(original, n) {
    var s = original.replace(/(#|\/\/).*$/, '')                  // los comentarios, fuera
                    .replace(/←/g, '<-').replace(/≠/g, '!=').replace(/[·×]/g, '*').trim();
    if (s === '') { return null; }
    var I = {etiqueta: null, linea: n};
    var m = /^\[\s*([^\]]*?)\s*\]\s*(.*)$/.exec(s);
    if (m) {
        if (!_ETIQUETA.test(m[1])) { throw _errorLinea(n, original, '«' + m[1] + '» no es una etiqueta (son A, B, C, D, E, A2, B2…)'); }
        I.etiqueta = _completo(m[1]);
        s = m[2];
        if (s === '') { throw _errorLinea(n, original, 'una etiqueta tiene que ir delante de una instrucción'); }
    }
    var variable = function (t) {
        if (!_VARIABLE.test(t)) { throw _errorLinea(n, original, '«' + t + '» no es una variable (son Y, X, X2…, Z, Z2…)'); }
        return _completo(t);
    };
    var etiqueta = function (t) {
        if (!_ETIQUETA.test(t)) { throw _errorLinea(n, original, '«' + t + '» no es una etiqueta (son A, B, C, D, E, A2, B2…)'); }
        return _completo(t);
    };
    var argumentos = function (t) {
        return t.trim() === '' ? [] : t.split(',').map(function (x) { return variable(x.trim()); });
    };
    var NOMBRE = '([A-Za-z_$\\u00C0-\\u024F][\\w$\\u00C0-\\u024F]*)';
    if ((m = /^IF\s+(\S+)\s*!=\s*0\s+GOTO\s+(\S+)$/i.exec(s))) {
        I.tipo = 'salto'; I.v = variable(m[1]); I.l = etiqueta(m[2]);
    } else if ((m = /^IF\s+(\S+)\s*=\s*0\s+GOTO\s+(\S+)$/i.exec(s))) {
        I.tipo = 'siCero'; I.v = variable(m[1]); I.l = etiqueta(m[2]);
    } else if ((m = new RegExp('^IF\\s+' + NOMBRE + '\\s*\\((.*)\\)\\s+GOTO\\s+(\\S+)$', 'i').exec(s))) {
        I.tipo = 'siPredicado'; I.f = m[1]; I.args = argumentos(m[2]); I.l = etiqueta(m[3]);
    } else if ((m = /^GOTO\s+(\S+)$/i.exec(s))) {
        I.tipo = 'irA'; I.l = etiqueta(m[1]);
    } else if ((m = /^(\S+)\s*<-\s*(.+)$/.exec(s))) {
        I.v = variable(m[1]);
        var d = m[2].trim(), k;
        if ((k = /^(\S+?)\s*([+\-*])\s*(\S+)$/.exec(d))) {
            if (k[3] === '1' && (k[2] === '+' || k[2] === '-')) {
                if (variable(k[1]) !== I.v) {
                    throw _errorLinea(n, original, 'en GOTO solo se suma o se resta 1 a la MISMA variable (V <- V + 1); ' +
                                                   'para otra, primero la asignación: ' + _visible(I.v) + ' <- ' + k[1]);
                }
                I.tipo = k[2] === '+' ? 'incremento' : 'decremento';
            } else if (k[2] === '-') {
                throw _errorLinea(n, original, 'la resta de dos variables no es una macro del capítulo: escribe su programa y úsalo como V <- resta(V1, V2)');
            } else {
                I.tipo = 'operacion'; I.op = k[2]; I.a = variable(k[1]); I.b = variable(k[3]);
            }
        } else if (/^\d+$/.test(d)) {
            I.n = Number(d);
            I.tipo = I.n === 0 ? 'cero' : 'constante';
        } else if ((k = new RegExp('^' + NOMBRE + '\\s*\\((.*)\\)$').exec(d))) {
            I.tipo = 'llamada'; I.f = k[1]; I.args = argumentos(k[2]);
        } else {
            var w = variable(d);
            if (w === I.v) { I.tipo = 'nula'; } else { I.tipo = 'asignacion'; I.w = w; }
        }
    } else {
        throw _errorLinea(n, original, 'no es una instrucción de GOTO. Las del lenguaje: V <- V + 1, V <- V - 1, V <- V, ' +
                                       'IF V != 0 GOTO L; y las macros: GOTO L, V <- 0, V <- W, V <- A + B, V <- A * B, ' +
                                       'V <- f(V1, …), IF V = 0 GOTO L, IF p(V1, …) GOTO L');
    }
    return I;
}

/**
 * Un programa de GOTO, escrito como en el capítulo: una instrucción por línea, con su etiqueta delante entre
 * corchetes si la tiene (`[A] X <- X - 1`). Valen `<-` o `←`, `!=` o `≠`; X ≡ X1, Z ≡ Z1, A ≡ A1, E ≡ E1; lo que va
 * tras `#` o `//` es un comentario. Se escribe entre comillas invertidas: goto`…`. El programa es también la función
 * que calcula: P(3, 4) es ψ_P^(2)(3, 4).
 * @param {string} texto - el programa
 * @returns {Function} el programa P: P(n1, …, nk) = ψ_P^(k)(n1, …, nk)
 */
function goto(texto) {
    if (Array.isArray(texto) && texto.raw) {             // goto`…` (con ${…} dentro, su valor)
        var trozos = texto.raw, valores = Array.prototype.slice.call(arguments, 1);
        texto = trozos.reduce(function (t, s, i) { return t + s + (i < valores.length ? String(valores[i]) : ''); }, '');
    }
    var instrucciones = [];
    String(texto).split(/\r?\n/).forEach(function (linea, i) {
        var I = _leerLinea(linea, i + 1);
        if (I) { instrucciones.push(I); }
    });
    var ultima = instrucciones[instrucciones.length - 1];
    // (sin etiqueta: es la instrucción de número 0, la única que la aritmetización no puede poner al final; [A] Y <- Y,
    //  de número 1, sí puede ser la última: es el programa de número 1)
    if (ultima && ultima.tipo === 'nula' && ultima.v === 'Y' && !ultima.etiqueta) {
        throw _errorLinea(ultima.linea, 'Y <- Y', 'la última instrucción de un programa no puede ser Y <- Y (lo prohíbe la definición de programa)');
    }
    return _programa(instrucciones);
}

// Un programa cuyas macros W <- f(…) e IF p(…) GOTO L usan los programas del `entorno` ({f: programa}), no los que
// tengan ese nombre en la página (lo usa Recursivas.js para construir los programas de C, R y μ)
function _gotoCon(texto, entorno) {
    var P = goto(texto);
    P.instrucciones.forEach(function (I) {
        if ((I.tipo === 'llamada' || I.tipo === 'siPredicado') && entorno[I.f]) { I.f = entorno[I.f]; }
    });
    return P;
}

function _programa(instrucciones) {
    var P = function () { return _calcular(P, Array.prototype.slice.call(arguments)); };
    Object.defineProperty(P, 'name', {value: 'programa_GOTO'});
    P.instrucciones = instrucciones;
    P.esProgramaGOTO = true;
    P.toString = function () { return _listado(P, false); };
    return P;
}

function _esPrograma(P) { return typeof P === 'function' && P.esProgramaGOTO === true; }
function _comprobarPrograma(P, quien) {
    if (!_esPrograma(P)) { throw new TypeError(quien + ': hace falta un programa de GOTO (de goto`…`)'); }
}

// ── Lo que se ve de un programa ────────────────────────────────────────────────────────────────────────────────────

function _listado(P, numerado) {
    var I = P.instrucciones;
    if (!I.length) { return '(el programa vacío)'; }
    var ancho = Math.max.apply(null, I.map(function (x) { return x.etiqueta ? _visible(x.etiqueta).length + 3 : 0; }));
    var anchoNum = String(I.length).length;
    return I.map(function (x, k) {
        var e = x.etiqueta ? '[' + _visible(x.etiqueta) + '] ' : '';
        return (numerado ? String(k + 1).padStart(anchoNum) + '  ' : '') + e.padEnd(ancho) + _texto(x);
    }).join('\n');
}

/**
 * Escribe el programa, con el número de cada instrucción delante (el i de las descripciones instantáneas (i, σ)). Con
 * una función recursiva (de Recursivas.js), escribe su definición, su construcción y su clase.
 * @param {Function} P - un programa de GOTO (o una función recursiva)
 */
function mostrar(P) {
    if (typeof P === 'function' && typeof P.describir === 'function') { console.log(P.describir()); return; }
    _comprobarPrograma(P, 'mostrar');
    console.log(_listado(P, true));
}

/**
 * La longitud de P: su número de instrucciones (las macros cuentan como una).
 * @param {Function} P - un programa de GOTO
 * @returns {number}
 */
function longitud(P) { _comprobarPrograma(P, 'longitud'); return P.instrucciones.length; }

/**
 * var(P): las variables que aparecen en el programa, en orden: las X, la Y y las Z.
 * @param {Function} P - un programa de GOTO
 * @returns {string[]} sus nombres, como se escriben (X, X2, Y, Z…)
 */
function variables(P) {
    _comprobarPrograma(P, 'variables');
    return _ordenar(_variablesDe(P.instrucciones)).map(_visible);
}

function _variablesDe(instrucciones) {
    var vs = {};
    instrucciones.forEach(function (I) {
        ['v', 'w', 'a', 'b'].forEach(function (c) { if (I[c]) { vs[I[c]] = true; } });
        (I.args || []).forEach(function (a) { vs[a] = true; });
    });
    return Object.keys(vs);
}
function _ordenar(nombres) {                         // X1, X2, …, Y, Z1, Z2, … (como el capítulo: {X=3, Y=0, Z=0})
    var orden = {X: 0, Y: 1, Z: 2};
    return nombres.slice().sort(function (a, b) {
        return orden[_letra(a)] - orden[_letra(b)] || _indice(a) - _indice(b);
    });
}

/**
 * ¿Tiene macros el programa? (Si no, solo tiene las cuatro instrucciones del lenguaje.)
 * @param {Function} P - un programa de GOTO
 * @returns {boolean}
 */
function tieneMacros(P) {
    _comprobarPrograma(P, 'tieneMacros');
    return P.instrucciones.some(function (I) { return !_PRIMITIVAS[I.tipo]; });
}

// ── La expansión de las macros ─────────────────────────────────────────────────────────────────────────────────────

// El primer índice LIBRE de un programa: el m del capítulo, tal que ninguna X_j, Z_j ni etiqueta de índice j ≥ m
// aparece en él. Las variables y etiquetas nuevas de una expansión usan índices desde m.
function _libre(instrucciones) {
    var max = 0;
    instrucciones.forEach(function (I) {
        _variablesDe([I]).concat(I.etiqueta ? [I.etiqueta] : [], I.l ? [I.l] : []).forEach(function (x) {
            if (x !== 'Y') { max = Math.max(max, _indice(x)); }
        });
    });
    return max + 1;
}

function _copia(I, cambios) { return Object.assign({}, I, cambios); }

// Renombra las variables y las etiquetas de una instrucción (para Q_m)
function _renombrar(I, fv, fe) {
    var J = _copia(I, {});
    ['v', 'w', 'a', 'b'].forEach(function (c) { if (J[c]) { J[c] = fv(J[c]); } });
    if (J.args) { J.args = J.args.map(fv); }
    if (J.etiqueta) { J.etiqueta = fe(J.etiqueta); }
    if (J.l) { J.l = fe(J.l); }
    return J;
}

// El programa al que se refiere una macro: por su nombre, en el entorno (lo que han definido los bloques)
var _PROGRAMAS_INTERNOS = {};
function _resolver(f) {
    if (_esPrograma(f)) { return f; }
    var P = (typeof globalThis !== 'undefined') ? globalThis[f] : undefined;
    // (un `const` de primer nivel no es una propiedad de globalThis, pero sí se ve desde el ámbito global: así lo busca
    //  una evaluación indirecta; f es siempre un nombre, como lo ha leído _leerLinea)
    if (P === undefined && /^[A-Za-z_$\u00C0-\u024F][\w$\u00C0-\u024F]*$/.test(f)) {
        try { P = (0, eval)('typeof ' + f + ' === "undefined" ? undefined : ' + f); } catch (e) { P = undefined; }
    }
    if (P && P.programaGOTO && _esPrograma(P.programaGOTO)) { P = P.programaGOTO; }   // (una función recursiva, compilada)
    if (!_esPrograma(P)) { throw new ReferenceError('la macro usa «' + f + '», que no es un programa de GOTO definido'); }
    return P;
}

// La expansión de UNA macro, I, dentro de las instrucciones `todas`. Devuelve sus instrucciones y, si al acabar salta
// a una etiqueta que ha de estar en la instrucción SIGUIENTE, esa etiqueta (salida).
function _expansion(I, todas) {
    var m = _libre(todas);
    var Zm = 'Z' + m, A = 'A' + m, B = 'B' + m, C = 'C' + m, D = 'D' + m, E = 'E' + m;
    var ins = function (tipo, campos, etiqueta) { return Object.assign({etiqueta: etiqueta || null, tipo: tipo}, campos); };
    switch (I.tipo) {
        case 'irA':          // GOTO L  ≡  Z <- Z + 1;  IF Z != 0 GOTO L   (con Z una variable que no se usa)
            return {bloque: [ins('incremento', {v: Zm}), ins('salto', {v: Zm, l: I.l})]};
        case 'cero':         // V <- 0  ≡  [A] V <- V - 1;  IF V != 0 GOTO A
            return {bloque: [ins('decremento', {v: I.v}, A), ins('salto', {v: I.v, l: A})]};
        case 'constante': {  // V <- n  ≡  V <- 0 y n veces V <- V + 1
            var b = [ins('cero', {v: I.v})];
            for (var k = 0; k < I.n; k++) { b.push(ins('incremento', {v: I.v})); }
            return {bloque: b};
        }
        case 'asignacion':   // V <- W: el programa del ejemplo de la asignación (W no cambia), con V antes a 0
            return {bloque: [
                ins('cero', {v: I.v}),
                ins('salto', {v: I.w, l: B}, A),
                ins('irA', {l: C}),
                ins('decremento', {v: I.w}, B),
                ins('incremento', {v: I.v}),
                ins('incremento', {v: Zm}),
                ins('irA', {l: A}),
                ins('salto', {v: Zm, l: D}, C),
                ins('irA', {l: E}),
                ins('decremento', {v: Zm}, D),
                ins('incremento', {v: I.w}),
                ins('irA', {l: C})
            ], salida: E};
        case 'siCero':       // IF V = 0 GOTO L  ≡  IF V != 0 GOTO A;  GOTO L;  [A] (la instrucción siguiente)
            return {bloque: [ins('salto', {v: I.v, l: A}), ins('irA', {l: I.l})], salida: A};
        case 'siPredicado':  // IF p(V1, …, Vn) GOTO L  ≡  Z <- p(V1, …, Vn);  IF Z != 0 GOTO L
            return {bloque: [ins('llamada', {v: Zm, f: I.f, args: I.args}), ins('salto', {v: Zm, l: I.l})]};
        case 'operacion':    // V <- A + B y V <- A * B: los programas de la suma y del producto del capítulo
            return {bloque: [ins('llamada', {v: I.v, f: _PROGRAMAS_INTERNOS[I.op === '+' ? 'suma' : 'producto'],
                                              args: [I.a, I.b]})]};
        case 'llamada':
            return {bloque: _expansionLlamada(I, m)};
    }
    throw new Error('no sé expandir ' + _texto(I));
}

// W <- f(V1, …, Vn), como en la sección «Macros»: P = P(Y; X1, …, Xn, Z1, …, Zk; E, A1, …, Ar), y
//     Z_m <- 0;  Z_{m+1} <- V1; …; Z_{m+n} <- Vn;  Z_{m+n+1} <- 0; …; Z_{m+n+k} <- 0;  Q_m;  [E_m] W <- Z_m
// con Q_m = P(Z_m; Z_{m+1}, …, Z_{m+n}, Z_{m+n+1}, …, Z_{m+n+k}; E_m, A_{m+1}, …, A_{m+r}).
function _expansionLlamada(I, m) {
    var P = _resolver(I.f);
    var n = I.args.length;
    var vs = _variablesDe(P.instrucciones);
    // (si P usa más X de las que recibe, las de sobra empiezan a 0, como las Z)
    var nX = Math.max.apply(null, [n].concat(vs.filter(function (v) { return _letra(v) === 'X'; }).map(_indice)));
    var k = Math.max.apply(null, [0].concat(vs.filter(function (v) { return _letra(v) === 'Z'; }).map(_indice)));
    // las etiquetas de P que están en alguna instrucción → A_{m+1}, …, A_{m+r}; las demás (a las que salta para parar) → E_m
    var presentes = [];
    P.instrucciones.forEach(function (J) { if (J.etiqueta && presentes.indexOf(J.etiqueta) < 0) { presentes.push(J.etiqueta); } });
    var fe = function (l) { var i = presentes.indexOf(l); return i >= 0 ? 'A' + (m + i + 1) : 'E' + m; };
    var fv = function (v) {
        if (v === 'Y') { return 'Z' + m; }
        return 'Z' + (m + (_letra(v) === 'X' ? _indice(v) : nX + _indice(v)));
    };
    var b = [{etiqueta: null, tipo: 'cero', v: 'Z' + m}];
    I.args.forEach(function (a, i) { b.push({etiqueta: null, tipo: 'asignacion', v: 'Z' + (m + i + 1), w: a}); });
    for (var j = n + 1; j <= nX + k; j++) { b.push({etiqueta: null, tipo: 'cero', v: 'Z' + (m + j)}); }
    P.instrucciones.forEach(function (J) { b.push(_renombrar(J, fv, fe)); });
    b.push({etiqueta: 'E' + m, tipo: 'asignacion', v: I.v, w: 'Z' + m});
    return b;
}

var _MAX_INSTRUCCIONES = 200000;

/**
 * Expande UNA macro de P (la primera): el capítulo pide hacerlo así, una cada vez.
 * @param {Function} P - un programa de GOTO
 * @returns {Function} el programa con esa macro sustituida por sus instrucciones (si no tiene macros, P)
 */
function expandirUna(P) {
    _comprobarPrograma(P, 'expandirUna');
    var todas = P.instrucciones;
    var k = todas.findIndex(function (I) { return !_PRIMITIVAS[I.tipo]; });
    if (k < 0) { return P; }
    var I = todas[k], r = _expansion(I, todas);
    var bloque = r.bloque.map(function (J) { return _copia(J, {}); });
    var resto = todas.slice(k + 1).map(function (J) { return _copia(J, {}); });
    var nuevaZ = function () { return 'Z' + _libre(todas.concat(bloque)); };
    // la etiqueta de la macro pasa a la primera instrucción de su expansión (o, si esa ya tiene la suya, a una
    // instrucción sin efecto delante: V <- V)
    if (I.etiqueta) {
        if (bloque[0].etiqueta) { var z = nuevaZ(); bloque.unshift({etiqueta: I.etiqueta, tipo: 'nula', v: z}); }
        else { bloque[0].etiqueta = I.etiqueta; }
    }
    // la salida del bloque: la instrucción siguiente (con esa etiqueta), o una sin efecto si ya tiene otra
    if (r.salida && resto.length) {
        if (resto[0].etiqueta) { bloque.push({etiqueta: r.salida, tipo: 'nula', v: nuevaZ()}); }
        else { resto[0].etiqueta = r.salida; }
    }
    var nuevas = todas.slice(0, k).concat(bloque, resto);
    if (nuevas.length > _MAX_INSTRUCCIONES) {
        throw new RangeError('la expansión pasa de ' + _MAX_INSTRUCCIONES + ' instrucciones: ¿una macro que se usa a sí misma?');
    }
    return _programa(nuevas);
}

/**
 * Expande todas las macros de P, una a una, hasta que solo quedan instrucciones del lenguaje: es el programa que de
 * verdad se ejecuta.
 * @param {Function} P - un programa de GOTO
 * @returns {Function} el programa sin macros
 */
function expandir(P) {
    _comprobarPrograma(P, 'expandir');
    var Q = P;
    while (tieneMacros(Q)) { Q = expandirUna(Q); }
    return Q;
}

// ── La semántica: estados, descripciones instantáneas, sucesor y computación ──────────────────────────────────────

function _comprobarEntradas(entradas, quien) {
    entradas.forEach(function (x) {
        if (typeof x !== 'number' || !Number.isInteger(x) || x < 0) {
            throw new TypeError(quien + ': las entradas son números naturales, y ' + String(x) + ' no lo es');
        }
    });
}

/**
 * El estado inicial σ de P con las entradas n1, …, nk (como en la definición de ψ_P^(k)): X_i = n_i, y las demás
 * variables de P (la Y incluida) a 0.
 * @param {Function} P - un programa de GOTO
 * @param {...number} entradas - n1, …, nk
 * @returns {Object} σ, como {X: 3, Y: 0, Z: 0}
 */
function estadoInicial(P) {
    _comprobarPrograma(P, 'estadoInicial');
    var entradas = Array.prototype.slice.call(arguments, 1);
    _comprobarEntradas(entradas, 'estadoInicial');
    var nombres = _variablesDe(P.instrucciones).concat(['Y'], entradas.map(function (_, i) { return 'X' + (i + 1); }));
    var sigma = {};
    _ordenar(nombres.filter(function (v, i) { return nombres.indexOf(v) === i; })).forEach(function (v) {
        sigma[_visible(v)] = _letra(v) === 'X' && _indice(v) <= entradas.length ? entradas[_indice(v) - 1] : 0;
    });
    return sigma;
}

/**
 * ¿Es terminal la descripción instantánea s = (i, σ) de P? Lo es si i = n + 1, con n la longitud de P.
 * @param {Function} P - un programa de GOTO
 * @param {{i: number, sigma: Object}} s - la descripción instantánea
 * @returns {boolean}
 */
function esTerminal(P, s) { _comprobarPrograma(P, 'esTerminal'); return s.i === P.instrucciones.length + 1; }

/**
 * El sucesor de la descripción instantánea no terminal s = (i, σ), con los cuatro casos de su definición. Solo para
 * programas SIN macros (las macros no tienen sucesor: expándelas antes, con expandir).
 * @param {Function} P - un programa de GOTO sin macros
 * @param {{i: number, sigma: Object}} s - la descripción instantánea (i, σ)
 * @returns {{i: number, sigma: Object}} su sucesor (j, τ)
 */
function sucesor(P, s) {
    _comprobarPrograma(P, 'sucesor');
    var I = P.instrucciones[s.i - 1];
    if (!I) { throw new RangeError('sucesor: (' + s.i + ', σ) es terminal, y no tiene sucesor'); }
    if (!_PRIMITIVAS[I.tipo]) { throw new TypeError('sucesor: la instrucción ' + s.i + ' es una macro (' + _texto(I) + '): expande antes el programa'); }
    var V = _visible(I.v), tau = Object.assign({}, s.sigma), j = s.i + 1;
    var valor = tau[V] || 0;
    switch (I.tipo) {
        case 'nula': break;                                          // Caso 1: V <- V
        case 'incremento': tau[V] = valor + 1; break;                // Caso 2: V <- V + 1
        case 'decremento': tau[V] = valor === 0 ? 0 : valor - 1; break;   // Caso 3: V <- V - 1
        case 'salto':                                                // Caso 4: IF V != 0 GOTO L
            if (valor !== 0) {
                var l = P.instrucciones.findIndex(function (J) { return J.etiqueta === I.l; });
                j = l >= 0 ? l + 1 : P.instrucciones.length + 1;     // la primera con la etiqueta L; si no hay, para
            }
            break;
    }
    return {i: j, sigma: tau};
}

var _limite = 10000000;
/**
 * El número de pasos tras el que se deja de esperar a que un programa pare (de entrada, diez millones). Sin
 * argumento, dice el que hay; con uno, lo cambia.
 * @param {number} [n] - el nuevo límite
 * @returns {number} el límite (el anterior, si se cambia)
 */
function limiteDePasos(n) {
    var antes = _limite;
    if (n !== undefined) {
        if (!Number.isInteger(n) || n < 1) { throw new TypeError('limiteDePasos: un número entero positivo'); }
        _limite = n;
    }
    return antes;
}

function _noPara(entradas, pasos) {
    var e = new Error('ψ_P(' + entradas.join(', ') + '): no ha parado en ' + pasos.toLocaleString('es') +
                      ' pasos. Puede que no pare nunca (y entonces ψ_P(' + entradas.join(', ') + ')↑) o que necesite más: ' +
                      'limiteDePasos(…). Saber cuál de las dos es el problema de la parada.');
    e.name = 'NoPara';
    return e;
}

var _MAX_DESCRIPCIONES = 100000;

/**
 * La computación de P con las entradas n1, …, nk: la sucesión s1, …, sr de descripciones instantáneas, desde
 * s1 = (1, σ) con σ el estado inicial hasta una terminal. (Con las macros ya expandidas: expandir(P).)
 * @param {Function} P - un programa de GOTO
 * @param {...number} entradas - n1, …, nk
 * @returns {Array<{i: number, sigma: Object}>} s1, …, sr
 */
function computacion(P) {
    _comprobarPrograma(P, 'computacion');
    var entradas = Array.prototype.slice.call(arguments, 1);
    var Q = expandir(P);
    var s = {i: 1, sigma: estadoInicial.apply(null, [Q].concat(entradas))};
    var ss = [s];
    while (!esTerminal(Q, s)) {
        if (ss.length > Math.min(_limite, _MAX_DESCRIPCIONES)) {
            if (ss.length > _limite) { throw _noPara(entradas, ss.length - 1); }
            throw new RangeError('computacion: pasa de ' + _MAX_DESCRIPCIONES.toLocaleString('es') +
                                 ' descripciones instantáneas; para el resultado, P(…)');
        }
        s = sucesor(Q, s);
        ss.push(s);
    }
    return ss;
}

function _textoSigma(sigma) {
    return '{' + Object.keys(sigma).map(function (v) { return v + '=' + sigma[v]; }).join(', ') + '}';
}

/**
 * Escribe la computación de P con esas entradas, como en el capítulo: s1 = (1, {X=3, Y=0, Z=0}), … (con la
 * instrucción que se ejecuta en cada paso); antes, el programa numerado (sin macros, si las tenía).
 * @param {Function} P - un programa de GOTO
 * @param {...number} entradas - n1, …, nk
 */
function traza(P) {
    _comprobarPrograma(P, 'traza');
    var entradas = Array.prototype.slice.call(arguments, 1);
    var Q = expandir(P);
    var ss = computacion.apply(null, [Q].concat(entradas));
    if (Q !== P) { console.log('(el programa, con sus macros expandidas)'); }
    if (Q.instrucciones.length <= 80) { console.log(_listado(Q, true) + '\n'); }
    else { console.log('(' + Q.instrucciones.length + ' instrucciones: mostrar(expandir(P)) las enseña)\n'); }
    var nombre = function (k) { return 's' + (k + 1); };
    var ancho = nombre(ss.length - 1).length;
    var ds = ss.map(function (s, k) { return nombre(k).padEnd(ancho) + ' = (' + s.i + ', ' + _textoSigma(s.sigma) + ')'; });
    var anchoD = Math.max.apply(null, ds.map(function (d) { return d.length; }));
    var lineas = ss.map(function (s, k) {
        var I = Q.instrucciones[s.i - 1];
        return I ? ds[k].padEnd(anchoD) + '    ' + _texto(I) : ds[k];
    });
    if (lineas.length > 60) {
        lineas = lineas.slice(0, 40).concat(['   … (' + (lineas.length - 50) + ' descripciones más) …'], lineas.slice(-10));
    }
    console.log(lineas.join('\n'));
    console.log('\nψ_P^(' + entradas.length + ')(' + entradas.join(', ') + ') = ' + ss[ss.length - 1].sigma.Y +
                ', en ' + (ss.length - 1) + ' pasos');
}

// ψ_P^(k)(entradas): el programa sin macros, ejecutado con los mismos cuatro casos de sucesor, pero sobre un estado
// en un array (mucho más rápido que copiar σ en cada paso)
function _calcular(P, entradas) {
    _comprobarEntradas(entradas, 'ψ_P');
    var Q = expandir(P), I = Q.instrucciones, n = I.length;
    var nombres = _variablesDe(I).concat(['Y']), pos = {};
    nombres.forEach(function (v, k) { pos[v] = k; });
    var sigma = nombres.map(function (v) {
        return _letra(v) === 'X' && _indice(v) <= entradas.length ? entradas[_indice(v) - 1] : 0;
    });
    var tipo = new Int8Array(n + 1), vi = new Int32Array(n + 1), destino = new Int32Array(n + 1);
    var CODIGO = {nula: 0, incremento: 1, decremento: 2, salto: 3};
    I.forEach(function (J, k) {
        tipo[k + 1] = CODIGO[J.tipo];
        vi[k + 1] = pos[J.v];
        if (J.tipo === 'salto') {
            var l = I.findIndex(function (K) { return K.etiqueta === J.l; });
            destino[k + 1] = l >= 0 ? l + 1 : n + 1;
        }
    });
    var i = 1, pasos = 0, limite = _limite;
    while (i <= n) {
        if (++pasos > limite) { throw _noPara(entradas, limite); }
        var v = vi[i];
        switch (tipo[i]) {
            case 0: i++; break;
            case 1: sigma[v]++; i++; break;
            case 2: if (sigma[v] !== 0) { sigma[v]--; } i++; break;
            case 3: i = sigma[v] !== 0 ? destino[i] : i + 1; break;
        }
    }
    return sigma[pos.Y];
}

/**
 * ψ_P^(k): la función k-aria que calcula P (definida si la computación acaba; si no, al llamarla da el error NoPara).
 * Llamar a P directamente, P(n1, …, nk), es lo mismo, con k el número de entradas.
 * @param {Function} P - un programa de GOTO
 * @param {number} k - la aridad
 * @returns {Function} ψ_P^(k)
 */
function psi(P, k) {
    _comprobarPrograma(P, 'psi');
    var f = function () {
        var entradas = Array.prototype.slice.call(arguments);
        if (entradas.length !== k) { throw new TypeError('ψ_P^(' + k + ') recibe ' + k + ' entradas, y le han llegado ' + entradas.length); }
        return _calcular(P, entradas);
    };
    Object.defineProperty(f, 'name', {value: 'ψ_P^(' + k + ')'});
    return f;
}

// ── Los programas del capítulo que usan las macros V <- A + B y V <- A * B ────────────────────────────────────────

_PROGRAMAS_INTERNOS.suma = goto`
        Y <- X1
        Z <- X2
    [B] IF Z != 0 GOTO A
        GOTO E
    [A] Z <- Z - 1
        Y <- Y + 1
        GOTO B
`;
_PROGRAMAS_INTERNOS.suma.nombre = 'suma';
_PROGRAMAS_INTERNOS.producto = goto`
        Z2 <- X2
    [B] IF Z2 != 0 GOTO A
        GOTO E
    [A] Z2 <- Z2 - 1
        Z1 <- X1 + Y
        Y <- Z1
        GOTO B
`;
_PROGRAMAS_INTERNOS.producto.nombre = 'producto';

// (en Node, para las prácticas y las pruebas: const G = require("../../Librerias/Goto.js"))
if (typeof module !== "undefined" && module.exports) {
    module.exports = {goto, mostrar, longitud, variables, tieneMacros, expandirUna, expandir, estadoInicial, esTerminal,
                      sucesor, limiteDePasos, computacion, traza, psi, _gotoCon};
}
