#=
figuras.jl — las figuras PROPIAS de la «Introducción», REPRODUCIBLES: este script las vuelve a dibujar. Solo usa Julia
(escribe el SVG a mano), así que no necesita ningún paquete:

    julia Temas/Introduccion/img/figuras.jl

- linea_del_tiempo.svg: de los problemas de Hilbert (1900) a la respuesta al décimo (1970), los hitos que cuenta la
  Introducción. De arriba abajo; los años están igual de separados: es una sucesión de hitos, no una escala.
- mapa_del_libro.svg: los capítulos del libro, en su orden, con lo que aporta cada uno.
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

texto(x, y, s; tam = 16, ancla = "middle", cursiva = false, negrita = false, color = "#222") =
    """<text x="$x" y="$y" text-anchor="$ancla" $LETRA font-size="$tam"$(cursiva ? " font-style=\"italic\"" : "")$(negrita ? " font-weight=\"bold\"" : "") fill="$color">$s</text>"""

# ── La línea del tiempo ───────────────────────────────────────────────────────────────────────────────────────────

const I(s) = "<tspan font-style=\"italic\">$s</tspan>"
const HITOS = [
    (1900, ["Hilbert, en París, propone 23 problemas; el décimo pide", "decidir si una ecuación diofántica tiene solución entera"], false),
    (1908, ["Tietze: saber si dos grupos son isomorfos", "«no es soluble en general»"], false),
    (1928, ["Hilbert y Ackermann plantean el $(I("Entscheidungsproblem")):", "decidir si una fórmula de la lógica es válida"], false),
    (1931, ["Gödel: los teoremas de incompletitud"], false),
    (1936, ["Church, Turing y Post: qué es «computable». Church y", "Turing: el $(I("Entscheidungsproblem")) no tiene solución"], true),
    (1970, ["Matiyasevich, tras Davis, Putnam y Robinson:", "el décimo problema tampoco la tiene"], false),
]

"Los hitos, de arriba abajo: el año a la izquierda de la línea y lo que pasó, a la derecha."
function linea_del_tiempo(fichero)
    paso, xl, y0 = 56, 78, 26
    t = String[]
    yf = y0 + (length(HITOS) - 1) * paso
    push!(t, """<line x1="$xl" y1="$(y0 - 18)" x2="$xl" y2="$(yf + 30)" stroke="$TINTA" stroke-width="2" marker-end="url(#punta)"/>""")
    for (k, (año, lineas, clave)) in enumerate(HITOS)
        y = y0 + (k - 1) * paso
        push!(t, texto(xl - 18, y + 6, string(año); tam = 18, ancla = "end", negrita = true, color = TINTA))
        push!(t, """<circle cx="$xl" cy="$y" r="$(clave ? 8 : 5.5)" fill="$(clave ? TINTA : "white")" stroke="$TINTA" stroke-width="2"/>""")
        for (i, l) in enumerate(lineas)
            push!(t, texto(xl + 20, y + 5 + 19 * (i - 1), l; tam = 15, ancla = "start"))
        end
    end
    escribir_svg(fichero, xl + 440, yf + 40, t)
end

# ── El mapa del libro ─────────────────────────────────────────────────────────────────────────────────────────────

const CAPITULOS = [
    ("Preliminares", ["conjuntos, funciones parciales, inducción", "y el argumento diagonal"]),
    ("Programas y Funciones", ["GOTO, un lenguaje de cuatro instrucciones:", "qué es una función computable"]),
    ("Funciones Recursivas", ["las mismas funciones, sin programas;", "y los programas, convertidos en números"]),
    ("Máquinas de Turing", ["una cinta y una cabeza: el modelo de Turing,", "que calcula lo mismo que GOTO"]),
    ("Conjuntos R.E.", ["lo que ningún programa puede decidir: la", "parada, Rice; programas que se conocen"]),
    ("Programas sobre Listas", ["otro lenguaje, con listas: la misma frontera,", "y un intérprete escrito en él mismo"]),
    ("Reducciones", ["unos imposibles, más que otros; ecuaciones,", "fichas y la incompletitud de Gödel"]),
]

function mapa_del_libro(fichero)
    ancho_caja, alto, sep, x0, y0 = 210, 46, 26, 16, 14
    xt = x0 + ancho_caja + 24
    t = String[]
    for (k, (titulo, lineas)) in enumerate(CAPITULOS)
        y = y0 + (k - 1) * (alto + sep)
        clave = k in (2, 3, 4)                    # los tres modelos de cálculo que resultan equivalentes
        push!(t, """<rect x="$x0" y="$y" width="$ancho_caja" height="$alto" rx="9" fill="$(clave ? SUAVE : "white")" stroke="$TINTA" stroke-width="1.8"/>""")
        push!(t, texto(x0 + ancho_caja / 2, y + alto / 2 + 6, titulo; tam = 16, color = TINTA))
        for (i, l) in enumerate(lineas)
            push!(t, texto(xt, y + alto / 2 - 3 + 17 * (i - 1), l; tam = 14, ancla = "start", color = GRIS))
        end
        if k < length(CAPITULOS)
            push!(t, """<line x1="$(x0 + ancho_caja / 2)" y1="$(y + alto + 1)" x2="$(x0 + ancho_caja / 2)" y2="$(y + alto + sep - 2)" stroke="$TINTA" stroke-width="1.6" marker-end="url(#punta)"/>""")
        end
    end
    escribir_svg(fichero, xt + 320, y0 + length(CAPITULOS) * (alto + sep) - sep + 14, t)
end

linea_del_tiempo(joinpath(@__DIR__, "linea_del_tiempo.svg"))
mapa_del_libro(joinpath(@__DIR__, "mapa_del_libro.svg"))
