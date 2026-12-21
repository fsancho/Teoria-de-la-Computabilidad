/**
 * Aritmetizacion.js — los números de Gödel y la aritmetización de los programas de GOTO, como en el capítulo
 * «Funciones Recursivas»: la función par, las sucesiones, el número de cada programa, STP, la forma normal de Kleene y,
 * en el capítulo «Conjuntos Recursivamente Enumerables», el teorema de parametrización (S^m_n).
 *
 *     cargar("Aritmetizacion.js")                // (carga también Goto.js)
 *     par(2, 1)                                  // ⟨2, 1⟩ = 2²·3 − 1 = 11
 *     godel(3, 1, 2, 0, 1)                       // [3, 1, 2, 0, 1] = 6600
 *     const P = goto`
 *       [B] X <- X - 1
 *           IF X != 0 GOTO B
 *     `
 *     codigos(P)                                 // [91, 94]: los números de sus instrucciones
 *     numero(P)                                  // #(P) = [91, 94] − 1 = 2⁹¹·3⁹⁴ − 1
 *     programaDeNumero(231)                      // y al revés: el programa de cada número
 *     STP(2, P, 3)                               // ¿para P con la entrada 2 en 3 pasos o menos?
 *
 * LOS NÚMEROS crecen muy deprisa: un resultado que cabe en un número de JavaScript sin perder precisión (hasta 2⁵³) es
 * un número; uno mayor, un BigInt, que se escribe con una n al final (2n ** 91n). Los argumentos pueden ser de los dos
 * tipos. El número de un programa de verdad suele tener miles o millones de cifras: donde el texto pide «el programa
 * de número y», se puede dar también el PROGRAMA (sin macros), y la librería usa los números de sus instrucciones sin
 * calcular el de todo el programa.
 *
 * FIEL AL TEXTO: las descripciones instantáneas son números ⟨i, σ⟩, con el estado σ como el número de Gödel
 * [σ(Y), σ(X1), σ(Z1), σ(X2), …], y STP, Suc, DESCINST, TERM y T calculan con esos números, como en las demostraciones.
 * Lo que el texto define con una minimización acotada (l, r, (x)_i, Lt…) se calcula aquí de forma más directa (la
 * minimización acotada daría lo mismo, pero tardaría mucho más).
 */

// Goto.js: la librería de GOTO (en la página, con cargar; en Node, con require)
var _GOTOA = (function () {
    if (typeof goto !== 'function' && typeof cargar === 'function') { cargar('Goto.js'); }
    if (typeof goto === 'function') { return {goto: goto, tieneMacros: tieneMacros, limiteDePasos: limiteDePasos}; }
    return require('./Goto.js');
})();

// ── Números naturales, grandes o pequeños ──────────────────────────────────────────────────────────────────────────

function _nat(x, quien) {                     // un natural como BigInt
    if (typeof x === 'bigint') { if (x >= 0n) { return x; } }
    else if (typeof x === 'number') { if (Number.isInteger(x) && x >= 0) { return BigInt(x); } }
    else if (typeof x === 'string' && /^\d+$/.test(x.trim())) { return BigInt(x.trim()); }
    throw new TypeError((quien || 'aritmetización') + ': hace falta un número natural, y ' + String(x) + ' no lo es');
}
var _MAX = BigInt(Number.MAX_SAFE_INTEGER);
function _sal(b) { return b <= _MAX ? Number(b) : b; }   // lo que se devuelve: un número si cabe, si no un BigInt
function _indiceNat(x, quien) {              // un índice (de un primo, de una componente): un número de JavaScript
    var b = _nat(x, quien);
    if (b > 10000000n) { throw new RangeError(quien + ': el índice ' + b + ' es demasiado grande'); }
    return Number(b);
}

// ── Los primos: p_0 = 0, p_1 = 2, p_2 = 3, … ───────────────────────────────────────────────────────────────────────

var _primos = [2, 3, 5, 7, 11, 13];
function _criba(hasta) {
    var es = new Uint8Array(hasta + 1), ps = [];
    for (var i = 2; i <= hasta; i++) {
        if (!es[i]) { ps.push(i); for (var j = i * i; j <= hasta; j += i) { es[j] = 1; } }
    }
    return ps;
}
var _MAX_INDICE = 100000;                     // los primos que se usan: hasta p_100000 = 1.299.709
function _primo(n) {                          // p_n (n ≥ 1), como número de JavaScript
    if (n > _MAX_INDICE) {
        throw new RangeError('p_' + n.toLocaleString('es') + ': esta librería usa los primos hasta p_' + _MAX_INDICE.toLocaleString('es') +
                             ' (variables, instrucciones o términos de una sucesión hasta ese índice)');
    }
    while (_primos.length < n) { _primos = _criba(Math.max(100, _primos[_primos.length - 1] * 2)); }
    return _primos[n - 1];
}

/**
 * p_n, el n-ésimo primo: p_0 = 0, p_1 = 2, p_2 = 3, p_3 = 5, …
 * @param {number} n - el índice
 * @returns {number}
 */
function primo(n) { var k = _indiceNat(n, 'primo'); return k === 0 ? 0 : _primo(k); }

// la mayor potencia de p que divide a x (x > 0): por duplicación, para que sea rápido con exponentes grandes
function _valoracion(x, p) {
    if (x === 0n) { return 0n; }
    var potencias = [p], k = 0n;
    while (x % potencias[potencias.length - 1] === 0n && potencias.length < 64) {
        var q = potencias[potencias.length - 1];
        potencias.push(q * q);
    }
    for (var i = potencias.length - 1; i >= 0; i--) {
        if (x % potencias[i] === 0n) { x /= potencias[i]; k += 1n << BigInt(i); }
    }
    while (x % p === 0n) { x /= p; k += 1n; }      // (si había más de 2⁶⁴ factores p: no pasará)
    return k;
}

// ── La función par ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * La función par: ⟨x, y⟩ = 2^x·(2y + 1) − 1, una biyección de ℕ² en ℕ.
 * @param {number|bigint} x
 * @param {number|bigint} y
 * @returns {number|bigint} ⟨x, y⟩
 */
function par(x, y) { return _sal(_par(_nat(x, 'par'), _nat(y, 'par'))); }
function _par(x, y) {
    if (x > 4000000n) { throw new RangeError('⟨x, y⟩ = 2^x·(2y + 1) − 1: con x = ' + x + ', tiene más de un millón de cifras'); }
    return (1n << x) * (2n * y + 1n) - 1n;
}
function _izq(z) { return _valoracion(z + 1n, 2n); }
function _der(z) { return ((z + 1n) / (1n << _izq(z)) - 1n) / 2n; }

/**
 * l(z): la primera componente del par z (l(⟨x, y⟩) = x).
 * @param {number|bigint} z
 * @returns {number|bigint}
 */
function l(z) { return _sal(_izq(_nat(z, 'l'))); }
/**
 * r(z): la segunda componente del par z (r(⟨x, y⟩) = y).
 * @param {number|bigint} z
 * @returns {number|bigint}
 */
function r(z) { return _sal(_der(_nat(z, 'r'))); }

// ── Los números de Gödel de las sucesiones ─────────────────────────────────────────────────────────────────────────

var _LIMITE_BITS = 4000000;                   // unos 1,2 millones de cifras: más, no se calcula
function _godel(exps, quien) {               // [k1, …, kn] con los k como BigInt
    // las cifras de ∏ p_i^k_i: Σ k_i·log10(p_i), en logaritmos (un k_i puede tener él solo miles de cifras)
    var log10Cifras = -Infinity;
    exps.forEach(function (k, i) {
        if (k > 0n) {
            var hex = k.toString(16), log10k = hex.length > 12 ? (hex.length - 12) * 4 * Math.log10(2) + Math.log10(parseInt(hex.slice(0, 12), 16))
                                                               : Math.log10(Number(k));
            var t = log10k + Math.log10(Math.log10(_primo(i + 1)));
            log10Cifras = Math.max(log10Cifras, t) + Math.log10(1 + Math.pow(10, Math.min(log10Cifras, t) - Math.max(log10Cifras, t)));
        }
    });
    if (log10Cifras > Math.log10(_LIMITE_BITS * Math.log10(2))) {
        var cifras = Math.pow(10, log10Cifras);
        var cuantas = cifras < 1e12 ? 'unas ' + Math.round(cifras).toLocaleString('es')
                                    : 'del orden de 10^' + Math.floor(log10Cifras);
        throw new RangeError((quien || 'godel') + ': el número tendría ' + cuantas + ' cifras: demasiado para ' +
                             'calcularlo (sus exponentes, en cambio, se pueden ver: codigos(P), si es un programa)');
    }
    var x = 1n;
    exps.forEach(function (k, i) { if (k > 0n) { x *= BigInt(_primo(i + 1)) ** k; } });
    return x;
}

/**
 * El número de Gödel de una sucesión: [k1, …, kn] = p_1^k1 · p_2^k2 ⋯ p_n^kn. Vale godel(3, 1, 2) o godel([3, 1, 2]).
 * @param {...(number|bigint)} ks - la sucesión
 * @returns {number|bigint}
 */
function godel() {
    var ks = arguments.length === 1 && Array.isArray(arguments[0]) ? arguments[0] : Array.prototype.slice.call(arguments);
    return _sal(_godel(ks.map(function (k) { return _nat(k, 'godel'); }), 'godel'));
}

// los exponentes de x: [(x)_1, …, (x)_Lt(x)] (con los primos que hagan falta, hasta el 100.000)
var _cacheExp = new Map();
function _exponentes(x, quien) {
    if (x <= 1n) { return []; }
    var clave = x.toString(36);
    if (_cacheExp.has(clave)) { return _cacheExp.get(clave); }
    var exps = [], resto = x, demasiado = function () {
        return new RangeError((quien || 'aritmetización') + ': el número tiene un factor primo mayor que p_' +
                              _MAX_INDICE.toLocaleString('es') + ' (sería una sucesión de más de ' +
                              _MAX_INDICE.toLocaleString('es') + ' términos)');
    };
    for (var i = 1; resto > 1n; i++) {
        if (i > _MAX_INDICE) { throw demasiado(); }
        var p = BigInt(_primo(i));
        if (p * p > resto) {                       // lo que queda es primo: su índice, contando primos
            if (resto > BigInt(_primo(_MAX_INDICE))) { throw demasiado(); }
            for (; BigInt(_primo(i)) < resto; i++) { exps.push(0n); }
            exps.push(1n);
            break;
        }
        var k = resto % p === 0n ? _valoracion(resto, p) : 0n;
        if (k > 0n) { resto /= p ** k; }
        exps.push(k);
    }
    if (_cacheExp.size > 200) { _cacheExp.clear(); }
    _cacheExp.set(clave, exps);
    return exps;
}

/**
 * (x)_i: el exponente de p_i en x (la i-ésima componente de la sucesión que codifica x). (x)_i = 0 si p_i no divide a
 * x, y (0)_i = 0.
 * @param {number|bigint} x
 * @param {number} i - la componente (i ≥ 1)
 * @returns {number|bigint}
 */
function componente(x, i) {
    var b = _nat(x, 'componente'), k = _indiceNat(i, 'componente');
    if (k === 0 || b === 0n) { return 0; }
    return _sal(_valoracion(b, BigInt(_primo(k))));
}

/**
 * Lt(x): la longitud de la sucesión que codifica x, el índice del último primo que divide a x (Lt(0) = Lt(1) = 0).
 * @param {number|bigint} x
 * @returns {number}
 */
function Lt(x) { var b = _nat(x, 'Lt'); return b === 0n ? 0 : _exponentes(b, 'Lt').length; }

/**
 * La sucesión que codifica x: [(x)_1, …, (x)_Lt(x)].
 * @param {number|bigint} x
 * @returns {Array}
 */
function sucesion(x) {
    var b = _nat(x, 'sucesion');
    return b === 0n ? [] : _exponentes(b, 'sucesion').map(_sal);
}

// ── La codificación de variables, etiquetas e instrucciones ────────────────────────────────────────────────────────

function _nombreCompleto(t, tipo) {           // 'X' → 'X1', 'Z_{2}' → 'Z2'
    var m = /^\s*([A-Z])_?\{?(\d*)\}?\s*$/.exec(String(t));
    if (!m) { return null; }
    if (m[1] === 'Y') { return tipo === 'variable' && m[2] === '' ? 'Y' : null; }
    var i = m[2] === '' ? 1 : Number(m[2]);
    if (i < 1) { return null; }
    if (tipo === 'variable' && 'XZ'.indexOf(m[1]) < 0) { return null; }
    if (tipo === 'etiqueta' && 'ABCDE'.indexOf(m[1]) < 0) { return null; }
    return m[1] + i;
}
function _visibleA(nombre) { return /^[A-Z]1$/.test(nombre) ? nombre[0] : nombre; }

function _numVar(nombre) {                   // #(Y) = 1, #(X_i) = 2i, #(Z_i) = 2i + 1
    if (nombre === 'Y') { return 1n; }
    var i = BigInt(nombre.slice(1));
    return nombre[0] === 'X' ? 2n * i : 2n * i + 1n;
}
function _numEtiq(nombre) {                  // #(A_i) = 5(i − 1) + 1, …, #(E_i) = 5i
    var i = BigInt(nombre.slice(1));
    return 5n * (i - 1n) + BigInt('ABCDE'.indexOf(nombre[0]) + 1);
}
function _varDeNum(n) {                      // n ≥ 1
    if (n === 1n) { return 'Y'; }
    return (n % 2n === 0n ? 'X' + (n / 2n) : 'Z' + ((n - 1n) / 2n));
}
function _etiqDeNum(n) {                     // n ≥ 1
    var i = (n - 1n) / 5n + 1n;
    return 'ABCDE'[Number((n - 1n) % 5n)] + i;
}

/**
 * #(V): el número de una variable, en el orden Y, X1, Z1, X2, Z2, …: #(Y) = 1, #(X_i) = 2i, #(Z_i) = 2i + 1.
 * @param {string} V - la variable ('Y', 'X', 'X2', 'Z3'…)
 * @returns {number}
 */
function numeroVariable(V) {
    var v = _nombreCompleto(V, 'variable');
    if (!v) { throw new TypeError('numeroVariable: «' + V + '» no es una variable (son Y, X, X2…, Z, Z2…)'); }
    return _sal(_numVar(v));
}
/**
 * #(L): el número de una etiqueta, en el orden A1, B1, C1, D1, E1, A2, …: #(A_i) = 5(i − 1) + 1, …, #(E_i) = 5i.
 * @param {string} L - la etiqueta ('A', 'B', 'E2'…)
 * @returns {number}
 */
function numeroEtiqueta(L) {
    var e = _nombreCompleto(L, 'etiqueta');
    if (!e) { throw new TypeError('numeroEtiqueta: «' + L + '» no es una etiqueta (son A, B, C, D, E, A2, B2…)'); }
    return _sal(_numEtiq(e));
}
/**
 * La variable de número n (n ≥ 1): 1 → Y, 2 → X, 3 → Z, 4 → X2…
 * @param {number|bigint} n
 * @returns {string}
 */
function variableDeNumero(n) {
    var b = _nat(n, 'variableDeNumero');
    if (b === 0n) { throw new RangeError('variableDeNumero: las variables se numeran desde 1'); }
    return _visibleA(_varDeNum(b));
}
/**
 * La etiqueta de número n (n ≥ 1): 1 → A, 2 → B, …, 5 → E, 6 → A2…
 * @param {number|bigint} n
 * @returns {string}
 */
function etiquetaDeNumero(n) {
    var b = _nat(n, 'etiquetaDeNumero');
    if (b === 0n) { throw new RangeError('etiquetaDeNumero: las etiquetas se numeran desde 1'); }
    return _visibleA(_etiqDeNum(b));
}

// #(I) = ⟨a, ⟨b, c⟩⟩ de una instrucción de Goto.js (de las cuatro del lenguaje)
function _numInstr(I) {
    var a = I.etiqueta ? _numEtiq(I.etiqueta) : 0n, c = _numVar(I.v) - 1n, b;
    switch (I.tipo) {
        case 'nula': b = 0n; break;
        case 'incremento': b = 1n; break;
        case 'decremento': b = 2n; break;
        case 'salto': b = _numEtiq(I.l) + 2n; break;
        default: throw new TypeError('«' + _textoI(I) + '» es una MACRO: solo tienen número las cuatro instrucciones del lenguaje');
    }
    return _par(a, _par(b, c));
}
function _textoI(I) {
    var v = I.v ? _visibleA(I.v) : '';
    var e = I.etiqueta ? '[' + _visibleA(I.etiqueta) + '] ' : '';
    switch (I.tipo) {
        case 'nula': return e + v + ' <- ' + v;
        case 'incremento': return e + v + ' <- ' + v + ' + 1';
        case 'decremento': return e + v + ' <- ' + v + ' - 1';
        case 'salto': return e + 'IF ' + v + ' != 0 GOTO ' + _visibleA(I.l);
    }
    return e + (I.texto || I.tipo);
}
function _instrDeNum(n) {                    // la instrucción de número n: {etiqueta, tipo, v, l}
    var a = _izq(n), u = _der(n), b = _izq(u), c = _der(u);
    var I = {etiqueta: a === 0n ? null : _etiqDeNum(a), v: _varDeNum(c + 1n)};
    if (b === 0n) { I.tipo = 'nula'; }
    else if (b === 1n) { I.tipo = 'incremento'; }
    else if (b === 2n) { I.tipo = 'decremento'; }
    else { I.tipo = 'salto'; I.l = _etiqDeNum(b - 2n); }
    return I;
}

/**
 * #(I) = ⟨a, ⟨b, c⟩⟩: el número de una instrucción de GOTO (de las cuatro del lenguaje, con su etiqueta si la tiene):
 * a = #(L) (0 sin etiqueta); c = #(V) − 1; b = 0 (V <- V), 1 (V <- V + 1), 2 (V <- V − 1), #(L') + 2 (IF V != 0 GOTO L').
 * @param {string} instruccion - la instrucción, como se escribe en GOTO ("[B] X <- X - 1")
 * @returns {number|bigint}
 */
function numeroInstruccion(instruccion) {
    var P = _GOTOA.goto(String(instruccion) + (/^\s*(\[[^\]]*\]\s*)?Y\s*(<-|←)\s*Y\s*$/.test(instruccion) ? '\nY <- Y + 1' : ''));
    if (P.instrucciones.length < 1) { throw new SyntaxError('numeroInstruccion: no hay ninguna instrucción'); }
    return _sal(_numInstr(P.instrucciones[0]));
}
/**
 * La instrucción de número n, escrita como en GOTO.
 * @param {number|bigint} n
 * @returns {string}
 */
function instruccionDeNumero(n) { return _textoI(_instrDeNum(_nat(n, 'instruccionDeNumero'))); }

// ── El número de un programa ───────────────────────────────────────────────────────────────────────────────────────

function _programaDe(P, quien) {
    if (typeof P === 'string') { P = _GOTOA.goto(P); }
    if (typeof P !== 'function' || !P.esProgramaGOTO) {
        if (typeof P === 'function' && P.programaGOTO) { P = P.programaGOTO; }     // (una función recursiva)
        else { throw new TypeError(quien + ': hace falta un programa de GOTO (de goto`…`)'); }
    }
    if (_GOTOA.tieneMacros(P)) {
        throw new TypeError(quien + ': el programa tiene MACROS, y solo los programas con las cuatro instrucciones del ' +
                            'lenguaje tienen número: el suyo es el del programa expandido, ' + quien + '(expandir(P))');
    }
    return P;
}

/**
 * Los números de las instrucciones del programa: [#(I_1), …, #(I_n)] (#(P) = [#(I_1), …, #(I_n)] − 1).
 * @param {Function} P - un programa de GOTO sin macros
 * @returns {Array}
 */
function codigos(P) { return _programaDe(P, 'codigos').instrucciones.map(function (I) { return _sal(_numInstr(I)); }); }

/**
 * #(P) = [#(I_1), …, #(I_n)] − 1: el número del programa P (sin macros). Suele ser enorme: si tiene más de un millón
 * de cifras, no se calcula (y se dice cuántas tendría).
 * @param {Function} P - un programa de GOTO sin macros
 * @returns {number|bigint}
 */
function numero(P) {
    var cs = _programaDe(P, 'numero').instrucciones.map(_numInstr);
    return _sal(_godel(cs, 'numero') - 1n);
}

// Las instrucciones del programa y (un número, o un programa): un array de BigInt, #(I_1), …, #(I_k)
var _cacheProg = new Map();
function _codigosDe(y, quien) {
    if (typeof y === 'function' || typeof y === 'string' && !/^\s*\d+\s*$/.test(y)) {
        return _programaDe(y, quien).instrucciones.map(_numInstr);
    }
    return _exponentes(_nat(y, quien) + 1n, quien);
}

/**
 * El programa de número n: el de las instrucciones de números (n + 1)_1, …, (n + 1)_Lt(n+1). Todo número es el de un
 * programa (el 0, el del programa vacío).
 * @param {number|bigint} n
 * @returns {Function} el programa
 */
function programaDeNumero(n) {
    var cs = _exponentes(_nat(n, 'programaDeNumero') + 1n, 'programaDeNumero');
    var lineas = cs.map(function (c) { return _textoI(_instrDeNum(c)); });
    var P = _GOTOA.goto(lineas.join('\n'));
    P.nombre = 'P_' + n;
    return P;
}

// ── Las descripciones instantáneas como números: ⟨i, σ⟩ ───────────────────────────────────────────────────────────

/**
 * INIT^(n)(x1, …, xn) = ⟨1, ∏ p_{2i}^{xi}⟩: la descripción instantánea inicial (instrucción 1; estado [0, x1, 0, x2, …]).
 * @param {...(number|bigint)} xs - las entradas
 * @returns {number|bigint}
 */
function INIT() { return _sal(_init(Array.prototype.slice.call(arguments).map(function (x) { return _nat(x, 'INIT'); }))); }
function _init(xs) {
    var exps = [];
    xs.forEach(function (x, i) { exps[2 * i] = 0n; exps[2 * i + 1] = x; });   // Y, X1, Z1, X2, … : X_i en el lugar 2i
    return _par(1n, _godel(exps, 'INIT'));
}

// Las funciones de la demostración de STP, sobre las instrucciones cs del programa
function _cod(i, cs) { return i >= 1n && i <= BigInt(cs.length) ? cs[Number(i) - 1] : 0n; }       // (y + 1)_i
function _LBL(i, cs) { return _izq(_cod(i, cs)); }
function _VAR(i, cs) { return _der(_der(_cod(i, cs))) + 1n; }
function _INSTR(i, cs) { return _izq(_der(_cod(i, cs))); }
function _LBLp(i, cs) { var b = _INSTR(i, cs); return b >= 2n ? b - 2n : 0n; }                    // LBL'(i, y) = l(r((y+1)_i)) ∸ 2

function _divide(p, s) { return s % p === 0n; }

function _suc(x, cs) {
    var i = _izq(x), s = _der(x), k = BigInt(cs.length);
    var ins = _INSTR(i, cs);
    if (i < 1n || i > k) { return _par(k + 1n, s); }                             // (en otro caso)
    var v = _VAR(i, cs);
    if (v > BigInt(_MAX_INDICE)) { _primo(_MAX_INDICE + 1); }                    // (da el error)
    var p = BigInt(_primo(Number(v)));                                           // p_VAR(i, y)
    // SKIP, INCR, DECR, COND: como en el texto
    if ((ins === 0n && i <= k) || (ins >= 2n && i <= k && !_divide(p, s))) { return _par(i + 1n, s); }
    if (ins === 1n && i <= k) { return _par(i + 1n, s * p); }
    if (ins === 2n && i <= k && _divide(p, s)) { return _par(i + 1n, s / p); }
    if (ins > 2n && i <= k && _divide(p, s)) {
        var L = _LBLp(i, cs);
        for (var j = 1n; j <= k; j++) { if (_LBL(j, cs) === L) { return _par(j, s); } }
    }
    return _par(k + 1n, s);                                                      // en otro caso
}

/**
 * Suc(x, y): la descripción instantánea que sigue a x = ⟨i, σ⟩ en el programa de número y (o el programa mismo).
 * @param {number|bigint} x - la descripción instantánea ⟨i, σ⟩
 * @param {number|bigint|Function} y - el número del programa (o el programa, sin macros)
 * @returns {number|bigint}
 */
function Suc(x, y) { return _sal(_suc(_nat(x, 'Suc'), _codigosDe(y, 'Suc'))); }

/**
 * TERM(x, y): ¿es terminal la descripción instantánea x en el programa y? (l(x) > Lt(y + 1)).
 * @param {number|bigint} x
 * @param {number|bigint|Function} y - el número del programa (o el programa)
 * @returns {boolean}
 */
function TERM(x, y) { return _izq(_nat(x, 'TERM')) > BigInt(_codigosDe(y, 'TERM').length); }

function _argsXYT(args, quien) {             // (x1, …, xn, y, t)
    if (args.length < 3) { throw new TypeError(quien + '(x1, …, xn, y, t): faltan argumentos'); }
    var xs = args.slice(0, -2).map(function (x) { return _nat(x, quien); });
    return {xs: xs, cs: _codigosDe(args[args.length - 2], quien), t: _nat(args[args.length - 1], quien)};
}
function _descinst(xs, cs, t) {
    var x = _init(xs), k = BigInt(cs.length);
    for (var paso = 0n; paso < t; paso++) {
        if (_izq(x) > k) { break; }                // (una terminal es su propia sucesora)
        x = _suc(x, cs);
    }
    return x;
}

/**
 * DESCINST^(n)(x1, …, xn, y, t): la descripción instantánea, como número ⟨i, σ⟩, tras t pasos del programa y con las
 * entradas x1, …, xn (DESCINST(…, 0) = INIT(x1, …, xn); DESCINST(…, t + 1) = Suc(DESCINST(…, t), y)).
 * @param {...(number|bigint|Function)} args - x1, …, xn, y (número o programa), t
 * @returns {number|bigint}
 */
function DESCINST() { var a = _argsXYT(Array.prototype.slice.call(arguments), 'DESCINST'); return _sal(_descinst(a.xs, a.cs, a.t)); }

/**
 * STP^(n)(x1, …, xn, y, t): ¿el programa y, con las entradas x1, …, xn, ha parado en t pasos o menos (hay una
 * computación de longitud ≤ t + 1)? Es primitivo recursivo: siempre responde.
 * @param {...(number|bigint|Function)} args - x1, …, xn, y (número o programa), t
 * @returns {boolean}
 */
function STP() {
    var a = _argsXYT(Array.prototype.slice.call(arguments), 'STP');
    return _izq(_descinst(a.xs, a.cs, a.t)) > BigInt(a.cs.length);
}

/**
 * La descripción instantánea x = ⟨i, σ⟩, escrita como en el capítulo: (i, {X=…, Y=…, Z=…}). Con el programa y (su
 * número, o el programa), escribe todas sus variables, también las que valen 0; sin él, las que no valen 0 (y la Y).
 * @param {number|bigint} x - la descripción instantánea
 * @param {number|bigint|Function} [y] - el programa
 * @returns {string}
 */
function descripcion(x, y) {
    var b = _nat(x, 'descripcion'), i = _izq(b), s = _der(b);
    if (s === 0n) { return '(' + i + ', σ = 0: 0 no es el número de ningún estado)'; }
    // σ = [σ(Y), σ(X1), σ(Z1), σ(X2), …]; las variables que se escriben, por su número #(V)
    var exps = _exponentes(s, 'descripcion'), nums = {1: true};
    exps.forEach(function (k, j) { if (k > 0n) { nums[j + 1] = true; } });
    if (y !== undefined) { _codigosDe(y, 'descripcion').forEach(function (c) { nums[String(_der(_der(c)) + 1n)] = true; }); }
    // escritas como en el capítulo: primero las X, luego Y, luego las Z (cada grupo por su índice)
    var ns = Object.keys(nums).map(Number).sort(function (p, q) {
        var g = function (n) { return n === 1 ? 1 : (n % 2 === 0 ? 0 : 2); };
        return g(p) - g(q) || p - q;
    });
    return '(' + i + ', {' + ns.map(function (n) {
        return _visibleA(_varDeNum(BigInt(n))) + '=' + (exps[n - 1] || 0n);
    }).join(', ') + '})';
}

// ── La forma normal de Kleene y la función universal ───────────────────────────────────────────────────────────────

/**
 * T_n(x1, …, xn, e, z): el predicado de Kleene. z = ⟨m, t⟩ codifica una computación del programa e con las entradas
 * x1, …, xn que ha parado en t pasos con salida m: STP(x, e, r(z)) ∧ (r(DESCINST(x, e, r(z))))_1 = l(z).
 * @param {...(number|bigint|Function)} args - x1, …, xn, e (número o programa), z
 * @returns {boolean}
 */
function T() {
    var a = _argsXYT(Array.prototype.slice.call(arguments), 'T'), z = a.t, t = _der(z);
    var x = _descinst(a.xs, a.cs, t);
    if (_izq(x) <= BigInt(a.cs.length)) { return false; }
    return _valoracion(_der(x), 2n) === _izq(z);
}

/**
 * G = l: de z = ⟨m, t⟩, la salida m.
 * @param {number|bigint} z
 * @returns {number|bigint}
 */
function G(z) { return l(z); }

/**
 * U_n(x1, …, xn, e) ≃ φ_e^(n)(x1, …, xn): la función universal. Simula el programa de número e (o el programa) con las
 * entradas x1, …, xn, paso a paso con los números ⟨i, σ⟩, hasta una descripción terminal, y da (σ)_1, el valor de Y.
 * Si no para en limiteDePasos() pasos, se corta y lo dice.
 * @param {...(number|bigint|Function)} args - x1, …, xn, e
 * @returns {number|bigint}
 */
function U() {
    var args = Array.prototype.slice.call(arguments);
    if (args.length < 2) { throw new TypeError('U(x1, …, xn, e): faltan argumentos'); }
    var xs = args.slice(0, -1).map(function (x) { return _nat(x, 'U'); }), cs = _codigosDe(args[args.length - 1], 'U');
    var x = _init(xs), k = BigInt(cs.length), limite = _GOTOA.limiteDePasos(), pasos = 0;
    while (_izq(x) <= k) {
        if (++pasos > limite) {
            var e = new Error('U(' + xs.join(', ') + ', e): no ha parado en ' + limite.toLocaleString('es') + ' pasos. Puede ' +
                              'que no pare nunca, o que necesite más: limiteDePasos(…). Saber cuál de las dos es el problema de la parada.');
            e.name = 'NoPara';
            throw e;
        }
        x = _suc(x, cs);
    }
    return _sal(_valoracion(_der(x), 2n));
}

/**
 * φ_e^(n): la función recursiva de índice e (la del programa de número e), como función de JavaScript.
 * @param {number|bigint|Function} e - el índice (o el programa)
 * @returns {Function} (x1, …, xn) ↦ U_n(x1, …, xn, e)
 */
function phi(e) {
    var f = function () { return U.apply(null, Array.prototype.slice.call(arguments).concat([e])); };
    Object.defineProperty(f, 'name', {value: 'φ_' + (typeof e === 'function' ? 'P' : String(e))});
    return f;
}
/**
 * φ_e: lo mismo que phi(e).
 * @param {number|bigint|Function} e - el índice (o el programa)
 * @returns {Function}
 */
function φ(e) { return phi(e); }

// ── El teorema de parametrización ──────────────────────────────────────────────────────────────────────────────────

function _s1(m, u, cs) {                     // las instrucciones de Q_u: u veces X_{m+1} <- X_{m+1} + 1 (a_m = 16m + 10), y P
    var am = 16n * m + 10n, r = [];
    for (var i = 0n; i < u; i++) { r.push(am); }
    return r.concat(cs);
}

/**
 * S^m_n(u1, …, un, e): el índice del programa que resulta de fijar las n últimas entradas del programa e a u1, …, un:
 * φ^(m)_{S^m_n(u1, …, un, e)}(x1, …, xm) ≃ φ_e^(m+n)(x1, …, xm, u1, …, un). Se escribe Smn(m, u1, …, un, e).
 * Con un PROGRAMA en lugar de e, da el programa (con números, el número, si no es demasiado grande).
 * @param {number} m - el número de entradas que quedan libres
 * @param {...(number|bigint|Function)} args - u1, …, un, e
 * @returns {number|bigint|Function}
 */
function Smn(m) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (args.length < 2) { throw new TypeError('Smn(m, u1, …, un, e): faltan argumentos'); }
    var M = _nat(m, 'Smn'), e = args[args.length - 1], us = args.slice(0, -1).map(function (u) { return _nat(u, 'Smn'); });
    if (M === 0n) { throw new RangeError('Smn: m ≥ 1'); }
    // S^m_{k+1}(u1, …, u_{k+1}, e) = S^m_k(u1, …, uk, S^{m+k}_1(u_{k+1}, e))
    var cs = _codigosDe(e, 'Smn');
    for (var k = us.length - 1; k >= 0; k--) { cs = _s1(M + BigInt(k), us[k], cs); }
    if (typeof e === 'function') {
        var Q = _GOTOA.goto(cs.map(function (c) { return _textoI(_instrDeNum(c)); }).join('\n'));
        Q.nombre = 'Q';
        return Q;
    }
    return _sal(_godel(cs, 'Smn') - 1n);
}

// (en Node, para las prácticas y las pruebas)
if (typeof module !== "undefined" && module.exports) {
    module.exports = {primo, par, l, r, godel, componente, Lt, sucesion, numeroVariable, numeroEtiqueta, variableDeNumero,
                      etiquetaDeNumero, numeroInstruccion, instruccionDeNumero, codigos, numero, programaDeNumero, INIT,
                      Suc, TERM, DESCINST, STP, descripcion, T, G, U, phi, φ, Smn};
}
