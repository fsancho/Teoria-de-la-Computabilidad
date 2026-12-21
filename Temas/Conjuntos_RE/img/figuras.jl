#=
figuras.jl — las figuras PROPIAS del capítulo «Conjuntos Recursivamente Enumerables», REPRODUCIBLES: este script las
vuelve a dibujar. Solo usa Julia (escribe el SVG a mano), así que no necesita ningún paquete:

    julia Temas/Conjuntos_RE/img/figuras.jl

- parada.svg: lo que hace el programa [A] IF HALT(x,x) GOTO A de la demostración de que HALT no es computable: si
  HALT(x,x) = 1, vuelve a empezar para siempre; si no, para (con salida 0).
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

texto(x, y, s; tam = 16, cursiva = false, color = "#222") =
    """<text x="$x" y="$y" text-anchor="middle" $LETRA font-size="$tam"$(cursiva ? " font-style=\"italic\"" : "") fill="$color">$s</text>"""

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
