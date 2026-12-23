#=
figuras.jl — las figuras PROPIAS del capítulo «Programas y Funciones Computables», REPRODUCIBLES: este script las
vuelve a dibujar. Solo usa Julia (escribe el SVG a mano), así que no necesita ningún paquete:

    julia Temas/Programas/img/figuras.jl

- flujo_copia.svg: los diagramas de flujo de los programas «copia» e «identidad» de los ejemplos: el primero resta y
  suma antes de preguntar nada (por eso con X = 0 da 1); el segundo pregunta antes.
- descripcion_instantanea.svg: la descripción instantánea s5 = (4, {X = 2, Y = 1, Z = 0}) del programa identidad con
  X = 3: la instrucción que toca (i) y el valor de cada variable (σ).
=#

const TINTA = "#1d3a5f"         # el acento del códice
const SUAVE = "#e8eef5"
const GRIS = "#555"
const LETRA = "font-family=\"Georgia, 'Times New Roman', serif\""
const MONO = "font-family=\"Consolas, 'DejaVu Sans Mono', monospace\""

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

texto(x, y, s; tam = 15, ancla = "middle", cursiva = false, color = "#222", letra = LETRA) =
    """<text x="$x" y="$y" text-anchor="$ancla" $letra font-size="$tam"$(cursiva ? " font-style=\"italic\"" : "") fill="$color">$s</text>"""

linea(puntos) = """<polyline points="$(join(("$x,$y" for (x, y) in puntos), " "))" fill="none" stroke="$TINTA" stroke-width="1.6" marker-end="url(#punta)"/>"""

# ── Los diagramas de flujo ────────────────────────────────────────────────────────────────────────────────────────

const AC, HC = 124, 36          # las cajas
const AR, HR = 124, 56          # los rombos
caja(cx, cy, s) = ["""<rect x="$(cx - AC / 2)" y="$(cy - HC / 2)" width="$AC" height="$HC" rx="6" fill="white" stroke="$TINTA" stroke-width="1.6"/>""",
                   texto(cx, cy + 5, s)]
rombo(cx, cy, s) = ["""<polygon points="$cx,$(cy - HR / 2) $(cx + AR / 2),$cy $cx,$(cy + HR / 2) $(cx - AR / 2),$cy" fill="$SUAVE" stroke="$TINTA" stroke-width="1.6"/>""",
                    texto(cx, cy + 5, s)]
ovalo(cx, cy, s) = ["""<ellipse cx="$cx" cy="$cy" rx="58" ry="18" fill="$TINTA"/>""", texto(cx, cy + 5, s; color = "white")]
X(s = "X") = "<tspan font-style=\"italic\">$s</tspan>"

function flujo_copia(fichero)
    t = String[]
    ye, y1, y2, y3, yf = 48, 175, 245, 325, 405
    # copia: resta y suma, y solo después pregunta
    c = 140
    push!(t, texto(c, 22, "copia"; tam = 17, color = TINTA))
    push!(t, texto(c, ye, "entrada: $(X()) = <tspan font-style=\"italic\">n</tspan>"; tam = 14, color = GRIS))
    append!(t, caja(c, y1, "$(X()) ← $(X()) − 1"))
    append!(t, caja(c, y2, "$(X("Y")) ← $(X("Y")) + 1"))
    append!(t, rombo(c, y3, "¿$(X()) ≠ 0?"))
    append!(t, ovalo(c, yf, "para"))
    push!(t, linea([(c, ye + 8), (c, y1 - HC / 2)]))
    push!(t, linea([(c, y1 + HC / 2), (c, y2 - HC / 2)]))
    push!(t, linea([(c, y2 + HC / 2), (c, y3 - HR / 2)]))
    push!(t, linea([(c, y3 + HR / 2), (c, yf - 18)]))
    push!(t, texto(c + 14, y3 + HR / 2 + 15, "no"; tam = 13, color = TINTA, ancla = "start"))
    push!(t, linea([(c + AR / 2, y3), (c + 100, y3), (c + 100, y1), (c + AC / 2, y1)]))
    push!(t, texto(c + AR / 2 + 8, y3 - 6, "sí"; tam = 13, color = TINTA, ancla = "start"))
    # identidad: pregunta antes de empezar
    d = 430
    push!(t, texto(d, 22, "identidad"; tam = 17, color = TINTA))
    push!(t, texto(d, ye, "entrada: $(X()) = <tspan font-style=\"italic\">n</tspan>"; tam = 14, color = GRIS))
    y0 = 105
    append!(t, rombo(d, y0, "¿$(X()) ≠ 0?"))
    append!(t, caja(d, y1 + 10, "$(X()) ← $(X()) − 1"))
    append!(t, caja(d, y2 + 10, "$(X("Y")) ← $(X("Y")) + 1"))
    append!(t, rombo(d, y3 + 10, "¿$(X()) ≠ 0?"))
    append!(t, ovalo(d, yf + 10, "para"))
    push!(t, linea([(d, ye + 8), (d, y0 - HR / 2)]))
    push!(t, linea([(d, y0 + HR / 2), (d, y1 + 10 - HC / 2)]))
    push!(t, texto(d + 10, y0 + HR / 2 + 15, "sí"; tam = 13, color = TINTA, ancla = "start"))
    push!(t, linea([(d, y1 + 10 + HC / 2), (d, y2 + 10 - HC / 2)]))
    push!(t, linea([(d, y2 + 10 + HC / 2), (d, y3 + 10 - HR / 2)]))
    push!(t, linea([(d, y3 + 10 + HR / 2), (d, yf + 10 - 18)]))
    push!(t, texto(d + 14, y3 + 10 + HR / 2 + 15, "no"; tam = 13, color = TINTA, ancla = "start"))
    push!(t, linea([(d + AR / 2, y3 + 10), (d + 100, y3 + 10), (d + 100, y1 + 10), (d + AC / 2, y1 + 10)]))
    push!(t, texto(d + AR / 2 + 8, y3 + 4, "sí"; tam = 13, color = TINTA, ancla = "start"))
    # el «no» de la primera pregunta: directamente a parar, con Y = 0
    push!(t, linea([(d - AR / 2, y0), (d - 100, y0), (d - 100, yf + 10), (d - 58, yf + 10)]))
    push!(t, texto(d - AR / 2 - 8, y0 - 6, "no"; tam = 13, color = TINTA, ancla = "end"))
    escribir_svg(fichero, 560, yf + 40, t)
end

# ── Una descripción instantánea ───────────────────────────────────────────────────────────────────────────────────

const IDENTIDAD = ["    IF X != 0 GOTO B", "    Z &lt;- Z + 1", "    IF Z != 0 GOTO E",
                   "[B] X &lt;- X - 1", "    Y &lt;- Y + 1", "    IF X != 0 GOTO B"]

function descripcion_instantanea(fichero; i = 4, sigma = [("X", 2), ("Y", 1), ("Z", 0)])
    t = String[]
    x0, y0, alto = 92, 46, 30
    push!(t, texto(x0 + 100, 20, "el programa: <tspan font-style=\"italic\">i</tspan> = $i"; tam = 14, color = GRIS))
    yi = y0 + (i - 1) * alto
    push!(t, """<rect x="$(x0 - 34)" y="$(yi - 20)" width="250" height="28" rx="5" fill="$SUAVE" stroke="$TINTA" stroke-width="1.4"/>""")
    push!(t, linea([(14, yi - 6), (x0 - 40, yi - 6)]))
    push!(t, texto(14, yi - 14, "<tspan font-style=\"italic\">i</tspan>"; tam = 15, color = TINTA, ancla = "start"))
    for (k, l) in enumerate(IDENTIDAD)
        y = y0 + (k - 1) * alto
        push!(t, texto(x0 - 18, y, string(k); tam = 13, color = GRIS, ancla = "end"))
        push!(t, texto(x0, y, replace(l, " " => "&#160;"); tam = 15, ancla = "start", letra = MONO))
    end
    # σ: una caja por variable
    xs = 400
    push!(t, texto(xs + 30, 20, "el estado: σ"; tam = 14, color = GRIS))
    for (k, (v, n)) in enumerate(sigma)
        y = y0 - 22 + (k - 1) * 58
        push!(t, texto(xs - 12, y + 29, v; tam = 18, cursiva = true, ancla = "end", color = TINTA))
        push!(t, """<rect x="$xs" y="$y" width="64" height="44" rx="7" fill="white" stroke="$TINTA" stroke-width="1.6"/>""")
        push!(t, texto(xs + 32, y + 29, string(n); tam = 20))
    end
    ytot = y0 + length(IDENTIDAD) * alto + 8
    escribir_svg(fichero, 500, ytot, t)
end

flujo_copia(joinpath(@__DIR__, "flujo_copia.svg"))
descripcion_instantanea(joinpath(@__DIR__, "descripcion_instantanea.svg"))
