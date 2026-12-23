#=
figuras.jl — las figuras PROPIAS del capítulo «Preliminares», REPRODUCIBLES: este script las vuelve a dibujar. Solo usa
Julia (escribe el SVG a mano), así que no necesita ningún paquete:

    julia Temas/Preliminares/img/figuras.jl

- producto_cartesiano.svg: el producto cartesiano A × B como la tabla de todos los pares.
- tipos_de_funciones.svg: una función cualquiera, una inyectiva, una sobreyectiva y una biyectiva, con flechas.
- composicion.svg: la composición g ∘ f de f: A → B y g: B → C.
- cantor.svg: la función J de Cantor, J(x, y) = (x + y)(x + y + 1)/2 + x, que recorre ℕ² por diagonales.
- diagonal_cantor.svg: el argumento diagonal de Cantor: los subconjuntos f(0), f(1), … de ℕ como filas de 0 y 1, y D,
  la diagonal cambiada, que no es ninguna fila.
- diagonal_algoritmos.svg: el mismo argumento con los algoritmos A₀, A₁, … y sus valores: D(n) = A_n(n) + 1.
=#

const TINTA = "#1d3a5f"         # el acento del códice
const SUAVE = "#e8eef5"
const GRIS = "#555"
const LETRA = "font-family=\"Georgia, 'Times New Roman', serif\""

"Escribe un SVG con esos trozos y una punta de flecha (`url(#punta)`) ya definida."
function escribir_svg(fichero, ancho, alto, trozos)
    open(fichero, "w") do f
        println(f, """<svg xmlns="http://www.w3.org/2000/svg" width="$ancho" height="$alto" viewBox="0 0 $ancho $alto">""")
        println(f, """  <defs><marker id="punta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="$TINTA"/></marker></defs>""")
        foreach(t -> println(f, "  ", t), trozos)
        println(f, "</svg>")
    end
    return fichero
end

texto(x, y, s; tam = 16, ancla = "middle", cursiva = false, color = "#222") =
    """<text x="$x" y="$y" text-anchor="$ancla" $LETRA font-size="$tam"$(cursiva ? " font-style=\"italic\"" : "") fill="$color">$s</text>"""

"Una flecha de (x1,y1) a (x2,y2), que se para un poco antes de llegar (para no tapar el punto)."
function flecha(x1, y1, x2, y2; recorte = 6, color = TINTA, ancho = 1.6)
    d = hypot(x2 - x1, y2 - y1)
    ux, uy = (x2 - x1) / d, (y2 - y1) / d
    a, b = x1 + ux * recorte, y1 + uy * recorte
    c, e = x2 - ux * recorte, y2 - uy * recorte
    """<line x1="$(round(a; digits=1))" y1="$(round(b; digits=1))" x2="$(round(c; digits=1))" y2="$(round(e; digits=1))" stroke="$color" stroke-width="$ancho" marker-end="url(#punta)"/>"""
end

# ── El producto cartesiano ────────────────────────────────────────────────────────────────────────────────────────

"A × B con A = {x, y, z} (filas) y B = {1, 2, 3} (columnas): cada casilla es un par (a, b)."
function producto_cartesiano(fichero)
    A, B = ["x", "y", "z"], ["1", "2", "3"]
    celda, x0, y0 = 58, 70, 60
    t = String[]
    # B, arriba, y A, a la izquierda, como conjuntos
    push!(t, """<ellipse cx="$(x0 + 1.5celda)" cy="30" rx="$(1.75celda)" ry="17" fill="$SUAVE" stroke="$TINTA"/>""")
    push!(t, """<ellipse cx="35" cy="$(y0 + 1.5celda)" rx="17" ry="$(1.75celda)" fill="$SUAVE" stroke="$TINTA"/>""")
    push!(t, texto(x0 + 3celda + 30, 35, "B"; tam = 18, cursiva = true))
    push!(t, texto(35, y0 + 3celda + 35, "A"; tam = 18, cursiva = true))
    for (j, b) in enumerate(B)
        push!(t, texto(x0 + (j - 0.5) * celda, 36, b))
    end
    for (i, a) in enumerate(A)
        push!(t, texto(35, y0 + (i - 0.5) * celda + 6, a; cursiva = true))
        for (j, b) in enumerate(B)
            push!(t, """<rect x="$(x0 + (j - 1) * celda + 2)" y="$(y0 + (i - 1) * celda + 2)" width="$(celda - 4)" height="$(celda - 4)" rx="6" fill="white" stroke="$TINTA"/>""")
            push!(t, texto(x0 + (j - 0.5) * celda, y0 + (i - 0.5) * celda + 6, "(<tspan font-style=\"italic\">$a</tspan>, $b)"; tam = 15))
        end
    end
    push!(t, texto(x0 + 1.5celda, y0 + 3celda + 35, "A × B"; tam = 18, cursiva = true))
    escribir_svg(fichero, x0 + 3celda + 50, y0 + 3celda + 50, t)
end

# ── Los tipos de funciones ────────────────────────────────────────────────────────────────────────────────────────

"Un panel: los puntos de A (izquierda) y de B (derecha), las flechas a ↦ f(a) y su nombre debajo."
function panel!(t, x0, nA, nB, pares, nombre)
    paso, y0, sep = 26, 40, 90
    yA(i) = y0 + (i - 1) * paso
    yB(j) = y0 + (j - 1) * paso
    push!(t, texto(x0, 22, "A"; cursiva = true, color = TINTA))
    push!(t, texto(x0 + sep, 22, "B"; cursiva = true, color = TINTA))
    for (i, j) in pares
        push!(t, flecha(x0, yA(i), x0 + sep, yB(j)))
    end
    for i in 1:nA
        push!(t, """<circle cx="$x0" cy="$(yA(i))" r="4.5" fill="$TINTA"/>""")
    end
    for j in 1:nB
        push!(t, """<circle cx="$(x0 + sep)" cy="$(yB(j))" r="4.5" fill="white" stroke="$TINTA" stroke-width="1.6"/>""")
    end
    for (k, linea) in enumerate(split(nombre, '|'))
        push!(t, texto(x0 + sep / 2, y0 + 5paso + 6 + 18k, linea; tam = 14))
    end
end

"Cuatro funciones de A en B: cualquiera, inyectiva (no sobreyectiva), sobreyectiva (no inyectiva) y biyectiva."
function tipos_de_funciones(fichero)
    t = String[]
    ancho_panel = 150
    panel!(t, 30, 5, 5, [(1, 2), (2, 2), (3, 3), (4, 3), (5, 4)], "Ni inyectiva|ni sobreyectiva")
    panel!(t, 30 + ancho_panel, 4, 5, [(1, 2), (2, 1), (3, 3), (4, 4)], "Inyectiva,|no sobreyectiva")
    panel!(t, 30 + 2ancho_panel, 5, 4, [(1, 2), (2, 1), (3, 3), (4, 3), (5, 4)], "Sobreyectiva,|no inyectiva")
    panel!(t, 30 + 3ancho_panel, 5, 5, [(1, 2), (2, 1), (3, 4), (4, 5), (5, 3)], "Biyectiva")
    escribir_svg(fichero, 30 + 4ancho_panel - 30, 230, t)
end

# ── La composición ────────────────────────────────────────────────────────────────────────────────────────────────

"f: A → B y g: B → C; el punto x, su imagen f(x) y g(f(x)), y la flecha directa g ∘ f."
function composicion(fichero)
    t = String[]
    cx = [90, 270, 450]
    cy, y = 110, 105
    for (c, nombre) in zip(cx, ["A", "B", "C"])
        push!(t, """<ellipse cx="$c" cy="$cy" rx="55" ry="75" fill="$SUAVE" stroke="$TINTA" stroke-width="1.5"/>""")
        push!(t, texto(c, 25, nombre; tam = 18, cursiva = true, color = TINTA))
    end
    for c in cx
        push!(t, """<circle cx="$c" cy="$y" r="4.5" fill="$TINTA"/>""")
    end
    push!(t, texto(cx[1], y + 25, "x"; cursiva = true))
    push!(t, texto(cx[2], y + 25, "f(x)"; cursiva = true))
    push!(t, texto(cx[3], y + 25, "g(f(x))"; cursiva = true))
    push!(t, flecha(cx[1], y, cx[2], y; recorte = 8))
    push!(t, flecha(cx[2], y, cx[3], y; recorte = 8))
    push!(t, texto((cx[1] + cx[2]) / 2, y - 10, "f"; cursiva = true, color = TINTA))
    push!(t, texto((cx[2] + cx[3]) / 2, y - 10, "g"; cursiva = true, color = TINTA))
    # la composición, por debajo
    yb = cy + 100
    push!(t, """<path d="M $(cx[1]) $(y + 32) V $yb H $(cx[3]) V $(y + 36)" fill="none" stroke="#b03030" stroke-width="1.6" marker-end="url(#punta)"/>""")
    push!(t, texto(cx[2], yb - 8, "g ∘ f"; cursiva = true, color = "#b03030"))
    escribir_svg(fichero, 540, yb + 15, t)
end

# ── La función J de Cantor ────────────────────────────────────────────────────────────────────────────────────────

"La numeración de Cantor de ℕ²: J(x, y) = (x + y)(x + y + 1)/2 + x, la MISMA fórmula que el texto."
J(x, y) = (x + y) * (x + y + 1) ÷ 2 + x

"Los pares con x + y ≤ n, cada uno con su número J(x, y), y el recorrido 0 → 1 → 2 → … por diagonales."
function cantor(fichero; n = 4)
    paso, x0, y0 = 62, 55, 35 + n * 62          # (x0, y0): el origen; la y crece hacia arriba
    px(x) = x0 + x * paso
    py(y) = y0 - y * paso
    t = String[]
    # los ejes
    push!(t, flecha(x0, y0, px(n) + 40, y0; recorte = 0, color = GRIS, ancho = 1.2))
    push!(t, flecha(x0, y0, x0, py(n) - 25; recorte = 0, color = GRIS, ancho = 1.2))
    push!(t, texto(px(n) + 40, y0 + 30, "x"; cursiva = true, color = GRIS))
    push!(t, texto(x0 - 22, py(n) - 18, "y"; cursiva = true, color = GRIS))
    for k in 0:n
        push!(t, texto(px(k), y0 + 30, string(k); tam = 14, color = GRIS))
        k > 0 && push!(t, texto(x0 - 26, py(k) + 5, string(k); tam = 14, color = GRIS))
    end
    # el recorrido: cada número al siguiente (dentro de una diagonal, sólido; el salto a la siguiente, discontinuo)
    pares = sort([(x, y) for x in 0:n for y in 0:n if x + y <= n]; by = p -> J(p...))
    for k in 1:length(pares)-1
        (a, b), (c, d) = pares[k], pares[k+1]
        if a + b == c + d
            push!(t, flecha(px(a), py(b), px(c), py(d); recorte = 13))
        else
            push!(t, replace(flecha(px(a), py(b), px(c), py(d); recorte = 13, color = "#b03030", ancho = 1.2),
                             "/>" => " stroke-dasharray=\"5 4\" opacity=\"0.7\"/>"))
        end
    end
    for (x, y) in pares
        push!(t, """<circle cx="$(px(x))" cy="$(py(y))" r="11" fill="white" stroke="$TINTA" stroke-width="1.4"/>""")
        push!(t, texto(px(x), py(y) + 5, string(J(x, y)); tam = 13, color = TINTA))
    end
    escribir_svg(fichero, px(n) + 60, y0 + 42, t)
end

# ── El argumento diagonal ─────────────────────────────────────────────────────────────────────────────────────────

"""
Una tabla infinita (se ven sus primeras filas y columnas) con la DIAGONAL resaltada y, debajo, la fila nueva que se
construye cambiando cada valor de la diagonal: no puede ser ninguna de las filas, porque difiere de la fila n en la
columna n. La misma figura sirve para los subconjuntos de ℕ (filas de 0 y 1) y para los algoritmos (filas de valores).
"""
function diagonal(fichero, filas, valores, nueva, columna)
    n = length(valores)                       # filas y columnas que se ven
    celda, x0, y0 = 46, 86, 40
    t = String[]
    for j in 0:n-1                            # las columnas: 0, 1, 2, …
        push!(t, texto(x0 + (j + 0.5) * celda, y0 - 12, "$j"; tam = 15, color = GRIS))
    end
    push!(t, texto(x0 + (n + 0.5) * celda, y0 - 12, "…"; tam = 15, color = GRIS))
    push!(t, texto(x0 + n * celda / 2, y0 - 30, columna; tam = 14, cursiva = true, color = GRIS))
    for i in 0:n-1
        y = y0 + i * celda
        push!(t, texto(x0 - 12, y + celda / 2 + 6, filas[i+1]; tam = 16, ancla = "end"))
        for j in 0:n-1
            diag = i == j
            push!(t, """<rect x="$(x0 + j * celda + 2)" y="$(y + 2)" width="$(celda - 4)" height="$(celda - 4)" rx="6" fill="$(diag ? SUAVE : "white")" stroke="$TINTA" stroke-width="$(diag ? 2.4 : 1)"/>""")
            push!(t, texto(x0 + (j + 0.5) * celda, y + celda / 2 + 6, valores[i+1][j+1]; tam = 16,
                           color = diag ? TINTA : "#222"))
        end
        push!(t, texto(x0 + (n + 0.5) * celda, y + celda / 2 + 6, "…"; tam = 15, color = GRIS))
    end
    push!(t, texto(x0 + n * celda / 2, y0 + n * celda + 18, "⋮"; tam = 18, color = GRIS))
    # la fila nueva, la diagonal cambiada
    yD = y0 + n * celda + 34
    push!(t, texto(x0 - 12, yD + celda / 2 + 6, nueva[1]; tam = 16, ancla = "end", color = TINTA))
    for j in 0:n-1
        push!(t, """<rect x="$(x0 + j * celda + 2)" y="$(yD + 2)" width="$(celda - 4)" height="$(celda - 4)" rx="6" fill="$TINTA"/>""")
        push!(t, texto(x0 + (j + 0.5) * celda, yD + celda / 2 + 6, nueva[2][j+1]; tam = 16, color = "white"))
        # de la diagonal a la fila nueva (al principio: las casillas, blancas, la tapan)
        pushfirst!(t, """<line x1="$(x0 + (j + 0.5) * celda)" y1="$(y0 + (j + 1) * celda - 4)" x2="$(x0 + (j + 0.5) * celda)" y2="$(yD - 2)" stroke="$TINTA" stroke-width="1" stroke-dasharray="3,4" opacity="0.6"/>""")
    end
    push!(t, texto(x0 + (n + 0.5) * celda, yD + celda / 2 + 6, "…"; tam = 15, color = GRIS))
    escribir_svg(fichero, x0 + (n + 1) * celda + 12, yD + celda + 8, t)
end

"Los subconjuntos f(0), f(1), … de ℕ, como filas de 0 y 1 (1 si m ∈ f(n)), y D = {n : n ∉ f(n)}."
function diagonal_cantor(fichero)
    bits = ["1 0 1 1 0 1", "0 0 0 0 0 0", "1 1 1 1 1 1", "0 1 0 0 1 1", "1 0 0 1 0 0", "0 1 1 0 1 1"]
    valores = [split(b) for b in bits]
    nueva = [v[i] == "1" ? "0" : "1" for (i, v) in enumerate(valores)]
    filas = ["<tspan font-style=\"italic\">f</tspan>($i)" for i in 0:5]
    diagonal(fichero, filas, valores, ("<tspan font-style=\"italic\">D</tspan>", nueva),
             "¿pertenece m a f(n)? (1 sí, 0 no)")
end

"Los algoritmos A₀, A₁, … y sus valores A_n(m), y D(n) = A_n(n) + 1."
function diagonal_algoritmos(fichero)
    numeros = [[0, 1, 2, 3, 4, 5], [7, 7, 7, 7, 7, 7], [0, 2, 4, 6, 8, 10],
               [1, 0, 1, 0, 1, 0], [0, 1, 4, 9, 16, 25], [3, 1, 4, 1, 5, 9]]
    valores = [string.(f) for f in numeros]
    nueva = [string(numeros[i][i] + 1) for i in 1:6]
    filas = ["<tspan font-style=\"italic\">A</tspan><tspan font-size=\"11\" dy=\"4\">$i</tspan>" for i in 0:5]
    diagonal(fichero, filas, valores, ("<tspan font-style=\"italic\">D</tspan>", nueva),
             "A<tspan font-size=\"10\" dy=\"4\">n</tspan><tspan dy=\"-4\">(m): el valor de A</tspan><tspan font-size=\"10\" dy=\"4\">n</tspan><tspan dy=\"-4\"> en la entrada m</tspan>")
end

producto_cartesiano(joinpath(@__DIR__, "producto_cartesiano.svg"))
tipos_de_funciones(joinpath(@__DIR__, "tipos_de_funciones.svg"))
composicion(joinpath(@__DIR__, "composicion.svg"))
cantor(joinpath(@__DIR__, "cantor.svg"))
diagonal_cantor(joinpath(@__DIR__, "diagonal_cantor.svg"))
diagonal_algoritmos(joinpath(@__DIR__, "diagonal_algoritmos.svg"))
