#=
figuras.jl — las figuras PROPIAS del capítulo «Programas sobre Listas», REPRODUCIBLES: este script las vuelve a
dibujar. Solo usa Julia (escribe el SVG a mano), así que no necesita ningún paquete:

    julia Temas/Listas/img/figuras.jl

- arbol_lista.svg: la lista [2̄, nil, 1̄] como árbol binario: cada nodo es un cons (a la izquierda, la cabeza; a la
  derecha, la cola), y cada hoja, nil. El esqueleto de la lista, la rama de las colas, en trazo grueso.
- torre.svg: el programa universal ejecutando su propio código, que ejecuta el de rev: tres niveles de intérprete.
=#

const TINTA = "#1d3a5f"         # el acento del códice
const SUAVE = "#e8eef5"
const GRIS = "#555"
const LETRA = "font-family=\"Georgia, 'Times New Roman', serif\""

"Escribe un SVG con esos trozos."
function escribir_svg(fichero, ancho, alto, trozos)
    open(fichero, "w") do f
        println(f, """<svg xmlns="http://www.w3.org/2000/svg" width="$ancho" height="$alto" viewBox="0 0 $ancho $alto">""")
        println(f, """  <defs><marker id="punta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="$TINTA"/></marker></defs>""")
        foreach(t -> println(f, "  ", t), trozos)
        println(f, "</svg>")
    end
    return fichero
end

texto(x, y, s; tam = 15, ancla = "middle", cursiva = false, color = "#222") =
    """<text x="$x" y="$y" text-anchor="$ancla" $LETRA font-size="$tam"$(cursiva ? " font-style=\"italic\"" : "") fill="$color">$s</text>"""

barra(s) = "<tspan text-decoration=\"overline\">$s</tspan>"      # el numeral n̄

# ── Una lista como árbol ──────────────────────────────────────────────────────────────────────────────────────────

# Un árbol: `nothing` es nil, y una tupla (a, b) es cons(a, b).
lista_de(elementos...) = foldr((a, b) -> (a, b), elementos; init = nothing)
numeral(n) = lista_de(fill(nothing, n)...)

"Coloca el árbol: las hojas, de izquierda a derecha, una por columna; cada nodo, en el centro de sus dos hijos."
function colocar!(pos, arbol, prof, siguiente)
    if arbol === nothing
        push!(pos, (arbol = arbol, x = siguiente[], prof = prof, hijos = Int[]))
        siguiente[] += 1
        return length(pos)
    end
    i = colocar!(pos, arbol[1], prof + 1, siguiente)
    d = colocar!(pos, arbol[2], prof + 1, siguiente)
    push!(pos, (arbol = arbol, x = (pos[i].x + pos[d].x) / 2, prof = prof, hijos = [i, d]))
    return length(pos)
end

function arbol_lista(fichero)
    elementos = (numeral(2), nothing, numeral(1))
    arbol = lista_de(elementos...)
    pos = []
    raiz = colocar!(pos, arbol, 0, Ref(0))
    dx, dy, x0, y0 = 62, 70, 50, 58
    X(k) = x0 + pos[k].x * dx
    Y(k) = y0 + pos[k].prof * dy
    # el esqueleto: la raíz y sus colas
    esqueleto = [raiz]
    while !isempty(pos[esqueleto[end]].hijos)
        push!(esqueleto, pos[esqueleto[end]].hijos[2])
    end
    t = String[]
    for (k, p) in enumerate(pos), (lado, h) in enumerate(p.hijos)
        grueso = k in esqueleto && h in esqueleto
        push!(t, """<line x1="$(X(k))" y1="$(Y(k))" x2="$(X(h))" y2="$(Y(h))" stroke="$(grueso ? TINTA : GRIS)" stroke-width="$(grueso ? 3.2 : 1.3)"/>""")
    end
    # hd y tl, en las dos ramas de la raíz
    i, d = pos[raiz].hijos
    push!(t, texto((X(raiz) + X(i)) / 2 - 16, (Y(raiz) + Y(i)) / 2 - 2, "hd"; tam = 13, color = GRIS, cursiva = true))
    push!(t, texto((X(raiz) + X(d)) / 2 + 16, (Y(raiz) + Y(d)) / 2 - 2, "tl"; tam = 13, color = GRIS, cursiva = true))
    for (k, p) in enumerate(pos)
        if p.arbol === nothing
            push!(t, """<rect x="$(X(k) - 17)" y="$(Y(k) - 11)" width="34" height="22" rx="5" fill="$SUAVE" stroke="$TINTA" stroke-width="1"/>""")
            push!(t, texto(X(k), Y(k) + 5, "nil"; tam = 12, color = TINTA))
        else
            push!(t, """<circle cx="$(X(k))" cy="$(Y(k))" r="$(k in esqueleto ? 9 : 7)" fill="$TINTA"/>""")
        end
    end
    push!(t, texto(X(raiz), Y(raiz) - 22, "[" * barra("2") * ", nil, " * barra("1") * "]"; tam = 16, color = TINTA))
    # debajo de cada cabeza, qué elemento es
    fondo = y0 + maximum(p.prof for p in pos) * dy + 40
    nombres = (barra("2") * " = [nil, nil]", "nil", barra("1") * " = [nil]")
    nodo = raiz
    for nombre in nombres
        cabeza = pos[nodo].hijos[1]
        hojas = Float64[]
        pila = [cabeza]
        while !isempty(pila)              # las columnas que ocupa el subárbol de la cabeza
            k = pop!(pila)
            isempty(pos[k].hijos) ? push!(hojas, X(k)) : append!(pila, pos[k].hijos)
        end
        a, b = minimum(hojas) - 18, maximum(hojas) + 18
        push!(t, """<path d="M$a,$(fondo - 14) L$a,$(fondo - 8) L$b,$(fondo - 8) L$b,$(fondo - 14)" fill="none" stroke="$GRIS" stroke-width="1"/>""")
        push!(t, texto((a + b) / 2, fondo + 10, nombre; tam = 14))
        nodo = pos[nodo].hijos[2]
    end
    ancho = x0 + (count(p -> p.arbol === nothing, pos) - 1) * dx + 50
    escribir_svg(fichero, ancho, fondo + 22, t)
end

# ── El programa universal, ejecutándose a sí mismo ────────────────────────────────────────────────────────────────

function torre(fichero)
    niveles = [
        ("el intérprete de la librería, en JavaScript, ejecuta", "white"),
        ("<tspan font-style=\"italic\">U</tspan> con las entradas ⌜<tspan font-style=\"italic\">U</tspan>⌝ y [⌜rev⌝, [[1, 2]]], que simula", "#f2f5f9"),
        ("el programa de código ⌜<tspan font-style=\"italic\">U</tspan>⌝ con las entradas ⌜rev⌝ y [[1, 2]], que simula", SUAVE),
        ("el programa de código ⌜rev⌝ con la entrada [1, 2]", "#d5e0ec"),
    ]
    ancho, alto = 640, 280
    lado, arriba, abajo = 26, 42, 14          # lo que entra cada nivel por los lados, por arriba y por abajo
    t = String[]
    for (n, (titulo, relleno)) in enumerate(niveles)
        k = n - 1
        x, y = 10 + k * lado, 10 + k * arriba
        push!(t, """<rect x="$x" y="$y" width="$(ancho - 2x)" height="$(alto - y - 10 - k * abajo)" rx="10" fill="$relleno" stroke="$TINTA" stroke-width="$(n == length(niveles) ? 2 : 1.3)"/>""")
        push!(t, texto(x + 14, y + 24, titulo; tam = 14, ancla = "start", color = n == length(niveles) ? TINTA : "#222"))
    end
    k = length(niveles) - 1
    push!(t, texto(ancho / 2, 10 + k * arriba + 64, "rev([1, 2]) = [2, 1]"; tam = 17, color = TINTA))
    escribir_svg(fichero, ancho, alto, t)
end

arbol_lista(joinpath(@__DIR__, "arbol_lista.svg"))
torre(joinpath(@__DIR__, "torre.svg"))
