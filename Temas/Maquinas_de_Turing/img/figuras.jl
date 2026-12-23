#=
figuras.jl — las figuras PROPIAS del capítulo «Máquinas de Turing», REPRODUCIBLES: este script las vuelve a dibujar.
Solo usa Julia (escribe el SVG a mano), así que no necesita ningún paquete:

    julia Temas/Maquinas_de_Turing/img/figuras.jl

- maquina.svg: una máquina de Turing: la cinta, la cabeza sobre una casilla y el control, en un estado, con sus
  quíntuplas.
- cinta_goto.svg: cómo guarda la máquina que simula un programa de GOTO los valores de sus variables (en unario,
  entre separadores #), y cómo suma 1 a una de ellas: todo lo que hay a su izquierda se corre una casilla.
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

texto(x, y, s; tam = 15, ancla = "middle", cursiva = false, color = "#222") =
    """<text x="$x" y="$y" text-anchor="$ancla" $LETRA font-size="$tam"$(cursiva ? " font-style=\"italic\"" : "") fill="$color">$s</text>"""

"Una fila de casillas con esos símbolos, desde (x0, y); la casilla `marca` (si la hay), sombreada."
function casillas(t, x0, y, simbolos; lado = 34, marca = 0, puntos = true)
    for (k, s) in enumerate(simbolos)
        x = x0 + (k - 1) * lado
        push!(t, """<rect x="$x" y="$y" width="$lado" height="$lado" fill="$(k == marca ? SUAVE : "white")" stroke="$TINTA" stroke-width="1.2"/>""")
        push!(t, texto(x + lado / 2, y + lado / 2 + 6, s; tam = 17, color = s == "B" ? "#999" : "#222"))
    end
    if puntos
        push!(t, texto(x0 - 16, y + lado / 2 + 5, "…"; tam = 16, color = GRIS))
        push!(t, texto(x0 + length(simbolos) * lado + 16, y + lado / 2 + 5, "…"; tam = 16, color = GRIS))
    end
end

# ── La máquina ────────────────────────────────────────────────────────────────────────────────────────────────────

function maquina(fichero)
    t = String[]
    lado, x0, y = 40, 40, 30
    cinta = ["B", "B", "1", "1", "1", "B", "1", "1", "B", "B", "B", "B"]
    cabeza = 6
    casillas(t, x0, y, cinta; lado = lado, marca = cabeza)
    push!(t, texto(x0 + length(cinta) * lado / 2, y - 10, "la cinta: infinita por los dos lados, con un símbolo en cada casilla"; tam = 13, color = GRIS))
    # la cabeza y el control
    xc = x0 + (cabeza - 0.5) * lado
    push!(t, """<path d="M$xc,$(y + lado + 4) L$(xc - 9),$(y + lado + 20) L$(xc + 9),$(y + lado + 20) Z" fill="$TINTA"/>""")
    push!(t, """<line x1="$xc" y1="$(y + lado + 20)" x2="$xc" y2="$(y + lado + 46)" stroke="$TINTA" stroke-width="2"/>""")
    yc = y + lado + 46
    push!(t, """<rect x="$(xc - 70)" y="$yc" width="140" height="64" rx="10" fill="$SUAVE" stroke="$TINTA" stroke-width="1.8"/>""")
    push!(t, texto(xc, yc + 26, "control"; tam = 14, color = GRIS))
    push!(t, texto(xc, yc + 50, "estado q<tspan font-size=\"12\" dy=\"4\">2</tspan>"; tam = 18, color = TINTA))
    push!(t, texto(xc - 84, y + lado + 30, "la cabeza lee B"; tam = 13, color = GRIS, ancla = "end"))
    # las quíntuplas
    xq = xc + 110
    push!(t, texto(xq, yc + 6, "las quíntuplas: «en el estado q, si lee s,"; tam = 13, ancla = "start", color = GRIS))
    push!(t, texto(xq, yc + 22, "escribe s′, se mueve y pasa al estado q′»"; tam = 13, ancla = "start", color = GRIS))
    filas = [("q<tspan font-size=\"11\" dy=\"3\">1</tspan><tspan dy=\"-3\"> 1 1 R q</tspan><tspan font-size=\"11\" dy=\"3\">1</tspan>", false),
             ("q<tspan font-size=\"11\" dy=\"3\">1</tspan><tspan dy=\"-3\"> B 1 R q</tspan><tspan font-size=\"11\" dy=\"3\">2</tspan>", false),
             ("q<tspan font-size=\"11\" dy=\"3\">2</tspan><tspan dy=\"-3\"> B B L q</tspan><tspan font-size=\"11\" dy=\"3\">3</tspan>", true)]
    for (k, (f, esta)) in enumerate(filas)
        yy = yc + 30 + 22 * k
        esta && push!(t, """<rect x="$(xq - 6)" y="$(yy - 16)" width="120" height="22" rx="4" fill="$SUAVE"/>""")
        push!(t, texto(xq, yy, f; tam = 16, ancla = "start", color = esta ? TINTA : "#222"))
    end
    push!(t, texto(xq + 124, yc + 52 + 44, "← la que toca"; tam = 13, ancla = "start", color = TINTA))
    escribir_svg(fichero, max(x0 + length(cinta) * lado + 40, xq + 260), yc + 112, t)
end

# ── La cinta de la máquina que simula un programa ─────────────────────────────────────────────────────────────────

function cinta_goto(fichero)
    t = String[]
    lado, x0 = 32, 100
    antes = ["#", "1", "1", "#", "1", "#", "#", "1", "1", "1", "#"]
    despues = ["#", "1", "1", "#", "1", "1", "#", "#", "1", "1", "1", "#"]
    y1, y2 = 58, 178
    # los bloques, con su variable
    bloques = [(2, 3, "X₁ = 2"), (5, 5, "X₂ = 1"), (7, 6, "Z = 0"), (8, 10, "Y = 3")]
    for (a, b, s) in bloques
        xa, xb = x0 + a * lado + 3, x0 + (b + 1) * lado - 3        # (la fila de antes empieza una casilla a la derecha)
        if b < a                                       # un bloque vacío: entre dos # seguidos
            xa, xb = x0 + a * lado - 4, x0 + a * lado + 4
        end
        push!(t, """<path d="M$xa,$(y1 - 8) L$xa,$(y1 - 14) L$xb,$(y1 - 14) L$xb,$(y1 - 8)" fill="none" stroke="$GRIS" stroke-width="1"/>""")
        push!(t, texto((xa + xb) / 2, y1 - 20, s; tam = 14))
    end
    casillas(t, x0 + lado, y1, antes; lado = lado, puntos = false)
    push!(t, texto(x0 - 6, y1 + lado / 2 + 6, "B"; tam = 17, color = "#999"))
    push!(t, texto(x0 + (length(antes) + 1) * lado + 8, y1 + lado / 2 + 6, "B …"; tam = 17, color = "#999", ancla = "start"))
    push!(t, texto(18, y1 + lado / 2 + 6, "antes"; tam = 13, color = GRIS, ancla = "start"))
    # después de X₂ ← X₂ + 1: lo que está a la izquierda del bloque de X₂, una casilla a la izquierda
    casillas(t, x0, y2, despues; lado = lado, puntos = false, marca = 5)
    push!(t, texto(x0 - 18, y2 + lado / 2 + 6, "B"; tam = 17, color = "#999"))
    push!(t, texto(18, y2 + lado / 2 + 6, "después"; tam = 13, color = GRIS, ancla = "start"))
    push!(t, texto(x0 + (length(despues)) * lado + 8, y2 + lado / 2 + 6, "B …"; tam = 17, color = "#999", ancla = "start"))
    for k in 1:4                                       # las casillas que se corren
        xa = x0 + k * lado + lado / 2
        push!(t, """<line x1="$xa" y1="$(y1 + lado + 6)" x2="$(xa - lado + 2)" y2="$(y2 - 8)" stroke="$TINTA" stroke-width="1.2" marker-end="url(#punta)"/>""")
    end
    ancho = x0 + (length(antes) + 2) * lado + 40
    push!(t, texto(x0 + 4.5 * lado, y1 + lado + 46, "X₂ ← X₂ + 1"; tam = 15, color = TINTA, ancla = "start"))
    escribir_svg(fichero, ancho, y2 + lado + 12, t)
end

maquina(joinpath(@__DIR__, "maquina.svg"))
cinta_goto(joinpath(@__DIR__, "cinta_goto.svg"))
