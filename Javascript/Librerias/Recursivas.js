/**
 * Recursivas.js — las funciones recursivas del capítulo «Funciones Recursivas»: definirlas y calcular con ellas.
 *
 * Dos maneras de definir una función, las dos FIELES a las definiciones del texto:
 *
 *     cargar("Recursivas.js")                    // (carga también Goto.js)
 *
 *     // 1. Con las funciones básicas y los operadores, como en el texto: S, O, Π(i, n), C(f, g1, …, gk), R(g, h), μ(f)
 *     const suma = R(Π(1, 1), C(S, Π(3, 3)))
 *     suma(3, 4)                                 // 7
 *
 *     // 2. Con ecuaciones, que se traducen a esos mismos operadores (solo se aceptan las que encajan en un esquema)
 *     const producto = recursiva`
 *       producto(x, 0)   = 0
 *       producto(x, y+1) = suma(producto(x, y), x)
 *     `
 *     mostrar(producto)                          // la definición, R(O, C(suma; Π₃³, Π₁³)) y su clase
 *
 * Y el PUENTE con GOTO: programa(f) es el programa de GOTO que calcula f, construido con los programas de las
 * demostraciones del capítulo (los de las funciones básicas, la composición, la recursión primitiva y la
 * μ-recursión); y una función recursiva se puede usar como macro en un programa de GOTO, por su nombre.
 *
 * LO QUE SE PUEDE SABER Y LO QUE NO: si una función se ha construido sin μ, es primitiva recursiva (y total); con μ, es
 * recursiva (parcial), y si es total o no, en general, NO se puede decidir (veremos que el conjunto de los índices de
 * las funciones totales ni siquiera es recursivamente enumerable). Si un cálculo no acaba en limiteDePasos() pasos, se
 * corta y lo dice; no significa que la función no esté definida ahí.
 */

// Goto.js: la librería de GOTO (en la página, con cargar; en Node, con require)
var _GOTO = (function () {
    if (typeof goto !== 'function' && typeof cargar === 'function') { cargar('Goto.js'); }
    if (typeof goto === 'function') { return {goto: goto, _gotoCon: _gotoCon, limiteDePasos: limiteDePasos}; }
    return require('./Goto.js');
})();

// ── Cómo se escriben: Π₁³, C₂¹ ────────────────────────────────────────────────────────────────────────────────────

var _SUB = '₀₁₂₃₄₅₆₇₈₉', _SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function _sub(n) { return String(n).replace(/\d/g, function (d) { return _SUB[d]; }); }
function _sup(n) { return String(n).replace(/\d/g, function (d) { return _SUP[d]; }); }

// ── Las funciones recursivas: una función de JavaScript que recuerda cómo se ha construido ─────────────────────────
// Su construcción (nodo) es una de:
//     {tipo: 'S'}  {tipo: 'O'}  {tipo: 'Π', i, n}         las funciones básicas
//     {tipo: 'C', f, gs}                                   C(f; g1, …, gk)
//     {tipo: 'R', g, h}  o  {tipo: 'R', a, h}              R(g, h)  (y R(a, h) si n = 0)
//     {tipo: 'μ', f}                                       f_μ
//     {tipo: 'GOTO', P}                                    ψ_P, la función de un programa de GOTO

function _funcion(aridad, nodo, nombre) {
    var F = function () { return _llamar(F, Array.prototype.slice.call(arguments)); };
    F.esFuncionRecursiva = true;
    F.aridad = aridad;
    F.nodo = nodo;
    F.nombre = nombre || null;
    Object.defineProperty(F, 'name', {value: nombre || _termino(F, false, true)});
    F.toString = function () { return _termino(F, false, true); };
    F.describir = function () { return _describir(F); };
    // (para que Goto.js la use como macro: W <- f(V1, …, Vn))
    Object.defineProperty(F, 'programaGOTO', {get: function () { return programa(F); }});
    return F;
}

function _esFuncion(f) { return typeof f === 'function' && f.esFuncionRecursiva === true; }
function _comprobarFuncion(f, quien) {
    if (!_esFuncion(f)) { throw new TypeError(quien + ': hace falta una función recursiva (S, O, Π(i, n), C, R, μ o recursiva`…`)'); }
}

/**
 * La función sucesor, S(x) = x + 1.
 * @type {Function}
 */
var S = _funcion(1, {tipo: 'S'}, 'S');

/**
 * La función idénticamente nula, O(x) = 0.
 * @type {Function}
 */
var O = _funcion(1, {tipo: 'O'}, 'O');

var _proyecciones = {};
/**
 * La proyección Π_i^n(x1, …, xn) = xi.
 * @param {number} i - qué argumento (1 ≤ i ≤ n)
 * @param {number} n - la aridad
 * @returns {Function} Π_i^n
 */
function Π(i, n) {
    if (!Number.isInteger(n) || n < 1 || !Number.isInteger(i) || i < 1 || i > n) {
        throw new RangeError('Π(i, n): hace falta 1 ≤ i ≤ n, y es i = ' + i + ', n = ' + n);
    }
    var clave = i + ',' + n;
    return _proyecciones[clave] || (_proyecciones[clave] = _funcion(n, {tipo: 'Π', i: i, n: n}, 'Π' + _sub(i) + _sup(n)));
}
/**
 * La proyección Π_i^n (lo mismo que Π, sin la letra griega).
 * @param {number} i - qué argumento (1 ≤ i ≤ n)
 * @param {number} n - la aridad
 * @returns {Function} Π_i^n
 */
function Pi(i, n) { return Π(i, n); }

/**
 * La composición C(f; g1, …, gk): con f k-aria y g1, …, gk n-arias, la función n-aria
 * h(x) ≃ f(g1(x), …, gk(x)).
 * @param {Function} f - la función de fuera, k-aria
 * @param {...Function} gs - g1, …, gk, todas n-arias
 * @returns {Function} C(f; g1, …, gk)
 */
function C(f) {
    var gs = Array.prototype.slice.call(arguments, 1);
    _comprobarFuncion(f, 'C');
    gs.forEach(function (g) { _comprobarFuncion(g, 'C'); });
    if (gs.length === 0) { throw new TypeError('C(f; g1, …, gk): faltan las g'); }
    if (f.aridad !== gs.length) {
        throw new TypeError('C(f; g1, …, gk): ' + _nombre(f) + ' es ' + f.aridad + '-aria, y le llegan ' + gs.length + ' funciones');
    }
    var n = gs[0].aridad;
    gs.forEach(function (g) {
        if (g.aridad !== n) { throw new TypeError('C(f; g1, …, gk): las g han de tener la misma aridad (' + _nombre(gs[0]) + ' es ' + n + '-aria y ' + _nombre(g) + ', ' + g.aridad + '-aria)'); }
    });
    return _funcion(n, {tipo: 'C', f: f, gs: gs});
}

/**
 * La recursión primitiva R(g, h): con g n-aria y h (n+2)-aria, la función (n+1)-aria f dada por
 * f(x, 0) ≃ g(x) y f(x, y+1) ≃ h(x, y, f(x, y)). Si n = 0, en lugar de g va un número a: f(0) = a.
 * @param {Function|number} g - la función del caso 0 (o el número a, si n = 0)
 * @param {Function} h - la función del paso, (n+2)-aria
 * @returns {Function} R(g, h)
 */
function R(g, h) {
    _comprobarFuncion(h, 'R');
    if (typeof g === 'number') {
        if (!Number.isInteger(g) || g < 0) { throw new TypeError('R(a, h): a ha de ser un número natural'); }
        if (h.aridad !== 2) { throw new TypeError('R(a, h): h ha de ser 2-aria (es ' + h.aridad + '-aria)'); }
        return _funcion(1, {tipo: 'R', a: g, h: h});
    }
    _comprobarFuncion(g, 'R');
    if (h.aridad !== g.aridad + 2) {
        throw new TypeError('R(g, h): si g es ' + g.aridad + '-aria, h ha de ser ' + (g.aridad + 2) + '-aria (y es ' + h.aridad + '-aria)');
    }
    return _funcion(g.aridad + 1, {tipo: 'R', g: g, h: h});
}

/**
 * La μ-recursión: con f (n+1)-aria, la función n-aria f_μ(x) = el menor y tal que f(x, y) = 0 y f(x, z) está
 * definida para todo z < y (si no hay tal y, no está definida). Se calcula buscando: y = 0, 1, 2…
 * @param {Function} f - la función, (n+1)-aria
 * @returns {Function} f_μ
 */
function μ(f) {
    _comprobarFuncion(f, 'μ');
    if (f.aridad < 2) { throw new TypeError('μ(f): f ha de tener al menos 2 argumentos (f_μ tiene uno menos)'); }
    return _funcion(f.aridad - 1, {tipo: 'μ', f: f});
}
/**
 * La μ-recursión (lo mismo que μ, sin la letra griega).
 * @param {Function} f - la función, (n+1)-aria
 * @returns {Function} f_μ
 */
function mu(f) { return μ(f); }

// ── Cómo se escribe una función: su construcción ──────────────────────────────────────────────────────────────────

function _nombre(f) { return f.nombre || _termino(f, false, true); }

function _termino(F, completo, raiz) {
    if (!raiz && F.nombre && !(completo && !/^(S|O|Π.*)$/.test(F.nombre))) { return F.nombre; }
    var n = F.nodo, t = function (g) { return _termino(g, completo, false); };
    switch (n.tipo) {
        case 'S': return 'S';
        case 'O': return 'O';
        case 'Π': return 'Π' + _sub(n.i) + _sup(n.n);
        case 'C': return 'C(' + t(n.f) + '; ' + n.gs.map(t).join(', ') + ')';
        case 'R': return 'R(' + (n.g ? t(n.g) : String(n.a)) + ', ' + t(n.h) + ')';
        case 'μ': return 'μ(' + t(n.f) + ')';
        case 'GOTO': return F.nombre || 'ψ_P';
    }
    return '?';
}

/**
 * La construcción de f con las funciones básicas y los operadores C, R y μ, como en el texto:
 * termino(suma) = "R(Π₁¹, C(S; Π₃³))". Las funciones con nombre que usa aparecen por su nombre; con completo = true,
 * también se escriben las suyas, hasta las funciones básicas.
 * @param {Function} f - una función recursiva
 * @param {boolean} [completo] - escribir también la construcción de las funciones con nombre
 * @returns {string}
 */
function termino(f, completo) { _comprobarFuncion(f, 'termino'); return _termino(f, !!completo, true); }

function _usaMu(F, vistos) {
    vistos = vistos || [];
    if (vistos.indexOf(F) >= 0) { return false; }
    vistos.push(F);
    var n = F.nodo;
    switch (n.tipo) {
        case 'μ': case 'GOTO': return true;
        case 'C': return _usaMu(n.f, vistos) || n.gs.some(function (g) { return _usaMu(g, vistos); });
        case 'R': return (n.g ? _usaMu(n.g, vistos) : false) || _usaMu(n.h, vistos);
    }
    return false;
}

function _usaGoto(F, vistos) {
    vistos = vistos || [];
    if (vistos.indexOf(F) >= 0) { return false; }
    vistos.push(F);
    var n = F.nodo;
    switch (n.tipo) {
        case 'GOTO': return true;
        case 'μ': return _usaGoto(n.f, vistos);
        case 'C': return _usaGoto(n.f, vistos) || n.gs.some(function (g) { return _usaGoto(g, vistos); });
        case 'R': return (n.g ? _usaGoto(n.g, vistos) : false) || _usaGoto(n.h, vistos);
    }
    return false;
}

/**
 * ¿Se ha construido f sin μ (con las funciones básicas, la composición y la recursión primitiva)? Si es así, f es
 * primitiva recursiva (y total). (Una función construida con μ puede ser primitiva recursiva igualmente, pero eso no
 * se ve en su construcción.)
 * @param {Function} f - una función recursiva
 * @returns {boolean}
 */
function esPrimitivaRecursiva(f) { _comprobarFuncion(f, 'esPrimitivaRecursiva'); return !_usaMu(f); }

/**
 * La clase de f según su construcción: «primitiva recursiva» si no usa μ; «recursiva (parcial)» si la usa (si es total
 * o no, en general, no se puede decidir).
 * @param {Function} f - una función recursiva
 * @returns {string}
 */
function clase(f) {
    _comprobarFuncion(f, 'clase');
    if (!_usaMu(f)) { return 'primitiva recursiva (construida sin μ): está en 𝒫ℛ, y es total'; }
    if (_usaGoto(f)) { return 'parcial computable (usa un programa de GOTO): está en 𝒫; si es total o no, en general no se puede decidir'; }
    return 'recursiva (construida con μ): está en 𝒫; si es total o no, en general no se puede decidir';
}

/**
 * La aridad de f: cuántos argumentos tiene.
 * @param {Function} f - una función recursiva
 * @returns {number}
 */
function aridad(f) { _comprobarFuncion(f, 'aridad'); return f.aridad; }

function _describir(F) {
    var total = !_usaMu(F);
    var tipo = 'ℕ' + (F.aridad > 1 ? _sup(F.aridad) : '') + (total ? ' → ℕ' : ' ⇢ ℕ');
    var lineas = [_nombre(F) + ': ' + tipo];
    if (F.ecuaciones) { F.ecuaciones.forEach(function (e) { lineas.push('  ' + e); }); }
    if (F.nombre && F.nodo.tipo !== 'GOTO' && !/^(S|O|Π.*)$/.test(F.nombre)) { lineas.push('  ' + F.nombre + ' = ' + _termino(F, false, true)); }
    lineas.push('  ' + clase(F));
    return lineas.join('\n');
}

// ── Calcular: la definición de cada operador, tal cual ─────────────────────────────────────────────────────────────

function _noTermina(llamada, pasos) {
    var e = new Error(llamada + ': no ha terminado en ' + pasos.toLocaleString('es') + ' pasos. Puede que no esté ' +
                      'definida (' + llamada + '↑: una búsqueda de μ que no acaba) o que necesite más: limiteDePasos(…).');
    e.name = 'NoTermina';
    return e;
}

function _llamar(F, xs) {
    xs.forEach(function (x) {
        if (typeof x !== 'number' || !Number.isInteger(x) || x < 0) {
            throw new TypeError(_nombre(F) + ': los argumentos son números naturales, y ' + String(x) + ' no lo es');
        }
    });
    if (xs.length !== F.aridad) {
        throw new TypeError(_nombre(F) + ' es ' + F.aridad + '-aria, y recibe ' + xs.length + ' argumento' + (xs.length === 1 ? '' : 's'));
    }
    var ctx = {pasos: 0, limite: _GOTO.limiteDePasos(), llamada: _nombre(F) + '(' + xs.join(', ') + ')'};
    return _evaluar(F, xs, ctx);
}

// Cada paso es evaluar una función (básica o construida). La composición es ESTRICTA: si alguna g_i no está definida,
// la composición tampoco (aunque f no use ese argumento), como dice ≃ en su definición.
function _evaluar(F, xs, ctx) {
    if (++ctx.pasos > ctx.limite) { throw _noTermina(ctx.llamada, ctx.limite); }
    var n = F.nodo;
    switch (n.tipo) {
        case 'S': return xs[0] + 1;
        case 'O': return 0;
        case 'Π': return xs[n.i - 1];
        case 'C': {                                       // h(x) ≃ f(g1(x), …, gk(x))
            var vs = n.gs.map(function (g) { return _evaluar(g, xs, ctx); });
            return _evaluar(n.f, vs, ctx);
        }
        case 'R': {                                       // f(x, 0) ≃ g(x);  f(x, t+1) ≃ h(x, t, f(x, t))
            var x = xs.slice(0, -1), y = xs[xs.length - 1];
            var v = n.g ? _evaluar(n.g, x, ctx) : n.a;
            for (var t = 0; t < y; t++) { v = _evaluar(n.h, x.concat([t, v]), ctx); }
            return v;
        }
        case 'μ': {                                       // el menor y con f(x, y) = 0 (buscando y = 0, 1, 2…)
            for (var z = 0; ; z++) {
                if (_evaluar(n.f, xs.concat([z]), ctx) === 0) { return z; }
            }
        }
        case 'GOTO': return n.P.apply(null, xs);
    }
    throw new Error('construcción desconocida');
}

// ── Las ecuaciones ─────────────────────────────────────────────────────────────────────────────────────────────────

function _errorEc(linea, porque) { return new SyntaxError('«' + linea.trim() + '»: ' + porque); }

var _LETRA = 'A-Za-z_\\u00C0-\\u024F';
var _TOKEN = new RegExp('\\s*(μ|[' + _LETRA + '][' + _LETRA + '\\d]*|\\d+|[()\\[\\],=+])', 'y');

function _tokens(linea) {
    var ts = [], m;
    _TOKEN.lastIndex = 0;
    while (_TOKEN.lastIndex < linea.length) {
        var antes = _TOKEN.lastIndex;
        m = _TOKEN.exec(linea);
        if (!m) {
            var resto = linea.slice(antes).trim();
            if (resto === '') { break; }
            throw _errorEc(linea, 'no entiendo «' + resto[0] + '»');
        }
        ts.push(m[1] === 'mu' ? 'μ' : m[1]);
    }
    return ts;
}

// Lee una ecuación: nombre(p1, …, pn) = expresión. Los parámetros: variables, y el último puede ser 0 o y+1.
function _leerEcuacion(linea) {
    var ts = _tokens(linea), k = 0;
    var ver = function () { return ts[k]; };
    var tomar = function (esperado) {
        var t = ts[k++];
        if (esperado !== undefined && t !== esperado) {
            throw _errorEc(linea, 'esperaba «' + esperado + '»' + (t === undefined ? ' al final' : ' y hay «' + t + '»'));
        }
        return t;
    };
    var esNombre = function (t) { return t !== undefined && new RegExp('^[' + _LETRA + ']').test(t) && t !== 'μ'; };
    var nombre = tomar();
    if (!esNombre(nombre)) { throw _errorEc(linea, 'una ecuación empieza por la función que define: f(x, y) = …'); }
    tomar('(');
    var params = [];
    while (true) {
        var p = tomar();
        if (p === '0') { params.push({cero: true}); }
        else if (esNombre(p)) {
            if (ver() === '+') { tomar('+'); tomar('1'); params.push({mas1: p}); }
            else { params.push({v: p}); }
        } else { throw _errorEc(linea, 'los argumentos de la izquierda son variables (y el último puede ser 0 o y+1)'); }
        if (ver() === ',') { tomar(','); continue; }
        tomar(')');
        break;
    }
    tomar('=');
    function expresion() {
        var e = atomo();
        while (ver() === '+') {
            tomar('+');
            if (ver() !== '1') {
                throw _errorEc(linea, 'solo se puede sumar 1 (es S): para sumar dos cosas, define la suma y escribe suma(a, b)');
            }
            tomar('1');
            e = {t: 'suc', e: e};
        }
        return e;
    }
    function mu() {                                     // μy[e = 0], μy(e = 0) o (μy)(e = 0)
        var v = tomar();
        if (!esNombre(v)) { throw _errorEc(linea, 'tras μ va la variable de la búsqueda: μy[f(x, y) = 0]'); }
        return v;
    }
    function cuerpoMu(v) {
        var abre = tomar();
        if (abre !== '[' && abre !== '(') { throw _errorEc(linea, 'tras μ' + v + ' va [… = 0]'); }
        var e = expresion();
        tomar('='); tomar('0');
        tomar(abre === '[' ? ']' : ')');
        return {t: 'mu', v: v, e: e};
    }
    function atomo() {
        var t = tomar();
        if (t === undefined) { throw _errorEc(linea, 'falta algo al final'); }
        if (/^\d+$/.test(t)) { return {t: 'num', k: Number(t)}; }
        if (t === 'μ') { return cuerpoMu(mu()); }
        if (t === '(') {
            if (ver() === 'μ') { tomar('μ'); var v = mu(); tomar(')'); return cuerpoMu(v); }
            var e = expresion(); tomar(')'); return e;
        }
        if (esNombre(t)) {
            if (ver() !== '(') { return {t: 'var', nombre: t}; }
            tomar('(');
            var args = [];
            if (ver() !== ')') {
                while (true) { args.push(expresion()); if (ver() === ',') { tomar(','); continue; } break; }
            }
            tomar(')');
            return {t: 'llamada', nombre: t, args: args};
        }
        throw _errorEc(linea, 'no esperaba «' + t + '»');
    }
    var derecha = expresion();
    if (k < ts.length) { throw _errorEc(linea, 'sobra «' + ts.slice(k).join(' ') + '»'); }
    return {nombre: nombre, params: params, derecha: derecha, texto: linea.trim().replace(/\s+/g, ' ')};
}

function _aparece(e, nombre) {
    switch (e.t) {
        case 'llamada': return e.nombre === nombre || e.args.some(function (a) { return _aparece(a, nombre); });
        case 'suc': return _aparece(e.e, nombre);
        case 'mu': return _aparece(e.e, nombre);
    }
    return false;
}

// Las constantes, como en el lema de la función constante: C_0^n = C(O; Π_1^n) (y C_0^1 = O), C_{a+1}^n = C(S; C_a^n)
var _constantes = {};
function _constante(a, n) {
    var clave = a + ',' + n;
    if (_constantes[clave]) { return _constantes[clave]; }
    var f;
    if (a === 0) { f = n === 1 ? O : _funcion(n, {tipo: 'C', f: O, gs: [Π(1, n)]}, 'C' + _sub(0) + _sup(n)); }
    else { f = _funcion(n, {tipo: 'C', f: S, gs: [_constante(a - 1, n)]}, 'C' + _sub(a) + _sup(n)); }
    return (_constantes[clave] = f);
}

// Busca una función por su nombre: las del mismo bloque, S y O, y las de la página (las de otros bloques)
function _buscar(nombre, locales, linea) {
    if (locales[nombre]) { return locales[nombre]; }
    if (nombre === 'S') { return S; }
    if (nombre === 'O') { return O; }
    var f = (typeof globalThis !== 'undefined') ? globalThis[nombre] : undefined;
    if (f === undefined) {
        try { f = (0, eval)('typeof ' + nombre + ' === "undefined" ? undefined : ' + nombre); } catch (e) { f = undefined; }
    }
    if (_esFuncion(f)) { return f; }
    if (typeof f === 'function' && f.esProgramaGOTO) { return f; }       // (un programa de GOTO: su función ψ_P)
    throw _errorEc(linea, '«' + nombre + '» no es una función definida (ni aquí antes, ni en un bloque anterior)');
}

// Traduce una expresión con las variables `params` a una función de aridad params.length (con C, Π, S y constantes)
function _traducir(e, params, locales, linea, arriba) {
    var n = params.length;
    switch (e.t) {
        case 'var': {
            var i = params.indexOf(e.nombre);
            if (i < 0) { throw _errorEc(linea, '«' + e.nombre + '» no es una variable de la izquierda'); }
            return Π(i + 1, n);
        }
        case 'num': return _constante(e.k, n);
        case 'suc': return C(S, _traducir(e.e, params, locales, linea));
        case 'mu': {
            if (params.indexOf(e.v) >= 0) { throw _errorEc(linea, 'la variable de μ, «' + e.v + '», ya es un argumento'); }
            return μ(_traducir(e.e, params.concat([e.v]), locales, linea, true));
        }
        case 'llamada': {
            var f = _buscar(e.nombre, locales, linea);
            if (f.esProgramaGOTO) {
                f = _funcion(e.args.length, {tipo: 'GOTO', P: f}, e.nombre);
            }
            if (f.aridad !== e.args.length) {
                throw _errorEc(linea, e.nombre + ' es ' + f.aridad + '-aria, y aquí recibe ' + e.args.length + ' argumento' + (e.args.length === 1 ? '' : 's'));
            }
            // f(x1, …, xn) con justo las variables de la izquierda, en su orden, como TODA la expresión (de la ecuación
            // o de la μ): es f misma (C(f; Π₁ⁿ, …, Πₙⁿ) = f), y g(x) = μy[f(x, y) = 0] queda μ(f). Como argumento de
            // otra función se escribe como en el texto: C(∸; Π₁², Π₂²)
            if (arriba && f.aridad === n && e.args.every(function (a, k) { return a.t === 'var' && a.nombre === params[k]; })) { return f; }
            var gs = e.args.map(function (a) { return _traducir(a, params, locales, linea); });
            return C.apply(null, [f].concat(gs));
        }
    }
    throw _errorEc(linea, 'expresión desconocida');
}

function _definir(nombre, ecs, locales) {
    var texto = ecs.map(function (q) { return q.texto; });
    var vars = function (q) { return q.params.slice(0, -1); };
    var todasVariables = function (ps) { return ps.every(function (p) { return p.v !== undefined; }); };
    var distintas = function (xs, linea) {
        xs.forEach(function (x, k) { if (xs.indexOf(x) !== k) { throw _errorEc(linea, 'la variable «' + x + '» está dos veces a la izquierda'); } });
    };
    var f;
    if (ecs.length === 1) {
        var q = ecs[0];
        if (!todasVariables(q.params)) {
            throw _errorEc(q.texto, 'una ecuación con 0 o y+1 a la izquierda es media recursión: faltan sus dos casos, ' +
                                    nombre + '(…, 0) = … y ' + nombre + '(…, y+1) = …');
        }
        var xs = q.params.map(function (p) { return p.v; });
        distintas(xs, q.texto);
        if (_aparece(q.derecha, nombre)) {
            throw _errorEc(q.texto, nombre + ' aparece a los dos lados: si es una recursión primitiva, escribe sus dos ecuaciones, ' +
                                    nombre + '(…, 0) = … y ' + nombre + '(…, y+1) = …');
        }
        f = _traducir(q.derecha, xs, locales, q.texto, true);
        f = _funcion(f.aridad, f.nodo, nombre);
    } else if (ecs.length === 2) {
        var base = ecs.find(function (q) { return q.params[q.params.length - 1].cero; });
        var paso = ecs.find(function (q) { return q.params[q.params.length - 1].mas1; });
        if (!base || !paso) {
            throw _errorEc(ecs[1].texto, 'las dos ecuaciones de una recursión primitiva son ' + nombre + '(…, 0) = … y ' + nombre +
                                         '(…, y+1) = …: la recursión es sobre el ÚLTIMO argumento');
        }
        [base, paso].forEach(function (q) {
            if (!todasVariables(vars(q))) { throw _errorEc(q.texto, 'solo el último argumento puede ser 0 o y+1 (la recursión es sobre el último)'); }
        });
        var xb = vars(base).map(function (p) { return p.v; }), xp = vars(paso).map(function (p) { return p.v; });
        if (xb.join() !== xp.join()) { throw _errorEc(paso.texto, 'las dos ecuaciones han de usar las mismas variables (' + xb.join(', ') + ')'); }
        var y = paso.params[paso.params.length - 1].mas1;
        distintas(xb.concat([y]), paso.texto);
        if (_aparece(base.derecha, nombre)) { throw _errorEc(base.texto, 'en el caso 0, ' + nombre + ' no puede aparecer a la derecha'); }
        // en el paso, f solo puede aparecer como f(x1, …, xn, y): ese valor es el último argumento de h
        var Z = '\u0000f';
        var sustituir = function (e) {
            switch (e.t) {
                case 'llamada':
                    if (e.nombre === nombre) {
                        var bien = e.args.length === xb.length + 1 &&
                                   e.args.every(function (a, k) { return a.t === 'var' && a.nombre === xb.concat([y])[k]; });
                        if (!bien) {
                            throw _errorEc(paso.texto, 'a la derecha, ' + nombre + ' solo puede aparecer como ' + nombre + '(' + xb.concat([y]).join(', ') +
                                                       '): con otros argumentos no es una recursión primitiva');
                        }
                        return {t: 'var', nombre: Z};
                    }
                    return {t: 'llamada', nombre: e.nombre, args: e.args.map(sustituir)};
                case 'suc': return {t: 'suc', e: sustituir(e.e)};
                case 'mu': return {t: 'mu', v: e.v, e: sustituir(e.e)};
            }
            return e;
        };
        var h = _traducir(sustituir(paso.derecha), xb.concat([y, Z]), locales, paso.texto, true);
        if (xb.length === 0) {
            if (base.derecha.t !== 'num') { throw _errorEc(base.texto, 'con un solo argumento, el caso 0 es un número: ' + nombre + '(0) = a'); }
            f = R(base.derecha.k, h);
        } else {
            f = R(_traducir(base.derecha, xb, locales, base.texto, true), h);
        }
        f = _funcion(f.aridad, f.nodo, nombre);
    } else {
        throw _errorEc(ecs[2].texto, nombre + ' tiene ' + ecs.length + ' ecuaciones: una función se define con una ecuación ' +
                                     '(composición o μ) o con dos (recursión primitiva)');
    }
    f.ecuaciones = texto;
    return f;
}

/**
 * Funciones recursivas definidas con ECUACIONES, una por línea, entre comillas invertidas: recursiva`…`. Cada función
 * se define con una ecuación, f(x, y) = expresión (composición; con μy[… = 0], μ-recursión), o con dos, f(x, 0) = …
 * y f(x, y+1) = … (recursión primitiva, sobre el último argumento, con f solo como f(x, y) a la derecha). En las
 * expresiones: las variables de la izquierda, números, S, O, las funciones definidas antes (aquí o en otro bloque) y
 * «+ 1». Se traducen a C, R, μ, Π y las constantes, como en el texto. Lo que se escribe tras # o // es un comentario.
 * @param {string} texto - las ecuaciones
 * @returns {Function|Object} la función (o, si se definen varias, un objeto con todas, por su nombre)
 */
function recursiva(texto) {
    if (Array.isArray(texto) && texto.raw) {
        var trozos = texto.raw, valores = Array.prototype.slice.call(arguments, 1);
        texto = trozos.reduce(function (t, s, i) { return t + s + (i < valores.length ? String(valores[i]) : ''); }, '');
    }
    var orden = [], grupos = {};
    String(texto).split(/\r?\n/).forEach(function (l) {
        l = l.replace(/(#|\/\/).*$/, '');
        if (l.trim() === '') { return; }
        var q = _leerEcuacion(l);
        if (!grupos[q.nombre]) { grupos[q.nombre] = []; orden.push(q.nombre); }
        grupos[q.nombre].push(q);
    });
    if (!orden.length) { throw new SyntaxError('recursiva: no hay ninguna ecuación'); }
    var locales = {};
    orden.forEach(function (nombre) { locales[nombre] = _definir(nombre, grupos[nombre], locales); });
    return orden.length === 1 ? locales[orden[0]] : locales;
}

// ── El puente: el programa de GOTO de una función recursiva ──────────────────────────────────────────────────────

var _programas = typeof WeakMap === 'function' ? new WeakMap() : null;

/**
 * El programa de GOTO que calcula f, construido como en las demostraciones del capítulo: el de cada función básica
 * (Y <- 0, Y <- X_i, Y <- X; Y <- Y + 1) y, para C, R y μ, los programas que usan como macros los de sus funciones.
 * @param {Function} f - una función recursiva
 * @returns {Function} el programa P, con ψ_P^(n) = f
 */
function programa(f) {
    _comprobarFuncion(f, 'programa');
    if (_programas && _programas.has(f)) { return _programas.get(f); }
    var n = f.nodo, ar = f.aridad, P;
    var xs = function (k) { var r = []; for (var i = 1; i <= k; i++) { r.push('X' + i); } return r; };
    switch (n.tipo) {
        case 'S': P = _GOTO.goto('Y <- X\nY <- Y + 1'); break;
        case 'O': P = _GOTO.goto('Y <- 0'); break;
        case 'Π': P = _GOTO.goto('Y <- X' + n.i); break;
        case 'C': {                // Z_j <- g_j(X1, …, Xn);  Y <- f(Z1, …, Zk)
            var lineas = [], entorno = {f: programa(n.f)};
            n.gs.forEach(function (g, j) {
                entorno['g' + (j + 1)] = programa(g);
                lineas.push('Z' + (j + 1) + ' <- g' + (j + 1) + '(' + xs(ar).join(', ') + ')');
            });
            lineas.push('Y <- f(' + n.gs.map(function (_, j) { return 'Z' + (j + 1); }).join(', ') + ')');
            P = _GOTO._gotoCon(lineas.join('\n'), entorno);
            break;
        }
        case 'R': {                // el programa de la recursión primitiva del capítulo
            var m = ar - 1, x = xs(m), xn1 = 'X' + ar;
            P = _GOTO._gotoCon([
                n.g ? 'Y <- g(' + x.join(', ') + ')' : 'Y <- ' + n.a,
                '[A] IF ' + xn1 + ' = 0 GOTO E',
                'Z2 <- Y',
                'Y <- h(' + x.concat(['Z', 'Z2']).join(', ') + ')',
                'Z <- Z + 1',
                xn1 + ' <- ' + xn1 + ' - 1',
                'GOTO A'
            ].join('\n'), n.g ? {g: programa(n.g), h: programa(n.h)} : {h: programa(n.h)});
            break;
        }
        case 'μ':                  // el de la μ-recursión: Y recorre 0, 1, 2… hasta que f(X1, …, Xn, Y) = 0
            P = _GOTO._gotoCon([
                '[A] Z2 <- f(' + xs(ar).concat(['Y']).join(', ') + ')',
                '    IF Z2 != 0 GOTO B',
                '    GOTO E',
                '[B] Y <- Y + 1',
                '    GOTO A'
            ].join('\n'), {f: programa(n.f)});
            break;
        case 'GOTO': P = n.P; break;
    }
    P.nombre = _nombre(f);
    if (_programas) { _programas.set(f, P); }
    return P;
}

// (en Node, para las prácticas y las pruebas: const Rec = require("../../Librerias/Recursivas.js"))
if (typeof module !== "undefined" && module.exports) {
    module.exports = {S, O, Π, Pi, C, R, μ, mu, termino, esPrimitivaRecursiva, clase, aridad, recursiva, programa};
}
