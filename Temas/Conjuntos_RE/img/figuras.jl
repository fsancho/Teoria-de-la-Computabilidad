#=
figuras.jl — las figuras PROPIAS del capítulo «Conjuntos Recursivamente Enumerables», REPRODUCIBLES: este script las
vuelve a dibujar. Solo usa Julia (escribe el SVG a mano), así que no necesita ningún paquete:

    julia Temas/Conjuntos_RE/img/figuras.jl

- parada.svg: lo que hace el programa [A] IF HALT(x,x) GOTO A de la demostración de que HALT no es computable: si
  HALT(x,x) = 1, vuelve a empezar para siempre; si no, para (con salida 0).
- diagonal_parada.svg: el argumento diagonal de Preliminares, con los programas: la fila n dice con qué entradas
  para φ_n (↓) y con cuáles no (↑); el programa de la demostración hace lo contrario de la diagonal.
- clases.svg: los conjuntos recursivos son los r.e. cuyo complementario también es r.e.; K, su complementario y TOT,
  en su sitio.
=#

const TINTA = "#1d3a5f"         # el acento del códice
const SUAVE = "#e8eef5"
const LETRA = "font-family=\"Georgia, 'Times New Roman', serif\""

function escribir_svg(fichero, ancho, alto, trozos)
    open(fichero, "w") do f
        println(f, """<svg xmlns="http://www.w3.org/2000/svg" width="$ancho" height="$alto" viewBox="0 0 $ancho $alto">""")
        println(f, """  <defs><marker id="punta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="$TINTA"/></marker></defs>""")
        foreach(t -> println(f, "  ", t), trozos)
        println(f, "</svg>")
    end
    return fichero
end

const GRIS = "#555"

texto(x, y, s; tam = 16, cursiva = false, color = "#222", ancla = "middle") =
    """<text x="$x" y="$y" text-anchor="$ancla" $LETRA font-size="$tam"$(cursiva ? " font-style=\"italic\"" : "") fill="$color">$s</text>"""

linea(puntos) = """<polyline points="$(join(("$x,$y" for (x, y) in puntos), " "))" fill="none" stroke="$TINTA" stroke-width="1.6" marker-end="url(#punta)"/>"""

"El diagrama de flujo de [A] IF HALT(x,x) GOTO A."
function parada(fichero)
    t = String[]
    cx, cy, w, h = 170, 75, 150, 80              # el rombo de la pregunta
    push!(t, """<polygon points="$cx,$(cy - h / 2) $(cx + w / 2),$cy $cx,$(cy + h / 2) $(cx - w / 2),$cy" fill="$SUAVE" stroke="$TINTA" stroke-width="1.6"/>""")
    push!(t, texto(cx, cy + 6, "¿<tspan font-style=\"italic\">HALT</tspan>(<tspan font-style=\"italic\">x</tspan>, <tspan font-style=\"italic\">x</tspan>) = 1?"; tam = 15))
    # las dos cajas
    ya, hc, wc = 170, 50, 120
    xi, xd = 70, 270                             # centros de «para» y del bucle
    for (x, s) in ((xi, "Para (salida 0)"), (xd, "Vuelve a [A]"))
        push!(t, """<rect x="$(x - wc / 2)" y="$ya" width="$wc" height="$hc" rx="8" fill="white" stroke="$TINTA" stroke-width="1.6"/>""")
        push!(t, texto(x, ya + hc / 2 + 5, s; tam = 15))
    end
    push!(t, linea([(cx - w / 2 + 20, cy + 10), (xi, ya)]))
    push!(t, linea([(cx + w / 2 - 20, cy + 10), (xd, ya)]))
    push!(t, texto(72, 128, "No"; tam = 14, color = TINTA))
    push!(t, texto(262, 128, "Sí"; tam = 14, color = TINTA))
    # el bucle: de la caja de la derecha, otra vez a la pregunta
    push!(t, linea([(xd + wc / 2, ya + hc / 2), (xd + wc / 2 + 25, ya + hc / 2), (xd + wc / 2 + 25, cy), (cx + w / 2, cy)]))
    escribir_svg(fichero, 370, ya + hc + 12, t)
end

parada(joinpath(@__DIR__, "parada.svg"))

# ── El argumento diagonal, con la parada ──────────────────────────────────────────────────────────────────────────

"Una flecha vertical dibujada (↓ hacia abajo, ↑ hacia arriba), centrada en (x, y): no depende de las fuentes."
function flechita(x, y, abajo; color = "#222")
    y1, y2 = abajo ? (y - 9, y + 9) : (y + 9, y - 9)
    p = abajo ? 1 : -1
    """<path d="M$x,$y1 L$x,$y2 M$(x - 5),$(y2 - 6p) L$x,$y2 L$(x + 5),$(y2 - 6p)" fill="none" stroke="$color" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>"""
end

"La tabla de φ_n(m) (↓ si para, ↑ si no), con la diagonal resaltada y, debajo, el programa que hace lo contrario."
function diagonal_parada(fichero)
    marcas = ["↓ ↑ ↓ ↓ ↑ ↓", "↑ ↑ ↑ ↑ ↑ ↑", "↓ ↓ ↓ ↓ ↓ ↓", "↑ ↓ ↑ ↑ ↓ ↓", "↓ ↑ ↑ ↓ ↓ ↑", "↑ ↓ ↓ ↑ ↓ ↓"]
    valores = [split(m) for m in marcas]
    nueva = [v[i] == "↓" ? "↑" : "↓" for (i, v) in enumerate(valores)]
    n, celda, x0, y0 = 6, 46, 96, 52
    t = String[]
    push!(t, texto(x0 + n * celda / 2, 18, "¿para φ<tspan font-size=\"11\" dy=\"4\">n</tspan><tspan dy=\"-4\"> con la entrada </tspan><tspan font-style=\"italic\">m</tspan>?"; tam = 14, color = GRIS))
    for j in 0:n-1
        push!(t, texto(x0 + (j + 0.5) * celda, y0 - 12, "$j"; tam = 15, color = GRIS))
    end
    yD = y0 + n * celda + 34
    for j in 0:n-1          # las líneas de la diagonal a la fila nueva, detrás de las casillas
        push!(t, """<line x1="$(x0 + (j + 0.5) * celda)" y1="$(y0 + (j + 1) * celda - 4)" x2="$(x0 + (j + 0.5) * celda)" y2="$(yD - 2)" stroke="$TINTA" stroke-width="1" stroke-dasharray="3,4" opacity="0.6"/>""")
    end
    for i in 0:n-1
        y = y0 + i * celda
        push!(t, texto(x0 - 14, y + celda / 2 + 6, "φ<tspan font-size=\"11\" dy=\"4\">$i</tspan>"; tam = 17, ancla = "end"))
        for j in 0:n-1
            diag = i == j
            push!(t, """<rect x="$(x0 + j * celda + 2)" y="$(y + 2)" width="$(celda - 4)" height="$(celda - 4)" rx="6" fill="$(diag ? SUAVE : "white")" stroke="$TINTA" stroke-width="$(diag ? 2.4 : 1)"/>""")
            push!(t, flechita(x0 + (j + 0.5) * celda, y + celda / 2, valores[i+1][j+1] == "↓"; color = diag ? TINTA : "#222"))
        end
        push!(t, texto(x0 + (n + 0.5) * celda, y + celda / 2 + 6, "…"; tam = 15, color = GRIS))
    end
    push!(t, texto(x0 + n * celda / 2, y0 + n * celda + 18, "⋮"; tam = 18, color = GRIS))
    push!(t, texto(x0 - 14, yD + celda / 2 + 6, "<tspan font-style=\"italic\">P</tspan>"; tam = 17, ancla = "end", color = TINTA))
    for j in 0:n-1
        push!(t, """<rect x="$(x0 + j * celda + 2)" y="$(yD + 2)" width="$(celda - 4)" height="$(celda - 4)" rx="6" fill="$TINTA"/>""")
        push!(t, flechita(x0 + (j + 0.5) * celda, yD + celda / 2, nueva[j+1] == "↓"; color = "white"))
    end
    push!(t, texto(x0 + (n + 0.5) * celda, yD + celda / 2 + 6, "…"; tam = 15, color = GRIS))
    escribir_svg(fichero, x0 + (n + 1) * celda + 12, yD + celda + 8, t)
end

# ── Las clases de conjuntos ───────────────────────────────────────────────────────────────────────────────────────

function clases(fichero)
    t = String[]
    push!(t, """<rect x="10" y="10" width="560" height="270" rx="12" fill="white" stroke="$GRIS" stroke-width="1.2"/>""")
    push!(t, texto(24, 34, "subconjuntos de ℕ"; tam = 14, color = GRIS, ancla = "start"))
    push!(t, """<ellipse cx="225" cy="160" rx="150" ry="92" fill="#c9d6e6" fill-opacity="0.45" stroke="$TINTA" stroke-width="1.8"/>""")
    push!(t, """<ellipse cx="355" cy="160" rx="150" ry="92" fill="#c9d6e6" fill-opacity="0.45" stroke="$TINTA" stroke-width="1.8"/>""")
    push!(t, texto(140, 58, "r.e."; tam = 17, color = TINTA))
    push!(t, texto(440, 58, "complementario r.e."; tam = 15, color = TINTA))
    push!(t, texto(290, 140, "recursivos"; tam = 15, color = TINTA))
    push!(t, texto(290, 170, "los pares,"; tam = 14))
    push!(t, texto(290, 188, "los primos…"; tam = 14))
    push!(t, texto(150, 170, "<tspan font-style=\"italic\">K</tspan>"; tam = 20))
    push!(t, texto(435, 170, "ℕ − <tspan font-style=\"italic\">K</tspan>"; tam = 20))
    push!(t, texto(520, 262, "<tspan font-style=\"italic\">TOT</tspan>"; tam = 18))
    escribir_svg(fichero, 580, 290, t)
end

diagonal_parada(joinpath(@__DIR__, "diagonal_parada.svg"))
clases(joinpath(@__DIR__, "clases.svg"))
