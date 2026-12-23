/**
 * Listas.js — el lenguaje GOTO de listas (GOTO-L) del capítulo «Programas sobre Listas»: listas, programas que las
 * transforman, el código de un programa (que es otra lista), el programa universal, la parametrización y el teorema
 * de recursión, todo ejecutable.
 *
 *     cargar("Listas.js")                        // (carga también Goto.js)
 *     const rev = gotoL`
 *           Z <- X
 *       [A] IF Z = nil GOTO E
 *           Y <- cons(hd(Z), Y)
 *           Z <- tl(Z)
 *           GOTO A
 *     `
 *     rev([1, 2, 3])                              // [3, 2, 1]
 *     traza(rev, [1, 2])                          // la computación, paso a paso
 *     codigoDe(rev)                               // ⌜rev⌝: el programa, como una lista
 *     universal(codigoDe(rev), lista([1, 2, 3]))  // lo mismo, calculado por el programa universal (escrito en GOTO-L)
 *
 * LOS VALORES son listas (árboles binarios): nil, y cons(a, b) con a y b listas; hd(nil) = tl(nil) = nil. Una lista
 * [a1, …, ak] es cons(a1, cons(a2, … cons(ak, nil))), y el NUMERAL n es la lista de n nil: [nil, …, nil]. Se escriben
 * así: nil; un numeral n ≥ 1, con su número (2 es [nil, nil]); y las demás listas, con corchetes ([1, nil, [2]]), o
 * como cons(a, b) si no acaban en nil. Al llamar a un programa, los números de JavaScript se convierten en numerales y
 * los arrays en listas.
 *
 * FIEL AL TEXTO: el intérprete solo ejecuta las cuatro instrucciones del lenguaje (V <- cons(U, W), V <- hd(U),
 * V <- tl(U) e IF V != nil GOTO L), con la semántica de «sucesor»; todo lo demás (GOTO L, V <- nil, V <- U,
 * IF V = nil GOTO L, las expresiones como V <- cons(hd(U), [1, W]) y las llamadas W <- f(V1, …, Vn) a otros
 * programas) son MACROS, que se expanden antes, una a una, como en la sección «Macros» del capítulo de Programas.
 *
 * Las funciones mostrar, traza, expandir, expandirUna, computacion, longitud, variables, tieneMacros, estadoInicial,
 * esTerminal, sucesor y psi valen para los dos lenguajes: con un programa de GOTO, hacen lo de Goto.js. El límite de
 * pasos es el mismo: limiteDePasos().
 */

// Goto.js: la librería de GOTO (en la página, con cargar; en Node, con require). Sus funciones se guardan aquí antes de
// que esta librería ponga, con el mismo nombre, las que sirven para los dos lenguajes.
var _LG = (function () {
    if (typeof goto !== 'function' && typeof cargar === 'function') { cargar('Goto.js'); }
    if (typeof goto === 'function') {
        return {goto: goto, mostrar: mostrar, longitud: longitud, variables: variables, tieneMacros: tieneMacros,
                expandirUna: expandirUna, expandir: expandir, estadoInicial: estadoInicial, esTerminal: esTerminal,
                sucesor: sucesor, limiteDePasos: limiteDePasos, computacion: computacion, traza: traza, psi: psi};
    }
    return require('./Goto.js');
})();

// ── Los valores: nil y cons ────────────────────────────────────────────────────────────────────────────────────────

function _LNil() {}
function _LPar(a, b) { this.hd = a; this.tl = b; Object.freeze(this); }

/**
 * La lista vacía, nil (el árbol sin nada).
 * @type {Object}
 */
var nil = new _LNil();
Object.freeze(nil);

function _esValor(v) { return v === nil || v instanceof _LPar; }

/**
 * cons(a, b): la lista que tiene a como cabeza y b como cola (el par de a y b).
 * @param {*} a - una lista (o un número o un array, que se convierten)
 * @param {*} b - una lista (o un número o un array, que se convierten)
 * @returns {Object} cons(a, b)
 */
function cons(a, b) { return new _LPar(valor(a), valor(b)); }

/**
 * hd(v): la cabeza de v (si v = cons(a, b), a); hd(nil) = nil.
 * @param {*} v - una lista
 * @returns {Object}
 */
function hd(v) { v = valor(v); return v === nil ? nil : v.hd; }

/**
 * tl(v): la cola de v (si v = cons(a, b), b); tl(nil) = nil.
 * @param {*} v - una lista
 * @returns {Object}
 */
function tl(v) { v = valor(v); return v === nil ? nil : v.tl; }

var _LMAX_NUMERAL = 10000000;

/**
 * El numeral n: la lista de n nil, [nil, …, nil] (el 0 es nil).
 * @param {number} n - un número natural
 * @returns {Object}
 */
function numeral(n) {
    if (typeof n === 'bigint') { n = Number(n); }
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) { throw new TypeError('numeral: hace falta un número natural, y ' + String(n) + ' no lo es'); }
    if (n > _LMAX_NUMERAL) { throw new RangeError('numeral: ' + n + ' es demasiado grande (una lista de ' + n + ' elementos)'); }
    var v = nil;
    for (var i = 0; i < n; i++) { v = new _LPar(nil, v); }
    return v;
}

/**
 * Una lista desde JavaScript: un número es su numeral; un array, la lista de sus elementos (convertidos igual); una
 * lista, ella misma; null, nil.
 * @param {*} x - un número natural, un array, una lista o null
 * @returns {Object} la lista
 */
function valor(x) {
    if (_esValor(x)) { return x; }
    if (x === null || x === undefined) { return nil; }
    if (typeof x === 'number' || typeof x === 'bigint') { return numeral(x); }
    if (Array.isArray(x)) {
        var v = nil;
        for (var i = x.length - 1; i >= 0; i--) { v = new _LPar(valor(x[i]), v); }
        return v;
    }
    throw new TypeError('no es una lista: ' + String(x) + ' (valen números naturales, arrays y listas)');
}

/**
 * La lista [a1, …, ak] de sus argumentos (convertidos con valor).
 * @param {...*} elementos - a1, …, ak
 * @returns {Object}
 */
function lista() { return valor(Array.prototype.slice.call(arguments)); }

/**
 * El número que representa una lista: su longitud |v| (el número de veces que hay que tomar la cola para llegar a
 * nil). Para un numeral n, n. Es como el programa universal lee las etiquetas, las variables y los tipos de un código.
 * @param {*} v - una lista
 * @returns {number} |v|
 */
function aNumero(v) {
    v = valor(v);
    var n = 0;
    while (v !== nil) { v = v.tl; n++; }
    return n;
}

/**
 * ¿Son iguales las dos listas (el mismo árbol)?
 * @param {*} a - una lista
 * @param {*} b - una lista
 * @returns {boolean}
 */
function mismoValor(a, b) {
    var pila = [valor(a), valor(b)];
    while (pila.length) {
        var y = pila.pop(), x = pila.pop();
        if (x === y) { continue; }
        if (x === nil || y === nil) { return false; }
        pila.push(x.hd, y.hd, x.tl, y.tl);
    }
    return true;
}

// Cómo se escribe una lista: nil; un numeral n ≥ 1, con su número; una lista que acaba en nil, [a, b, …]; si no,
// cons(a, b). Con un presupuesto de caracteres: lo que no cabe, «…».
function _LesNumeral(v) {
    var n = 0;
    while (v !== nil) { if (v.hd !== nil) { return -1; } v = v.tl; n++; }
    return n;
}
function _Lescribir(v, maximo) {
    var partes = [], usado = 0, cortado = false;
    function poner(s) {
        if (cortado) { return; }
        if (usado + s.length > maximo) { partes.push(s.slice(0, Math.max(0, maximo - usado)) + '…'); cortado = true; return; }
        partes.push(s); usado += s.length;
    }
    function escribe(x) {
        if (cortado) { return; }
        if (x === nil) { poner('nil'); return; }
        var n = _LesNumeral(x);
        if (n > 0) { poner(String(n)); return; }
        // ¿acaba en nil? (se recorre la columna, sin recursión)
        var y = x, propia = true, k = 0;
        while (y !== nil) { if (!(y instanceof _LPar)) { propia = false; break; } y = y.tl; k++; }
        if (propia) {
            poner('[');
            var primero = true;
            for (y = x; y !== nil && !cortado; y = y.tl) { if (!primero) { poner(', '); } primero = false; escribe(y.hd); }
            poner(']');
        } else {
            poner('cons('); escribe(x.hd); poner(', '); escribe(x.tl); poner(')');
        }
    }
    escribe(v);
    return partes.join('');
}
_LNil.prototype.toString = function () { return 'nil'; };
_LPar.prototype.toString = function () { return _Lescribir(this, 5000); };
// (en la consola de la página, una lista se ve como se escribe)
_LNil.prototype.toJSON = _LNil.prototype.toString;
_LPar.prototype.toJSON = _LPar.prototype.toString;

// El tamaño de una lista: su número de nodos cons
function _Ltamano(v) {
    var n = 0, pila = [v];
    while (pila.length) { var x = pila.pop(); if (x !== nil) { n++; pila.push(x.hd, x.tl); } }
    return n;
}

// ── Las listas como números (GOTO-L en GOTO) ───────────────────────────────────────────────────────────────────────
// ⌈nil⌉ = 0, ⌈cons(a, b)⌉ = ⟨⌈a⌉, ⌈b⌉⟩ + 1 = 2^⌈a⌉·(2⌈b⌉ + 1), con el par ⟨x, y⟩ = 2^x(2y + 1) − 1 del capítulo de
// Funciones Recursivas. Es una biyección entre las listas y los números naturales.

var _LMAX_BITS = 4000000;
var _LMAX_SEGURO = BigInt(Number.MAX_SAFE_INTEGER);

/**
 * El número de una lista: ⌈nil⌉ = 0 y ⌈cons(a, b)⌉ = ⟨⌈a⌉, ⌈b⌉⟩ + 1 = 2^⌈a⌉·(2⌈b⌉ + 1). Crece muy deprisa (el de
 * una lista de longitud n es, en el peor caso, doblemente exponencial en n): más de unos 4 millones de bits no se
 * calcula. Devuelve un número si cabe en 2⁵³; si no, un BigInt.
 * @param {*} v - una lista
 * @returns {number|bigint} ⌈v⌉
 */
function numeroDeLista(v) {
    var b = _LnumeroDe(valor(v));
    return b <= _LMAX_SEGURO ? Number(b) : b;
}
function _LnumeroDe(v) {
    if (v === nil) { return 0n; }
    var a = _LnumeroDe(v.hd), b = _LnumeroDe(v.tl);
    if (a > BigInt(_LMAX_BITS)) { throw new RangeError('numeroDeLista: el número tendría más de ' + _LMAX_BITS + ' bits'); }
    return (1n << a) * (2n * b + 1n);
}

/**
 * La lista de número n (la inversa de numeroDeLista): 0 es nil, y si n = 2^a·(2b + 1), cons(lista de a, lista de b).
 * @param {number|bigint} n - un número natural
 * @returns {Object}
 */
function listaDeNumero(n) {
    var b = typeof n === 'bigint' ? n : BigInt(n);
    if (b < 0n) { throw new TypeError('listaDeNumero: hace falta un número natural'); }
    return _LlistaDe(b);
}
function _LlistaDe(n) {
    if (n === 0n) { return nil; }
    var a = 0n;
    while ((n & 1n) === 0n) { n >>= 1n; a++; }
    return new _LPar(_LlistaDe(a), _LlistaDe((n - 1n) / 2n));
}

// ── Variables y etiquetas (como en GOTO) ───────────────────────────────────────────────────────────────────────────

var _LVARIABLE = /^(?:Y|[XZ](?:_?\{?\d+\}?)?)$/;
var _LETIQUETA = /^[A-E](?:_?\{?\d+\}?)?$/;

function _Lcompleto(token) {                         // 'X' → 'X1', 'X_{2}' → 'X2', 'B' → 'B1', 'Y' → 'Y'
    var m = /^([A-Z])_?\{?(\d*)\}?$/.exec(token);
    if (m[1] === 'Y') { return 'Y'; }
    return m[1] + (m[2] === '' ? '1' : String(Number(m[2])));
}
function _Lvisible(nombre) { return /^[A-Z]1$/.test(nombre) ? nombre[0] : nombre; }
function _Lletra(nombre) { return nombre[0]; }
function _Lindice(nombre) { return nombre === 'Y' ? 1 : Number(nombre.slice(1)); }

// Los números de las variables y las etiquetas, los del capítulo de Funciones Recursivas:
// #(Y) = 1, #(X_i) = 2i, #(Z_i) = 2i + 1;  #(A_i) = 5(i − 1) + 1, …, #(E_i) = 5i (y #(E_0) = 0: la etiqueta que no lleva
// ninguna instrucción, a la que salta un código con destino 0)
function _LnumVar(v) { var i = _Lindice(v); return v === 'Y' ? 1 : _Lletra(v) === 'X' ? 2 * i : 2 * i + 1; }
function _LvarDeNum(n) { return n <= 1 ? 'Y' : n % 2 === 0 ? 'X' + (n / 2) : 'Z' + ((n - 1) / 2); }
function _LnumEtiq(l) { var i = _Lindice(l); return i === 0 ? 0 : 5 * (i - 1) + 'ABCDE'.indexOf(_Lletra(l)) + 1; }
function _LetiqDeNum(n) { return n === 0 ? 'E0' : 'ABCDE'[(n - 1) % 5] + (Math.floor((n - 1) / 5) + 1); }

// ── Las expresiones (para las macros V <- e) ───────────────────────────────────────────────────────────────────────
// e ::= nil | n | V | [e, …, e] | cons(e, e) | hd(e) | tl(e) | f(e, …, e)
// Nodos: {k: 'valor', valor} (una constante), {k: 'var', v}, {k: 'cons', a, b}, {k: 'hd', a}, {k: 'tl', a},
//        {k: 'lista', elementos}, {k: 'llamada', f, args}

var _LNOMBRE = /^[A-Za-z_$\u00C0-\u024F][\w$\u00C0-\u024F]*(?:\{\d+\})?$/;

function _LleerExpresion(texto, error) {
    var tokens = [], re = /\s*(\[|\]|\(|\)|,|[A-Za-z_$\u00C0-\u024F][\w$\u00C0-\u024F]*(?:\{\d+\})?|\d+)/y, m, pos = 0;
    while (pos < texto.length) {
        re.lastIndex = pos;
        if (/^\s*$/.test(texto.slice(pos))) { break; }
        m = re.exec(texto);
        if (!m) { throw error('no entiendo «' + texto.slice(pos).trim() + '»'); }
        tokens.push(m[1]); pos = re.lastIndex;
    }
    var i = 0;
    function mira() { return tokens[i]; }
    function toma(t) {
        if (t !== undefined && tokens[i] !== t) { throw error('esperaba «' + t + '»' + (tokens[i] ? ' y hay «' + tokens[i] + '»' : ' al final')); }
        return tokens[i++];
    }
    function argumentos() {
        var xs = [];
        toma('(');
        if (mira() !== ')') { xs.push(expresion()); while (mira() === ',') { toma(','); xs.push(expresion()); } }
        toma(')');
        return xs;
    }
    function expresion() {
        var t = toma();
        if (t === undefined) { throw error('falta una expresión'); }
        if (t === '[') {
            var es = [];
            if (mira() !== ']') { es.push(expresion()); while (mira() === ',') { toma(','); es.push(expresion()); } }
            toma(']');
            if (es.every(function (e) { return e.k === 'valor'; })) {
                return {k: 'valor', valor: valor(es.map(function (e) { return e.valor; }))};
            }
            return {k: 'lista', elementos: es};
        }
        if (/^\d+$/.test(t)) { return {k: 'valor', valor: numeral(Number(t))}; }
        if (t === 'nil') { return {k: 'valor', valor: nil}; }
        if (mira() === '(') {
            var args = argumentos();
            if (t === 'cons') {
                if (args.length !== 2) { throw error('cons lleva dos argumentos'); }
                if (args[0].k === 'valor' && args[1].k === 'valor') { return {k: 'valor', valor: new _LPar(args[0].valor, args[1].valor)}; }
                return {k: 'cons', a: args[0], b: args[1]};
            }
            if (t === 'hd' || t === 'tl') {
                if (args.length !== 1) { throw error(t + ' lleva un argumento'); }
                return {k: t, a: args[0]};
            }
            if (_LVARIABLE.test(t)) { throw error('«' + t + '» es una variable, no un programa'); }
            return {k: 'llamada', f: t, args: args};
        }
        if (_LVARIABLE.test(t)) { return {k: 'var', v: _Lcompleto(t)}; }
        throw error('«' + t + '» no es una variable (son Y, X, X2…, Z, Z2…), ni nil, ni un número, ni una lista');
    }
    var e = expresion();
    if (i < tokens.length) { throw error('sobra «' + tokens.slice(i).join(' ') + '»'); }
    return e;
}

function _LtextoExpr(e) {
    switch (e.k) {
        case 'valor': return _Lescribir(e.valor, 200);
        case 'var': return _Lvisible(e.v);
        case 'cons': return 'cons(' + _LtextoExpr(e.a) + ', ' + _LtextoExpr(e.b) + ')';
        case 'hd': case 'tl': return e.k + '(' + _LtextoExpr(e.a) + ')';
        case 'lista': return '[' + e.elementos.map(_LtextoExpr).join(', ') + ']';
        case 'llamada': return _LnombreDe(e.f) + '(' + e.args.map(_LtextoExpr).join(', ') + ')';
    }
    return '?';
}
function _LnombreDe(f) { return typeof f === 'string' ? f : (f.nombre || 'f'); }

function _LvariablesExpr(e, vs) {
    if (e.k === 'var') { vs[e.v] = true; }
    if (e.a) { _LvariablesExpr(e.a, vs); }
    if (e.b) { _LvariablesExpr(e.b, vs); }
    (e.elementos || e.args || []).forEach(function (x) { _LvariablesExpr(x, vs); });
}
function _LrenombrarExpr(e, fv) {
    var c = Object.assign({}, e);
    if (c.k === 'var') { c.v = fv(c.v); }
    if (c.a) { c.a = _LrenombrarExpr(c.a, fv); }
    if (c.b) { c.b = _LrenombrarExpr(c.b, fv); }
    if (c.elementos) { c.elementos = c.elementos.map(function (x) { return _LrenombrarExpr(x, fv); }); }
    if (c.args) { c.args = c.args.map(function (x) { return _LrenombrarExpr(x, fv); }); }
    return c;
}

// ── Las instrucciones ──────────────────────────────────────────────────────────────────────────────────────────────
// Las cuatro del LENGUAJE:
//     cons {v, a, b}        V <- cons(A, B)
//     hd {v, a}             V <- hd(A)
//     tl {v, a}             V <- tl(A)
//     salto {v, l}          IF V != nil GOTO L
// y las MACROS: irA {l} (GOTO L), nil {v} (V <- nil), copia {v, w} (V <- W), nula {v} (V <- V),
// siNil {v, l} (IF V = nil GOTO L), siPredicado {e, l} (IF f(…) GOTO L), llamada {v, f, args} (V <- f(V1, …, Vn),
// con variables), expresion {v, e} (V <- e, con cualquier otra expresión).

var _LPRIMITIVAS = {cons: true, hd: true, tl: true, salto: true};

function _Ltexto(I) {
    var v = I.v && _Lvisible(I.v), l = I.l && _Lvisible(I.l);
    switch (I.tipo) {
        case 'cons': return v + ' <- cons(' + _Lvisible(I.a) + ', ' + _Lvisible(I.b) + ')';
        case 'hd': return v + ' <- hd(' + _Lvisible(I.a) + ')';
        case 'tl': return v + ' <- tl(' + _Lvisible(I.a) + ')';
        case 'salto': return 'IF ' + v + ' != nil GOTO ' + l;
        case 'irA': return 'GOTO ' + l;
        case 'nil': return v + ' <- nil';
        case 'copia': return v + ' <- ' + _Lvisible(I.w);
        case 'nula': return v + ' <- ' + v;
        case 'siNil': return 'IF ' + v + ' = nil GOTO ' + l;
        case 'siPredicado': return 'IF ' + _LtextoExpr(I.e) + ' GOTO ' + l;
        case 'llamada': return v + ' <- ' + _LnombreDe(I.f) + '(' + I.args.map(_Lvisible).join(', ') + ')';
        case 'expresion': return v + ' <- ' + _LtextoExpr(I.e);
    }
    return '?';
}

// La instrucción V <- e más sencilla para la expresión e
function _Lasignacion(v, e, etiqueta) {
    var I = {etiqueta: etiqueta || null, v: v};
    var esVar = function (x) { return x.k === 'var'; };
    if (e.k === 'var') { if (e.v === v) { I.tipo = 'nula'; } else { I.tipo = 'copia'; I.w = e.v; } }
    else if (e.k === 'valor' && e.valor === nil) { I.tipo = 'nil'; }
    else if (e.k === 'cons' && esVar(e.a) && esVar(e.b)) { I.tipo = 'cons'; I.a = e.a.v; I.b = e.b.v; }
    else if ((e.k === 'hd' || e.k === 'tl') && esVar(e.a)) { I.tipo = e.k; I.a = e.a.v; }
    else if (e.k === 'llamada' && e.args.every(esVar)) { I.tipo = 'llamada'; I.f = e.f; I.args = e.args.map(function (x) { return x.v; }); }
    else { I.tipo = 'expresion'; I.e = e; }
    return I;
}

function _LerrorLinea(n, linea, porque) { return new SyntaxError('línea ' + n + ': «' + linea.trim() + '»: ' + porque); }

function _LleerLinea(original, n) {
    var s = original.replace(/(#|\/\/).*$/, '').replace(/←/g, '<-').replace(/≠/g, '!=').trim();
    if (s === '') { return null; }
    var etiqueta = null, m = /^\[\s*([^\]]*?)\s*\]\s*(.*)$/.exec(s);
    var mal = function (porque) { return _LerrorLinea(n, original, porque); };
    var etiq = function (t, destino) {
        if (!_LETIQUETA.test(t)) { throw mal('«' + t + '» no es una etiqueta (son A, B, C, D, E, A2, B2…)'); }
        var l = _Lcompleto(t);
        if (_Lindice(l) === 0 && !destino) { throw mal('las etiquetas de las instrucciones empiezan en 1 (A, A2…)'); }
        return l;
    };
    var variable = function (t) {
        if (!_LVARIABLE.test(t)) { throw mal('«' + t + '» no es una variable (son Y, X, X2…, Z, Z2…)'); }
        var v = _Lcompleto(t);
        if (v !== 'Y' && _Lindice(v) === 0) { throw mal('las variables empiezan en 1 (X, X2…, Z, Z2…)'); }
        return v;
    };
    if (m) {
        etiqueta = etiq(m[1], false);
        s = m[2];
        if (s === '') { throw mal('una etiqueta tiene que ir delante de una instrucción'); }
    }
    var expr = function (t) { return _LleerExpresion(t, mal); };
    var I;
    if ((m = /^IF\s+(\S+)\s*!=\s*nil\s+GOTO\s+(\S+)$/i.exec(s))) {
        I = {tipo: 'salto', v: variable(m[1]), l: etiq(m[2], true)};
    } else if ((m = /^IF\s+(\S+)\s*=\s*nil\s+GOTO\s+(\S+)$/i.exec(s))) {
        I = {tipo: 'siNil', v: variable(m[1]), l: etiq(m[2], true)};
    } else if ((m = /^IF\s+(.+?)\s+GOTO\s+(\S+)$/i.exec(s))) {
        var e = expr(m[1]);
        if (e.k !== 'llamada') { throw mal('tras IF va «V != nil», «V = nil» o un predicado, p(V1, …, Vn)'); }
        I = {tipo: 'siPredicado', e: e, l: etiq(m[2], true)};
    } else if ((m = /^GOTO\s+(\S+)$/i.exec(s))) {
        I = {tipo: 'irA', l: etiq(m[1], true)};
    } else if ((m = /^(\S+)\s*<-\s*(.+)$/.exec(s))) {
        I = _Lasignacion(variable(m[1]), expr(m[2]));
    } else {
        throw mal('no es una instrucción de GOTO-L. Las del lenguaje: V <- cons(U, W), V <- hd(U), V <- tl(U), ' +
                  'IF V != nil GOTO L; y las macros: GOTO L, V <- nil, V <- U, IF V = nil GOTO L, V <- e (una expresión ' +
                  'con nil, números, listas [ … ], cons, hd, tl y programas), IF p(…) GOTO L');
    }
    I.etiqueta = etiqueta;
    I.linea = n;
    return I;
}

/**
 * Un programa de GOTO-L, escrito como en el capítulo: una instrucción por línea, con su etiqueta delante entre
 * corchetes si la tiene (`[A] Y <- cons(X, Y)`). Valen `<-` o `←`, `!=` o `≠`; X ≡ X1, Z ≡ Z1, A ≡ A1, E ≡ E1; lo que va
 * tras `#` o `//` es un comentario. Se escribe entre comillas invertidas: gotoL`…`. El programa es también la función
 * que calcula: P([1, 2], 3) es ψ_P^(2)([1, 2], 3), con los números como numerales y los arrays como listas.
 * @param {string} texto - el programa
 * @returns {Function} el programa P: P(x1, …, xk) = ψ_P^(k)(x1, …, xk)
 */
function gotoL(texto) {
    if (Array.isArray(texto) && texto.raw) {             // gotoL`…` (con ${…} dentro: una lista se escribe como literal)
        var trozos = texto.raw, valores = Array.prototype.slice.call(arguments, 1);
        texto = trozos.reduce(function (t, s, i) {
            return t + s + (i < valores.length ? (_esValor(valores[i]) ? _Lescribir(valores[i], Infinity) : String(valores[i])) : '');
        }, '');
    }
    var instrucciones = [];
    String(texto).split(/\r?\n/).forEach(function (linea, i) {
        var I = _LleerLinea(linea, i + 1);
        if (I) { instrucciones.push(I); }
    });
    return _Lprograma(instrucciones);
}

// Un programa cuyas macros usan los programas del `entorno` ({f: programa}) antes que los de la página
function _LgotoLCon(texto, entorno) {
    var P = gotoL(texto);
    var fija = function (e) {
        if (e.k === 'llamada' && entorno[e.f]) { e.f = entorno[e.f]; }
        (e.args || e.elementos || []).forEach(fija);
        if (e.a) { fija(e.a); }
        if (e.b) { fija(e.b); }
    };
    P.instrucciones.forEach(function (I) {
        if (I.tipo === 'llamada' && entorno[I.f]) { I.f = entorno[I.f]; }
        if (I.e) { fija(I.e); }
    });
    return P;
}

function _Lprograma(instrucciones) {
    var P = function () { return _LcalcularL(P, Array.prototype.slice.call(arguments)); };
    Object.defineProperty(P, 'name', {value: 'programa_GOTO_L'});
    P.instrucciones = instrucciones;
    P.esProgramaL = true;
    P.toString = function () { return _LlistadoL(P, false); };
    return P;
}

function _esProgramaL(P) { return typeof P === 'function' && P.esProgramaL === true; }
function _LcomprobarL(P, quien) {
    if (!_esProgramaL(P)) { throw new TypeError(quien + ': hace falta un programa de GOTO-L (de gotoL`…`)'); }
}

function _LlistadoL(P, numerado) {
    var I = P.instrucciones;
    if (!I.length) { return '(el programa vacío)'; }
    var ancho = Math.max.apply(null, I.map(function (x) { return x.etiqueta ? _Lvisible(x.etiqueta).length + 3 : 0; }));
    var anchoNum = String(I.length).length;
    return I.map(function (x, k) {
        var e = x.etiqueta ? '[' + _Lvisible(x.etiqueta) + '] ' : '';
        return (numerado ? String(k + 1).padStart(anchoNum) + '  ' : '') + e.padEnd(ancho) + _Ltexto(x);
    }).join('\n');
}

function _LvariablesDe(instrucciones) {
    var vs = {};
    instrucciones.forEach(function (I) {
        ['v', 'w', 'a', 'b'].forEach(function (c) { if (typeof I[c] === 'string') { vs[I[c]] = true; } });
        (I.args || []).forEach(function (a) { vs[a] = true; });
        if (I.e) { _LvariablesExpr(I.e, vs); }
    });
    return Object.keys(vs);
}
function _Lordenar(nombres) {
    var orden = {X: 0, Y: 1, Z: 2};
    return nombres.slice().sort(function (a, b) { return orden[_Lletra(a)] - orden[_Lletra(b)] || _Lindice(a) - _Lindice(b); });
}

// ── La expansión de las macros ─────────────────────────────────────────────────────────────────────────────────────

// El primer índice LIBRE: ninguna X_j, Z_j ni etiqueta de índice j ≥ m aparece en el programa
function _Llibre(instrucciones) {
    var max = 0;
    instrucciones.forEach(function (I) {
        _LvariablesDe([I]).concat(I.etiqueta ? [I.etiqueta] : [], I.l ? [I.l] : []).forEach(function (x) {
            if (x !== 'Y') { max = Math.max(max, _Lindice(x)); }
        });
    });
    return max + 1;
}

function _Lrenombrar(I, fv, fe) {
    var J = Object.assign({}, I);
    ['v', 'w', 'a', 'b'].forEach(function (c) { if (typeof J[c] === 'string') { J[c] = fv(J[c]); } });
    if (J.args) { J.args = J.args.map(fv); }
    if (J.e) { J.e = _LrenombrarExpr(J.e, fv); }
    if (J.etiqueta) { J.etiqueta = fe(J.etiqueta); }
    if (J.l) { J.l = fe(J.l); }
    return J;
}

var _LINTERNOS = {};                                 // los programas de la librería (universal, fijar…), por su nombre
function _LresolverL(f) {
    if (_esProgramaL(f)) { return f; }
    var P = _LINTERNOS[f];
    if (!P) {
        P = (typeof globalThis !== 'undefined') ? globalThis[f] : undefined;
        if (P === undefined && /^[A-Za-z_$\u00C0-\u024F][\w$\u00C0-\u024F]*$/.test(f)) {
            try { P = (0, eval)('typeof ' + f + ' === "undefined" ? undefined : ' + f); } catch (e) { P = undefined; }
        }
    }
    if (!_esProgramaL(P)) { throw new ReferenceError('la macro usa «' + f + '», que no es un programa de GOTO-L definido'); }
    return P;
}

function _Lins(tipo, campos, etiqueta) { return Object.assign({etiqueta: etiqueta || null, tipo: tipo}, campos); }

// La expansión de UNA macro I dentro de `todas`: sus instrucciones y, si al acabar salta a la instrucción SIGUIENTE,
// la etiqueta que esa ha de llevar (salida)
function _LexpansionL(I, todas) {
    var m = _Llibre(todas);
    var Zm = 'Z' + m, Am = 'A' + m;
    switch (I.tipo) {
        case 'irA':          // GOTO L  ≡  Z <- cons(Y, Y);  IF Z != nil GOTO L   (un cons nunca es nil)
            return {bloque: [_Lins('cons', {v: Zm, a: 'Y', b: 'Y'}), _Lins('salto', {v: Zm, l: I.l})]};
        case 'nil':          // V <- nil  ≡  V <- tl(Z), con Z una variable que no se usa (vale nil)
            return {bloque: [_Lins('tl', {v: I.v, a: Zm})]};
        case 'nula':         // V <- V  ≡  Z <- tl(Z), con Z una variable que no se usa
            return {bloque: [_Lins('tl', {v: Zm, a: Zm})]};
        case 'copia':        // V <- W  ≡  V <- cons(W, W);  V <- hd(V)
            return {bloque: [_Lins('cons', {v: I.v, a: I.w, b: I.w}), _Lins('hd', {v: I.v, a: I.v})]};
        case 'siNil':        // IF V = nil GOTO L  ≡  IF V != nil GOTO A;  GOTO L;  [A] (la siguiente)
            return {bloque: [_Lins('salto', {v: I.v, l: Am}), _Lins('irA', {l: I.l})], salida: Am};
        case 'siPredicado':  // IF p(…) GOTO L  ≡  Z <- p(…);  IF Z != nil GOTO L
            return {bloque: [_Lasignacion(Zm, I.e), _Lins('salto', {v: Zm, l: I.l})]};
        case 'llamada':
            return {bloque: _LexpansionLlamada(I, m)};
        case 'expresion':
            return {bloque: _LexpansionExpr(I.v, I.e, m)};
    }
    throw new Error('no sé expandir ' + _Ltexto(I));
}

// V <- e: cada subexpresión, en una variable nueva (las variables, tal cual; nil, una variable nueva que no se asigna
// nunca); la raíz, en V (después de calcular todo lo demás: V puede aparecer dentro de e)
function _LexpansionExpr(v, e, m) {
    var bloque = [], siguiente = m, variableNil = null;
    var nueva = function () { return 'Z' + (siguiente++); };
    var deNil = function () { if (!variableNil) { variableNil = nueva(); } return variableNil; };
    function aConstruir(e) {                 // una constante o una lista [e1, …], como cons de cons
        if (e.k === 'valor') { return e.valor === nil ? {k: 'valor', valor: nil} : {k: 'cons', a: {k: 'valor', valor: e.valor.hd}, b: {k: 'valor', valor: e.valor.tl}}; }
        if (e.k === 'lista') {
            var r = {k: 'valor', valor: nil};
            for (var i = e.elementos.length - 1; i >= 0; i--) { r = {k: 'cons', a: e.elementos[i], b: r}; }
            return r;
        }
        return e;
    }
    function variableDe(e) {                 // calcula e en una variable y la devuelve
        e = aConstruir(e);
        if (e.k === 'var') { return e.v; }
        if (e.k === 'valor') { return deNil(); }      // (solo nil llega aquí)
        var t = nueva();
        pon(t, e);
        return t;
    }
    function pon(destino, e) {               // destino <- e
        e = aConstruir(e);
        if (e.k === 'var') { bloque.push(_Lasignacion(destino, e)); return; }
        if (e.k === 'valor') { bloque.push(_Lins('nil', {v: destino})); return; }
        if (e.k === 'cons') { var a = variableDe(e.a), b = variableDe(e.b); bloque.push(_Lins('cons', {v: destino, a: a, b: b})); return; }
        if (e.k === 'hd' || e.k === 'tl') { var x = variableDe(e.a); bloque.push(_Lins(e.k, {v: destino, a: x})); return; }
        if (e.k === 'llamada') {
            var args = e.args.map(variableDe);
            bloque.push(_Lins('llamada', {v: destino, f: e.f, args: args}));
            return;
        }
        throw new Error('expresión desconocida');
    }
    pon(v, e);
    return bloque;
}

// W <- f(V1, …, Vn), como en la sección «Macros»: P = P(Y; X1, …, Xn, Z1, …, Zk; E, A1, …, Ar), y
//     Z_m <- nil;  Z_{m+1} <- V1; …; Z_{m+n} <- Vn;  Z_{m+n+1} <- nil; …;  Q_m;  [E_m] W <- Z_m
function _LexpansionLlamada(I, m) {
    var P = _LresolverL(I.f);
    var n = I.args.length;
    var vs = _LvariablesDe(P.instrucciones);
    var nX = Math.max.apply(null, [n].concat(vs.filter(function (v) { return _Lletra(v) === 'X'; }).map(_Lindice)));
    var k = Math.max.apply(null, [0].concat(vs.filter(function (v) { return _Lletra(v) === 'Z'; }).map(_Lindice)));
    var presentes = [];
    P.instrucciones.forEach(function (J) { if (J.etiqueta && presentes.indexOf(J.etiqueta) < 0) { presentes.push(J.etiqueta); } });
    var fe = function (l) { var i = presentes.indexOf(l); return i >= 0 ? 'A' + (m + i + 1) : 'E' + m; };
    var fv = function (v) {
        if (v === 'Y') { return 'Z' + m; }
        return 'Z' + (m + (_Lletra(v) === 'X' ? _Lindice(v) : nX + _Lindice(v)));
    };
    var b = [_Lins('nil', {v: 'Z' + m})];
    I.args.forEach(function (a, i) { b.push(_Lins('copia', {v: 'Z' + (m + i + 1), w: a})); });
    for (var j = n + 1; j <= nX + k; j++) { b.push(_Lins('nil', {v: 'Z' + (m + j)})); }
    P.instrucciones.forEach(function (J) { b.push(_Lrenombrar(J, fv, fe)); });
    b.push(_Lins('copia', {v: I.v, w: 'Z' + m}, 'E' + m));
    return b;
}

var _LMAX_INSTRUCCIONES = 300000;

function _LexpandirUnaL(P) {
    var todas = P.instrucciones;
    var k = todas.findIndex(function (I) { return !_LPRIMITIVAS[I.tipo]; });
    if (k < 0) { return P; }
    var I = todas[k], r = _LexpansionL(I, todas);
    var bloque = r.bloque.map(function (J) { return Object.assign({}, J); });
    var resto = todas.slice(k + 1).map(function (J) { return Object.assign({}, J); });
    var nula = function (etiqueta) { var z = 'Z' + _Llibre(todas.concat(bloque)); return _Lins('tl', {v: z, a: z}, etiqueta); };
    if (I.etiqueta) {
        if (bloque[0].etiqueta) { bloque.unshift(nula(I.etiqueta)); } else { bloque[0].etiqueta = I.etiqueta; }
    }
    if (r.salida) {
        if (resto.length && !resto[0].etiqueta) { resto[0].etiqueta = r.salida; }
        else { bloque.push(nula(r.salida)); }
    }
    var nuevas = todas.slice(0, k).concat(bloque, resto);
    if (nuevas.length > _LMAX_INSTRUCCIONES) {
        throw new RangeError('la expansión pasa de ' + _LMAX_INSTRUCCIONES + ' instrucciones: ¿una macro que se usa a sí misma?');
    }
    return _Lprograma(nuevas);
}

function _LexpandirL(P) {
    if (P._expandido) { return P._expandido; }
    var Q = P;
    while (Q.instrucciones.some(function (I) { return !_LPRIMITIVAS[I.tipo]; })) { Q = _LexpandirUnaL(Q); }
    P._expandido = Q;
    Q._expandido = Q;
    return Q;
}

// ── La semántica ───────────────────────────────────────────────────────────────────────────────────────────────────

function _LestadoInicial(P, entradas) {
    var nombres = _LvariablesDe(P.instrucciones).concat(['Y'], entradas.map(function (_, i) { return 'X' + (i + 1); }));
    var sigma = {};
    _Lordenar(nombres.filter(function (v, i) { return nombres.indexOf(v) === i; })).forEach(function (v) {
        sigma[_Lvisible(v)] = _Lletra(v) === 'X' && _Lindice(v) <= entradas.length ? entradas[_Lindice(v) - 1] : nil;
    });
    return sigma;
}

function _LsucesorL(P, s) {
    var I = P.instrucciones[s.i - 1];
    if (!I) { throw new RangeError('sucesor: (' + s.i + ', σ) es terminal, y no tiene sucesor'); }
    if (!_LPRIMITIVAS[I.tipo]) { throw new TypeError('sucesor: la instrucción ' + s.i + ' es una macro (' + _Ltexto(I) + '): expande antes el programa'); }
    var tau = Object.assign({}, s.sigma), j = s.i + 1;
    var val = function (v) { return tau[_Lvisible(v)] || nil; };
    switch (I.tipo) {
        case 'cons': tau[_Lvisible(I.v)] = new _LPar(val(I.a), val(I.b)); break;     // Caso 1: V <- cons(A, B)
        case 'hd': tau[_Lvisible(I.v)] = hd(val(I.a)); break;                        // Caso 2: V <- hd(A)
        case 'tl': tau[_Lvisible(I.v)] = tl(val(I.a)); break;                        // Caso 3: V <- tl(A)
        case 'salto':                                                                // Caso 4: IF V != nil GOTO L
            if (val(I.v) !== nil) {
                var l = P.instrucciones.findIndex(function (J) { return J.etiqueta === I.l; });
                j = l >= 0 ? l + 1 : P.instrucciones.length + 1;
            }
            break;
    }
    return {i: j, sigma: tau};
}

function _LnoPara(entradas, pasos) {
    var e = new Error('ψ_P(' + entradas.map(function (x) { return _Lescribir(x, 60); }).join(', ') + '): no ha parado en ' +
                      pasos.toLocaleString('es') + ' pasos. Puede que no pare nunca o que necesite más: limiteDePasos(…). ' +
                      'Saber cuál de las dos es el problema de la parada.');
    e.name = 'NoPara';
    return e;
}

var _LMAX_DESCRIPCIONES = 100000;
function _LcomputacionL(P, entradas) {
    var Q = _LexpandirL(P);
    var s = {i: 1, sigma: _LestadoInicial(Q, entradas)}, ss = [s], n = Q.instrucciones.length, limite = _LG.limiteDePasos();
    while (s.i !== n + 1) {
        if (ss.length > Math.min(limite, _LMAX_DESCRIPCIONES)) {
            if (ss.length > limite) { throw _LnoPara(entradas, ss.length - 1); }
            throw new RangeError('computacion: pasa de ' + _LMAX_DESCRIPCIONES.toLocaleString('es') + ' descripciones instantáneas; para el resultado, P(…)');
        }
        s = _LsucesorL(Q, s);
        ss.push(s);
    }
    return ss;
}

function _LtextoSigma(sigma) {
    return '{' + Object.keys(sigma).map(function (v) { return v + '=' + _Lescribir(sigma[v], 40); }).join(', ') + '}';
}

function _LtrazaL(P, entradas) {
    var Q = _LexpandirL(P);
    var ss = _LcomputacionL(Q, entradas);
    if (Q !== P) { console.log('(el programa, con sus macros expandidas)'); }
    if (Q.instrucciones.length <= 80) { console.log(_LlistadoL(Q, true) + '\n'); }
    else { console.log('(' + Q.instrucciones.length + ' instrucciones: mostrar(expandir(P)) las enseña)\n'); }
    var nombre = function (k) { return 's' + (k + 1); };
    var ancho = nombre(ss.length - 1).length;
    var ds = ss.map(function (s, k) { return nombre(k).padEnd(ancho) + ' = (' + s.i + ', ' + _LtextoSigma(s.sigma) + ')'; });
    var anchoD = Math.max.apply(null, ds.map(function (d) { return d.length; }));
    var lineas = ss.map(function (s, k) {
        var I = Q.instrucciones[s.i - 1];
        return I ? ds[k].padEnd(anchoD) + '    ' + _Ltexto(I) : ds[k];
    });
    if (lineas.length > 60) {
        lineas = lineas.slice(0, 40).concat(['   … (' + (lineas.length - 50) + ' descripciones más) …'], lineas.slice(-10));
    }
    console.log(lineas.join('\n'));
    console.log('\nψ_P^(' + entradas.length + ')(' + entradas.map(function (x) { return _Lescribir(x, 60); }).join(', ') + ') = ' +
                _Lescribir(ss[ss.length - 1].sigma.Y, 200) + ', en ' + (ss.length - 1) + ' pasos');
}

// ψ_P^(k)(entradas): el programa sin macros, con los cuatro casos de sucesor, sobre un estado en un array
function _LcalcularL(P, entradas) {
    entradas = entradas.map(valor);
    var Q = _LexpandirL(P), I = Q.instrucciones, n = I.length;
    if (!Q._compilado) {
        var nombres = _LvariablesDe(I).concat(['Y']);
        for (var x = 1; x <= 20; x++) { nombres.push('X' + x); }
        nombres = nombres.filter(function (v, i) { return nombres.indexOf(v) === i; });
        var pos = {};
        nombres.forEach(function (v, k) { pos[v] = k; });
        var CODIGO = {cons: 0, hd: 1, tl: 2, salto: 3};
        var tipo = new Int8Array(n + 1), vi = new Int32Array(n + 1), ai = new Int32Array(n + 1), bi = new Int32Array(n + 1);
        var primera = {};
        I.forEach(function (J, k) { if (J.etiqueta && !(J.etiqueta in primera)) { primera[J.etiqueta] = k + 1; } });
        I.forEach(function (J, k) {
            tipo[k + 1] = CODIGO[J.tipo];
            vi[k + 1] = pos[J.v];
            if (J.tipo === 'salto') { ai[k + 1] = J.l in primera ? primera[J.l] : n + 1; }
            else { ai[k + 1] = pos[J.a]; bi[k + 1] = J.tipo === 'cons' ? pos[J.b] : 0; }
        });
        Q._compilado = {nombres: nombres, pos: pos, tipo: tipo, vi: vi, ai: ai, bi: bi};
    }
    var c = Q._compilado;
    if (entradas.length > 20 && entradas.some(function (_, k) { return !(('X' + (k + 1)) in c.pos); })) {
        throw new RangeError('ψ_P: como mucho 20 entradas');
    }
    var sigma = c.nombres.map(function () { return nil; });
    entradas.forEach(function (x, k) { sigma[c.pos['X' + (k + 1)]] = x; });
    var tipo = c.tipo, vi = c.vi, ai = c.ai, bi = c.bi;
    var i = 1, pasos = 0, limite = _LG.limiteDePasos();
    while (i <= n) {
        if (++pasos > limite) { throw _LnoPara(entradas, limite); }
        switch (tipo[i]) {
            case 0: sigma[vi[i]] = new _LPar(sigma[ai[i]], sigma[bi[i]]); i++; break;
            case 1: var a = sigma[ai[i]]; sigma[vi[i]] = a === nil ? nil : a.hd; i++; break;
            case 2: var b = sigma[ai[i]]; sigma[vi[i]] = b === nil ? nil : b.tl; i++; break;
            case 3: i = sigma[vi[i]] !== nil ? ai[i] : i + 1; break;
        }
    }
    _LpasosUltima = pasos;
    return sigma[c.pos.Y];
}
var _LpasosUltima = 0;

/**
 * Los pasos que dio la última ejecución de un programa de GOTO-L (la longitud de su computación menos uno).
 * @returns {number}
 */
function pasos() { return _LpasosUltima; }

// ── Lo que vale para los dos lenguajes ─────────────────────────────────────────────────────────────────────────────

/**
 * Escribe el programa (de GOTO o de GOTO-L), con el número de cada instrucción delante. Con una lista, la escribe
 * entera (sin cortarla).
 * @param {Function|Object} P - un programa (o una lista)
 */
var mostrar = function (P) {
    if (_esValor(P)) { console.log(_Lescribir(P, Infinity)); return; }
    if (_esProgramaL(P)) { console.log(_LlistadoL(P, true)); return; }
    return _LG.mostrar.apply(null, arguments);
};

/**
 * La longitud de P: su número de instrucciones (las macros cuentan como una).
 * @param {Function} P - un programa de GOTO o de GOTO-L
 * @returns {number}
 */
var longitud = function (P) {
    if (_esProgramaL(P)) { return P.instrucciones.length; }
    return _LG.longitud.apply(null, arguments);
};

/**
 * Las variables que aparecen en el programa, en orden: las X, la Y y las Z.
 * @param {Function} P - un programa de GOTO o de GOTO-L
 * @returns {string[]}
 */
var variables = function (P) {
    if (_esProgramaL(P)) { return _Lordenar(_LvariablesDe(P.instrucciones)).map(_Lvisible); }
    return _LG.variables.apply(null, arguments);
};

/**
 * ¿Tiene macros el programa? (Si no, solo tiene las cuatro instrucciones de su lenguaje.)
 * @param {Function} P - un programa de GOTO o de GOTO-L
 * @returns {boolean}
 */
var tieneMacros = function (P) {
    if (_esProgramaL(P)) { return P.instrucciones.some(function (I) { return !_LPRIMITIVAS[I.tipo]; }); }
    return _LG.tieneMacros.apply(null, arguments);
};

/**
 * Expande UNA macro de P (la primera).
 * @param {Function} P - un programa de GOTO o de GOTO-L
 * @returns {Function} el programa con esa macro sustituida por sus instrucciones
 */
var expandirUna = function (P) {
    if (_esProgramaL(P)) { return _LexpandirUnaL(P); }
    return _LG.expandirUna.apply(null, arguments);
};

/**
 * Expande todas las macros de P, una a una: el programa que de verdad se ejecuta.
 * @param {Function} P - un programa de GOTO o de GOTO-L
 * @returns {Function} el programa sin macros
 */
var expandir = function (P) {
    if (_esProgramaL(P)) { return _LexpandirL(P); }
    return _LG.expandir.apply(null, arguments);
};

/**
 * El estado inicial σ de P con esas entradas: X_i = x_i, y las demás variables, 0 (en GOTO) o nil (en GOTO-L).
 * @param {Function} P - un programa de GOTO o de GOTO-L
 * @param {...*} entradas - x1, …, xk
 * @returns {Object} σ
 */
var estadoInicial = function (P) {
    if (_esProgramaL(P)) { return _LestadoInicial(P, Array.prototype.slice.call(arguments, 1).map(valor)); }
    return _LG.estadoInicial.apply(null, arguments);
};

/**
 * ¿Es terminal la descripción instantánea s = (i, σ) de P? Lo es si i = n + 1, con n la longitud de P.
 * @param {Function} P - un programa de GOTO o de GOTO-L
 * @param {{i: number, sigma: Object}} s - la descripción instantánea
 * @returns {boolean}
 */
var esTerminal = function (P, s) {
    if (_esProgramaL(P)) { return s.i === P.instrucciones.length + 1; }
    return _LG.esTerminal.apply(null, arguments);
};

/**
 * El sucesor de la descripción instantánea no terminal s = (i, σ), con los cuatro casos de su definición (solo para
 * programas sin macros: expándelos antes).
 * @param {Function} P - un programa de GOTO o de GOTO-L, sin macros
 * @param {{i: number, sigma: Object}} s - la descripción instantánea (i, σ)
 * @returns {{i: number, sigma: Object}} su sucesor
 */
var sucesor = function (P, s) {
    if (_esProgramaL(P)) { return _LsucesorL(P, s); }
    return _LG.sucesor.apply(null, arguments);
};

/**
 * La computación de P con esas entradas: la sucesión s1, …, sr de descripciones instantáneas, hasta una terminal.
 * @param {Function} P - un programa de GOTO o de GOTO-L
 * @param {...*} entradas - x1, …, xk
 * @returns {Array<{i: number, sigma: Object}>}
 */
var computacion = function (P) {
    if (_esProgramaL(P)) { return _LcomputacionL(P, Array.prototype.slice.call(arguments, 1).map(valor)); }
    return _LG.computacion.apply(null, arguments);
};

/**
 * Escribe la computación de P con esas entradas, descripción instantánea a descripción instantánea (antes, el
 * programa numerado, sin macros).
 * @param {Function} P - un programa de GOTO o de GOTO-L
 * @param {...*} entradas - x1, …, xk
 */
var traza = function (P) {
    if (_esProgramaL(P)) { return _LtrazaL(P, Array.prototype.slice.call(arguments, 1).map(valor)); }
    return _LG.traza.apply(null, arguments);
};

/**
 * ψ_P^(k): la función k-aria que calcula P.
 * @param {Function} P - un programa de GOTO o de GOTO-L
 * @param {number} k - la aridad
 * @returns {Function} ψ_P^(k)
 */
var psi = function (P, k) {
    if (!_esProgramaL(P)) { return _LG.psi.apply(null, arguments); }
    var f = function () {
        var entradas = Array.prototype.slice.call(arguments);
        if (entradas.length !== k) { throw new TypeError('ψ_P^(' + k + ') recibe ' + k + ' entradas, y le han llegado ' + entradas.length); }
        return _LcalcularL(P, entradas);
    };
    Object.defineProperty(f, 'name', {value: 'ψ_P^(' + k + ')'});
    return f;
};

// ── GOTO dentro de GOTO-L ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * La traducción de un programa de GOTO (de Goto.js) a GOTO-L, instrucción a instrucción, con los números como
 * numerales: V <- V + 1 es V <- cons(Z, V), V <- V - 1 es V <- tl(V), V <- V es Z <- tl(Z) e IF V != 0 GOTO L es
 * IF V != nil GOTO L (con Z una variable que el programa no usa, que vale siempre nil). Así, si P calcula f, su
 * traducción calcula f sobre los numerales.
 * @param {Function} P - un programa de GOTO
 * @returns {Function} el programa de GOTO-L
 */
function deGoto(P) {
    if (!(typeof P === 'function' && P.esProgramaGOTO)) { throw new TypeError('deGoto: hace falta un programa de GOTO (de goto`…`)'); }
    var Q = _LG.expandir(P), max = 0;
    Q.instrucciones.forEach(function (I) {
        [I.v, I.etiqueta, I.l].forEach(function (x) { if (x && x !== 'Y') { max = Math.max(max, Number(x.slice(1))); } });
    });
    var Z = 'Z' + (max + 1);
    return _Lprograma(Q.instrucciones.map(function (I) {
        switch (I.tipo) {
            case 'incremento': return _Lins('cons', {v: I.v, a: Z, b: I.v}, I.etiqueta);
            case 'decremento': return _Lins('tl', {v: I.v, a: I.v}, I.etiqueta);
            case 'nula': return _Lins('tl', {v: Z, a: Z}, I.etiqueta);
            case 'salto': return _Lins('salto', {v: I.v, l: I.l}, I.etiqueta);
        }
        throw new Error('deGoto: instrucción desconocida');
    }));
}

// ── Los programas son datos: el código de un programa ──────────────────────────────────────────────────────────────
// ⌜I⌝ = [a, b, v, u, w]: a el número de su etiqueta (0, sin etiqueta), b su tipo (0 cons, 1 hd, 2 tl, 3 IF), v el
// número de la variable que cambia (o que se pregunta), y u, w los de sus argumentos (en IF, u es el número de la
// etiqueta a la que salta). Todos, como numerales. ⌜P⌝ = [⌜I1⌝, …, ⌜In⌝].

var _LTIPO = {cons: 0, hd: 1, tl: 2, salto: 3};
function _LcodigoInstr(I) {
    var a = I.etiqueta ? _LnumEtiq(I.etiqueta) : 0, b = _LTIPO[I.tipo], v = _LnumVar(I.v);
    if (I.tipo === 'salto') { return valor([a, b, v, _LnumEtiq(I.l)]); }
    if (I.tipo === 'cons') { return valor([a, b, v, _LnumVar(I.a), _LnumVar(I.b)]); }
    return valor([a, b, v, _LnumVar(I.a)]);
}

/**
 * ⌜P⌝, el código de P: la lista [⌜I1⌝, …, ⌜In⌝] de los códigos de sus instrucciones (sin macros: si las tiene, se
 * expanden antes), con ⌜I⌝ = [a, b, v, u, w] (etiqueta, tipo, variable y argumentos, como numerales).
 * @param {Function} P - un programa de GOTO-L
 * @returns {Object} ⌜P⌝
 */
function codigoDe(P) {
    _LcomprobarL(P, 'codigoDe');
    var Q = _LexpandirL(P);
    if (Q._codigo) { return Q._codigo; }
    var v = nil, I = Q.instrucciones;
    for (var k = I.length - 1; k >= 0; k--) { v = new _LPar(_LcodigoInstr(I[k]), v); }
    Q._codigo = v;
    return v;
}

/**
 * El programa de código c. TODA lista es el código de un programa: sus elementos son las instrucciones, y de cada
 * una, [a, b, v, u, w], cuenta la LONGITUD de cada elemento (la de un numeral es su número; lo que falta es nil, 0);
 * el tipo b ≥ 3 es IF; la variable de número 0 es Y; y un salto a la etiqueta 0 (que no lleva ninguna instrucción),
 * a E0. Así lee los códigos el programa universal.
 * @param {*} c - una lista
 * @returns {Function} el programa (de GOTO-L, sin macros)
 */
function programaDe(c) {
    c = valor(c);
    var ins = [];
    for (var x = c; x !== nil; x = x.tl) {
        var e = x.hd, ns = [];
        for (var k = 0; k < 5; k++) { ns.push(aNumero(hd(e))); e = tl(e); }
        var I = _Lins(['cons', 'hd', 'tl', 'salto'][Math.min(ns[1], 3)], {v: _LvarDeNum(ns[2])}, ns[0] ? _LetiqDeNum(ns[0]) : null);
        if (I.tipo === 'salto') { I.l = _LetiqDeNum(ns[3]); }
        else { I.a = _LvarDeNum(ns[3]); if (I.tipo === 'cons') { I.b = _LvarDeNum(ns[4]); } }
        ins.push(I);
    }
    var P = _Lprograma(ins);
    P._codigo = c;
    return P;
}

// Las variables Z de un programa sin macros, agrupadas en clases que pueden compartir nombre: dos Z se juntan si
// nunca están VIVAS a la vez (una variable está viva en un punto si su valor de ese momento se puede leer después),
// como hace un compilador al repartir los registros. Al empezar todas valen nil, así que las que solo se leen (sin
// asignarlas nunca) se pueden juntar entre sí.
function _LclasesDeZ(I) {
    var n = I.length, zs = [], idx = {};
    var z = function (v) { if (typeof v === 'string' && _Lletra(v) === 'Z') { if (!(v in idx)) { idx[v] = zs.length; zs.push(v); } return idx[v]; } return -1; };
    var def = new Int32Array(n), usa = [];
    var primera = {};
    I.forEach(function (J, k) { if (J.etiqueta && !(J.etiqueta in primera)) { primera[J.etiqueta] = k; } });
    var suc = [];
    I.forEach(function (J, k) {
        if (J.tipo === 'salto') { def[k] = -1; usa.push([z(J.v)]); suc.push([k + 1, J.l in primera ? primera[J.l] : n]); }
        else { usa.push(J.tipo === 'cons' ? [z(J.a), z(J.b)] : [z(J.a)]); def[k] = z(J.v); suc.push([k + 1]); }
    });
    var m = zs.length, W = Math.ceil(m / 32) || 1;
    var vivasEntrada = new Uint32Array((n + 1) * W);              // vivas al entrar en cada instrucción (n: la salida)
    var poner = function (arr, k, j) { arr[k * W + (j >>> 5)] |= (1 << (j & 31)); };
    var cambio = true;
    var tmp = new Uint32Array(W);
    while (cambio) {
        cambio = false;
        for (var k = n - 1; k >= 0; k--) {
            tmp.fill(0);
            suc[k].forEach(function (s) { for (var w = 0; w < W; w++) { tmp[w] |= vivasEntrada[s * W + w]; } });
            if (def[k] >= 0) { tmp[def[k] >>> 5] &= ~(1 << (def[k] & 31)); }
            usa[k].forEach(function (j) { if (j >= 0) { tmp[j >>> 5] |= (1 << (j & 31)); } });
            for (var w2 = 0; w2 < W; w2++) {
                if (vivasEntrada[k * W + w2] !== tmp[w2]) { vivasEntrada[k * W + w2] = tmp[w2]; cambio = true; }
            }
        }
    }
    // dos Z chocan si una se asigna mientras la otra está viva (después de esa instrucción)
    var choca = zs.map(function () { return {}; });
    for (var k2 = 0; k2 < n; k2++) {
        var d = def[k2];
        if (d < 0) { continue; }
        var despues = new Uint32Array(W);
        suc[k2].forEach(function (s) { for (var w = 0; w < W; w++) { despues[w] |= vivasEntrada[s * W + w]; } });
        for (var j = 0; j < m; j++) {
            if (j !== d && (despues[j >>> 5] & (1 << (j & 31)))) { choca[d][j] = true; choca[j][d] = true; }
        }
    }
    // colores, por orden de uso (las más usadas primero)
    var usos = zs.map(function () { return 0; });
    I.forEach(function (J) { ['v', 'a', 'b'].forEach(function (c) { var j = z(J[c]); if (j >= 0) { usos[j]++; } }); });
    var orden = zs.map(function (_, j) { return j; }).sort(function (a, b) { return usos[b] - usos[a] || a - b; });
    var color = zs.map(function () { return -1; }), usoColor = [];
    orden.forEach(function (j) {
        var ocupados = {};
        Object.keys(choca[j]).forEach(function (o) { if (color[o] >= 0) { ocupados[color[o]] = true; } });
        var c = 0;
        while (ocupados[c]) { c++; }
        color[j] = c;
        usoColor[c] = (usoColor[c] || 0) + usos[j];
    });
    // los colores más usados, los números más pequeños
    var porUso = usoColor.map(function (_, c) { return c; }).sort(function (a, b) { return usoColor[b] - usoColor[a] || a - b; });
    var numero = {};
    porUso.forEach(function (c, k) { numero[c] = k + 1; });
    var nombre = {};
    zs.forEach(function (v, j) { nombre[v] = 'Z' + numero[color[j]]; });
    return nombre;
}

/**
 * El mismo programa, más corto de codificar (sin macros: se expanden antes): dos variables Z que nunca están vivas a
 * la vez comparten nombre (como reparte un compilador los registros), y las Z y las etiquetas se renumeran desde 1,
 * las más usadas primero. Calcula lo mismo, y su código es mucho más corto.
 * @param {Function} P - un programa de GOTO-L
 * @returns {Function}
 */
function compactar(P) {
    _LcomprobarL(P, 'compactar');
    var Q = _LexpandirL(P), usosE = {}, presentes = {};
    Q.instrucciones.forEach(function (I) {
        if (I.etiqueta) { presentes[I.etiqueta] = true; usosE[I.etiqueta] = (usosE[I.etiqueta] || 0) + 1; }
        if (I.l) { usosE[I.l] = (usosE[I.l] || 0) + 1; }
    });
    var es = {}, ne = 0;
    Object.keys(usosE).sort(function (a, b) { return usosE[b] - usosE[a] || (a < b ? -1 : 1); })
          .forEach(function (l) { if (presentes[l]) { es[l] = _LetiqDeNum(++ne); } });
    var sinDestino = _LetiqDeNum(ne + 1);
    var zs = _LclasesDeZ(Q.instrucciones);
    var fv = function (v) { return _Lletra(v) === 'Z' ? zs[v] : v; };
    var fe = function (l) { return l in es ? es[l] : sinDestino; };
    return _Lprograma(Q.instrucciones.map(function (I) { return _Lrenombrar(I, fv, fe); }));
}

// ── Los programas de la librería, escritos en GOTO-L ───────────────────────────────────────────────────────────────

function _Ldefinir(nombre, texto, publico) {
    var P = _LgotoLCon(texto, _LINTERNOS);
    P.nombre = nombre;
    _LINTERNOS[nombre] = P;
    return P;
}

// [nil] (verdadero) si |X1| = |X2|; nil si no
_Ldefinir('mismaLongitud', `
        Z1 <- X1
        Z2 <- X2
    [A] IF Z1 = nil GOTO B
        IF Z2 = nil GOTO E
        Z1 <- tl(Z1)
        Z2 <- tl(Z2)
        GOTO A
    [B] IF Z2 != nil GOTO E
        Y <- 1
`);

// el elemento de la lista X1 en la posición |X2| (desde 0); nil si no lo hay
_Ldefinir('nesimo', `
        Z1 <- X1
        Z2 <- X2
    [A] IF Z2 = nil GOTO B
        Z1 <- tl(Z1)
        Z2 <- tl(Z2)
        GOTO A
    [B] Y <- hd(Z1)
`);

// la lista X1 con el elemento de la posición |X2| cambiado por X3 (si es más corta, se alarga con nil)
_Ldefinir('actualizar', `
        Z1 <- X1                       # lo que queda por recorrer
        Z2 <- X2                       # los pasos que faltan
    [A] IF Z2 = nil GOTO B
        Z3 <- cons(hd(Z1), Z3)         # lo recorrido, al revés
        Z1 <- tl(Z1)
        Z2 <- tl(Z2)
        GOTO A
    [B] Y <- cons(X3, tl(Z1))
    [C] IF Z3 = nil GOTO E
        Y <- cons(hd(Z3), Y)
        Z3 <- tl(Z3)
        GOTO C
`);

/**
 * invertir(X1): la lista X1 al revés (un programa de GOTO-L; vale como macro: Y <- invertir(X)).
 * @type {Function}
 */
var invertir = _Ldefinir('invertir', `
        Z1 <- X1
    [A] IF Z1 = nil GOTO E
        Y <- cons(hd(Z1), Y)
        Z1 <- tl(Z1)
        GOTO A
`);

/**
 * concatenar(X1, X2): los elementos de X1 seguidos de los de X2 (un programa de GOTO-L; vale como macro).
 * @type {Function}
 */
var concatenar = _Ldefinir('concatenar', `
        Z1 <- invertir(X1)
        Y <- X2
    [A] IF Z1 = nil GOTO E
        Y <- cons(hd(Z1), Y)
        Z1 <- tl(Z1)
        GOTO A
`);

/**
 * iguales(X1, X2): [nil] (el numeral 1, «verdadero») si las dos listas son el mismo árbol, nil si no (un programa de
 * GOTO-L; vale como predicado: IF iguales(V, W) GOTO L).
 * @type {Function}
 */
var iguales = _Ldefinir('iguales', `
        Z1 <- [[X1, X2]]               # la pila de los pares que faltan por comparar
    [A] IF Z1 = nil GOTO C             # no queda ninguno: son iguales
        Z2 <- hd(Z1)
        Z1 <- tl(Z1)
        Z3 <- hd(Z2)
        Z4 <- hd(tl(Z2))
        IF Z3 = nil GOTO B
        IF Z4 = nil GOTO E             # cons y nil: distintos
        Z1 <- cons([hd(Z3), hd(Z4)], cons([tl(Z3), tl(Z4)], Z1))
        GOTO A
    [B] IF Z4 != nil GOTO E            # nil y cons: distintos
        GOTO A
    [C] Y <- 1
`);

// el resto del programa X1 desde la primera instrucción con etiqueta (a ≠ 0) de longitud |X2|; nil si no la hay
_Ldefinir('buscar', `
        Y <- X1
    [A] IF Y = nil GOTO E
        Z1 <- hd(hd(Y))                # la etiqueta de la instrucción
        IF Z1 = nil GOTO B             # sin etiqueta: no es un destino
        IF mismaLongitud(Z1, X2) GOTO E
    [B] Y <- tl(Y)
        GOTO A
`);

/**
 * universal(c, [x1, …, xn]): el PROGRAMA UNIVERSAL, escrito en GOTO-L. Ejecuta el programa de código c con las
 * entradas x1, …, xn y devuelve lo que este devuelve: ψ_universal(c, [x1, …, xn]) = φ_c^(n)(x1, …, xn) (y no para si
 * el programa no para). Guarda el estado en una lista, [Y, X1, Z1, X2, Z2, …] (la variable de número k, en la
 * posición k − 1), y lo que queda del programa, desde la instrucción que toca.
 * @type {Function}
 */
var universal = _Ldefinir('universal', `
        Z1 <- X2                       # el entorno inicial: [nil, x1, nil, x2, nil, …, xn]
    [A] IF Z1 = nil GOTO B
        Z2 <- cons(hd(Z1), cons(nil, Z2))
        Z1 <- tl(Z1)
        GOTO A
    [B] Z3 <- invertir(Z2)             # Z3: el estado
        Z4 <- X1                       # Z4: el programa, desde la instrucción que toca
    [C] IF Z4 = nil GOTO D             # no quedan instrucciones: para
        Z5 <- hd(Z4)                   # la instrucción [a, b, v, u, w]
        Z6 <- hd(tl(Z5))               # b, su tipo
        Z7 <- tl(hd(tl(tl(Z5))))       # la posición de V en el estado (#V − 1)
        Z8 <- hd(tl(tl(tl(Z5))))       # u
        Z4 <- tl(Z4)                   # de entrada, la instrucción siguiente
        IF Z6 = nil GOTO A2            # 0: V <- cons(U, W)
        Z6 <- tl(Z6)
        IF Z6 = nil GOTO B2            # 1: V <- hd(U)
        Z6 <- tl(Z6)
        IF Z6 = nil GOTO C2            # 2: V <- tl(U)
        Z9 <- nesimo(Z3, Z7)           # 3: IF V != nil GOTO L
        IF Z9 = nil GOTO C
        Z4 <- buscar(X1, Z8)           # salta a la primera instrucción con la etiqueta L (si no hay, para)
        GOTO C
   [A2] Z9 <- cons(nesimo(Z3, tl(Z8)), nesimo(Z3, tl(hd(tl(tl(tl(tl(Z5))))))))
        GOTO D2
   [B2] Z9 <- hd(nesimo(Z3, tl(Z8)))
        GOTO D2
   [C2] Z9 <- tl(nesimo(Z3, tl(Z8)))
   [D2] Z3 <- actualizar(Z3, Z7, Z9)
        GOTO C
    [D] Y <- hd(Z3)
`);

/**
 * fijar(p, u, m): el código del programa que pone u en X_{m+1} y sigue con el programa de código p (un programa de
 * GOTO-L: el S^m_1 del teorema de parametrización). Las instrucciones que construyen u usan Y como pila, Z1 y X_{m+1}
 * como auxiliares y Z2 (que vale nil) para meter nil; al acabar dejan Y, Z1 y Z2 en nil, y u en X_{m+1}.
 * @type {Function}
 */
var fijar = _Ldefinir('fijar', `
        Z3 <- 2                        # K = #(X_{m+1}) = 2m + 2
        Z4 <- X3
    [A] IF Z4 = nil GOTO B
        Z3 <- cons(nil, cons(nil, Z3))
        Z4 <- tl(Z4)
        GOTO A
    [B] Z2 <- [0, 0, 1, 5, 1]          # Y <- cons(Z2, Y)      (meter nil en la pila)
        Z7 <- [0, 1, Z3, 1]            # X_{m+1} <- hd(Y)
        Z8 <- [0, 2, 1, 1]             # Y <- tl(Y)
        Z9 <- [0, 1, 3, 1]             # Z1 <- hd(Y)
        Z10 <- [0, 0, Z3, 3, Z3]       # X_{m+1} <- cons(Z1, X_{m+1})
        Z11 <- [0, 0, 1, Z3, 1]        # Y <- cons(X_{m+1}, Y)
        Z12 <- [0, 2, 3, 5]            # Z1 <- tl(Z2)
        Z13 <- cons(1, nil)            # lo pendiente: cons(nil, v) = construir v;  cons(1, nil) = juntar
        Z1 <- [cons(nil, X2)]
    [C] IF Z1 = nil GOTO D             # Z6: las instrucciones, al revés
        Z4 <- hd(Z1)
        Z1 <- tl(Z1)
        Z5 <- hd(Z4)
        IF Z5 != nil GOTO C2
        Z5 <- tl(Z4)                   # el valor por construir
        IF Z5 != nil GOTO A2
        Z6 <- cons(Z2, Z6)             # nil: meterlo en la pila
        GOTO C
   [A2] Z1 <- cons(cons(nil, hd(Z5)), cons(cons(nil, tl(Z5)), cons(Z13, Z1)))
        GOTO C
   [C2] Z6 <- cons(Z11, cons(Z10, cons(Z8, cons(Z9, cons(Z8, cons(Z7, Z6))))))    # juntar
        GOTO C
    [D] Z6 <- cons(Z12, cons(Z8, cons(Z7, Z6)))                                 # al final
        Y <- X1                        # las instrucciones, en su orden, delante de p
    [E2] IF Z6 = nil GOTO E
        Y <- cons(hd(Z6), Y)
        Z6 <- tl(Z6)
        GOTO E2
`);
// (las instrucciones de «juntar», en orden: X_{m+1} <- hd(Y); Y <- tl(Y); Z1 <- hd(Y); Y <- tl(Y);
//  X_{m+1} <- cons(Z1, X_{m+1}); Y <- cons(X_{m+1}, Y); y al final: X_{m+1} <- hd(Y); Y <- tl(Y); Z1 <- tl(Z2))

// Lo mismo que fijar, calculado en JavaScript (da EXACTAMENTE la misma lista): el código de las instrucciones que
// ponen u en X_{m+1}, seguido de p
function _LcodigoFijar(p, u, m) {
    var K = 2 * m + 2;
    var meter = valor([0, 0, 1, 5, 1]);
    var juntar = [[0, 1, K, 1], [0, 2, 1, 1], [0, 1, 3, 1], [0, 2, 1, 1], [0, 0, K, 3, K], [0, 0, 1, K, 1]].map(valor);
    var finales = [[0, 1, K, 1], [0, 2, 1, 1], [0, 2, 3, 5]].map(valor);
    var codigos = [], pendiente = [{construir: true, v: u}];
    while (pendiente.length) {
        var t = pendiente.pop();
        if (!t.construir) { Array.prototype.push.apply(codigos, juntar); continue; }
        if (t.v === nil) { codigos.push(meter); continue; }
        pendiente.push({construir: false}, {construir: true, v: t.v.tl}, {construir: true, v: t.v.hd});
    }
    Array.prototype.push.apply(codigos, finales);
    var r = p;
    for (var k = codigos.length - 1; k >= 0; k--) { r = new _LPar(codigos[k], r); }
    return r;
}

/**
 * S^m_n para GOTO-L: parametrizar(m, u1, …, un, P) es el programa que, con las entradas x1, …, xm, hace lo que P con
 * x1, …, xm, u1, …, un (pone u1, …, un en X_{m+1}, …, X_{m+n} y sigue con P). Calcula lo mismo que el programa fijar,
 * en JavaScript. Con un código en lugar de P, da el código.
 * @param {number} m - las entradas que quedan libres
 * @param {...*} argumentos - u1, …, un y, al final, P (un programa de GOTO-L o su código)
 * @returns {Function|Object} el programa (o su código, si se le ha dado un código)
 */
function parametrizar(m) {
    var args = Array.prototype.slice.call(arguments, 1);
    if (!Number.isInteger(m) || m < 0) { throw new TypeError('parametrizar: m es un número natural'); }
    if (args.length < 2) { throw new TypeError('parametrizar(m, u1, …, un, P): faltan los valores o el programa'); }
    var P = args.pop(), esPrograma = _esProgramaL(P);
    var c = esPrograma ? codigoDe(P) : valor(P);
    // S^m_{k+1}(u1, …, u_{k+1}, e) = S^m_k(u1, …, uk, S^{m+k}_1(u_{k+1}, e)): la última primero
    for (var k = args.length - 1; k >= 0; k--) { c = _LcodigoFijar(c, valor(args[k]), m + k); }
    return esPrograma ? programaDe(c) : c;
}

// ── El teorema de recursión ────────────────────────────────────────────────────────────────────────────────────────

/**
 * Un programa e que conoce su propio código: dado un programa f de GOTO-L con dos entradas, devuelve e tal que
 * ψ_e(x) = ψ_f(x, ⌜e⌝) para toda x. Como en la demostración: A(x, w) = f(x, fijar(w, w, 1)), y
 * e = fijar(⌜A⌝, ⌜A⌝, 1), con A sin macros y compactado.
 * @param {Function} f - un programa de GOTO-L de dos entradas
 * @returns {Function} el programa e
 */
function autorreferente(f) {
    _LcomprobarL(f, 'autorreferente');
    var A = compactar(_LgotoLCon('Y <- f(X1, fijar(X2, X2, 1))', {f: f, fijar: fijar}));
    return programaDe(_LcodigoFijar(codigoDe(A), codigoDe(A), 1));
}

/**
 * El teorema de recursión de Kleene: dado un programa t de GOTO-L que transforma códigos (con una entrada, y que pare
 * siempre), devuelve un programa e tal que φ_e = φ_{t(⌜e⌝)} (e hace lo mismo que el programa de código t(⌜e⌝)).
 * Es autorreferente(f) con f(x, y) = universal(t(y), [x]).
 * @param {Function} t - un programa de GOTO-L que transforma códigos
 * @returns {Function} el programa e
 */
function puntoFijo(t) {
    _LcomprobarL(t, 'puntoFijo');
    var f = _LgotoLCon('Y <- universal(t(X2), [X1])', {t: t, universal: universal});
    return autorreferente(f);
}

// (en Node, para las prácticas y las pruebas: const L = require("../../Librerias/Listas.js"))
if (typeof module !== "undefined" && module.exports) {
    module.exports = {nil, cons, hd, tl, numeral, valor, lista, aNumero, mismoValor, numeroDeLista, listaDeNumero,
                      gotoL, pasos, mostrar, longitud, variables, tieneMacros, expandirUna, expandir, estadoInicial,
                      esTerminal, sucesor, computacion, traza, psi, deGoto, codigoDe, programaDe, compactar, invertir,
                      concatenar, iguales, universal, fijar, parametrizar, autorreferente, puntoFijo,
                      limiteDePasos: _LG.limiteDePasos, goto: _LG.goto};
}
