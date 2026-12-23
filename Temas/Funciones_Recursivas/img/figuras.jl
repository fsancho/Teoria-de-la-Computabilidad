#=
figuras.jl — las figuras PROPIAS del capítulo «Funciones Recursivas», REPRODUCIBLES: este script las vuelve a dibujar.
Solo usa Julia (escribe el SVG a mano), así que no necesita ningún paquete:

    julia Temas/Funciones_Recursivas/img/figuras.jl

- arbol_suma.svg: la suma, sum = R(Π¹₁, C(S, Π³₃)), como un árbol: cada nodo, un operador o una función básica.
- modelos.svg: modelos de cálculo que definen las mismas funciones; en trazo continuo, las equivalencias que se
  demuestran en el libro.
- codigo_instruccion.svg: el número de la instrucción [B] X ← X − 1: ⟨#(B), ⟨2, #(X) − 1⟩⟩ = ⟨2, ⟨2, 1⟩⟩ = 91.
- universal.svg: el bucle del programa universal U_n: leer la instrucción K, hacer lo que dice sobre el estado S y
  pasar a la siguiente.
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

linea(puntos; discontinua = false, punta = true, ancho = 1.6) =
    """<polyline points="$(join(("$x,$y" for (x, y) in puntos), " "))" fill="none" stroke="$TINTA" stroke-width="$ancho"$(discontinua ? " stroke-dasharray=\"6,5\"" : "")$(punta ? " marker-end=\"url(#punta)\"" : "")/>"""
doble(puntos; discontinua = false) =
    """<polyline points="$(join(("$x,$y" for (x, y) in puntos), " "))" fill="none" stroke="$TINTA" stroke-width="1.6"$(discontinua ? " stroke-dasharray=\"6,5\"" : "") marker-start="url(#punta)" marker-end="url(#punta)"/>"""

caja(cx, cy, ancho, alto; relleno = "white", grosor = 1.6) =
    """<rect x="$(cx - ancho / 2)" y="$(cy - alto / 2)" width="$ancho" height="$alto" rx="8" fill="$relleno" stroke="$TINTA" stroke-width="$grosor"/>"""

# Letras con subíndice y superíndice, en una línea de texto
it(s) = "<tspan font-style=\"italic\">$s</tspan>"
sub(s) = "<tspan font-size=\"70%\" dy=\"5\">$s</tspan><tspan dy=\"-5\"></tspan>"
supsub(sup, sub) = "<tspan font-size=\"70%\" dy=\"-7\">$sup</tspan><tspan font-size=\"70%\" dx=\"-6\" dy=\"12\">$sub</tspan><tspan dy=\"-5\"></tspan>"
proy(i, n) = "Π" * supsub(n, i)

# ── El árbol de la suma ───────────────────────────────────────────────────────────────────────────────────────────

function arbol_suma(fichero)
    t = String[]
    nodos = Dict(:R => (240, 44), :g => (110, 140), :C => (370, 140), :S => (300, 236), :p => (440, 236))
    for (a, b) in ((:R, :g), (:R, :C), (:C, :S), (:C, :p))
        (x1, y1), (x2, y2) = nodos[a], nodos[b]
        push!(t, linea([(x1, y1 + 20), (x2, y2 - 22)]; punta = false))
    end
    for (k, s, operador) in ((:R, "<tspan font-weight=\"bold\">R</tspan>", true), (:g, proy(1, 1), false),
                             (:C, "<tspan font-weight=\"bold\">C</tspan>", true), (:S, it("S"), false), (:p, proy(3, 3), false))
        x, y = nodos[k]
        push!(t, operador ? """<circle cx="$x" cy="$y" r="22" fill="$TINTA"/>""" : caja(x, y, 58, 40; relleno = SUAVE))
        push!(t, texto(x, y + 6, s; tam = 18, color = operador ? "white" : "#222"))
    end
    # lo que significa cada trozo
    push!(t, texto(240 + 34, 38, "$(it("sum"))(<tspan font-style=\"italic\">x</tspan>, <tspan font-style=\"italic\">y</tspan>)"; tam = 14, ancla = "start", color = GRIS))
    push!(t, texto(110, 184, "$(it("g"))($(it("x"))) = $(it("x"))"; tam = 14, color = GRIS))
    push!(t, texto(110, 202, "el caso $(it("y")) = 0"; tam = 13, color = GRIS))
    push!(t, texto(370 + 34, 136, "$(it("h"))($(it("x")), $(it("y")), $(it("z"))) = $(it("z")) + 1"; tam = 14, ancla = "start", color = GRIS))
    push!(t, texto(370 + 34, 154, "el paso de $(it("y")) a $(it("y")) + 1"; tam = 13, ancla = "start", color = GRIS))
    push!(t, texto(440, 280, "toma $(it("z")) = $(it("sum"))($(it("x")), $(it("y")))"; tam = 13, color = GRIS))
    escribir_svg(fichero, 600, 300, t)
end

# ── Los modelos de cálculo equivalentes ───────────────────────────────────────────────────────────────────────────

function modelos(fichero)
    t = String[]
    A, Hc, y1, y2 = 170, 50, 66, 206
    pos = Dict(:L => (100, y1), :G => (360, y1), :R => (620, y1), :T => (230, y2), :λ => (490, y2))
    nombres = Dict(:L => "GOTO-L", :G => "GOTO", :R => "Funciones recursivas", :T => "Máquinas de Turing", :λ => "λ-cálculo")
    propios = (:L, :G, :R, :T)
    # las aristas: las que se demuestran en el libro, continuas; las demás, discontinuas
    push!(t, doble([(100 + A / 2 + 4, y1), (360 - A / 2 - 4, y1)]))
    push!(t, texto(230, 22, "Programas sobre Listas"; tam = 13, color = TINTA))
    push!(t, linea([(230, 28), (230, y1 - 4)]; punta = false, ancho = 0.8))
    push!(t, doble([(360 + A / 2 + 4, y1), (620 - A / 2 - 4, y1)]))
    push!(t, texto(490, 22, "este capítulo"; tam = 13, color = TINTA))
    push!(t, linea([(490, 28), (490, y1 - 4)]; punta = false, ancho = 0.8))
    push!(t, doble([(330, y1 + Hc / 2 + 4), (260, y2 - Hc / 2 - 4)]))
    push!(t, texto(268, y1 + 74, "el capítulo siguiente"; tam = 13, color = TINTA, ancla = "end"))
    push!(t, doble([(590, y1 + Hc / 2 + 4), (520, y2 - Hc / 2 - 4)]; discontinua = true))
    push!(t, doble([(230 + A / 2 + 4, y2), (490 - A / 2 - 4, y2)]; discontinua = true))
    for k in (:L, :G, :R, :T, :λ)
        x, y = pos[k]
        push!(t, caja(x, y, A, Hc; relleno = k in propios ? SUAVE : "white"))
        push!(t, texto(x, y + 6, nombres[k]; tam = 16))
    end
    push!(t, texto(360, y2 + 60, "(y muchos más: todos calculan exactamente las mismas funciones)"; tam = 13, color = GRIS))
    escribir_svg(fichero, 720, y2 + 76, t)
end

# ── El número de una instrucción ──────────────────────────────────────────────────────────────────────────────────

function codigo_instruccion(fichero)
    t = String[]
    push!(t, texto(300, 26, "[$(it("B"))] $(it("X")) ← $(it("X")) − 1"; tam = 20, color = TINTA))
    y1, y2, y3 = 96, 186, 266
    campos = ((120, "$(it("a")) = #($(it("B"))) = 2", "la etiqueta"), (300, "$(it("b")) = 2", "el tipo: restar 1"),
              (480, "$(it("c")) = #($(it("X"))) − 1 = 1", "la variable"))
    for (x, s, que) in campos
        push!(t, linea([(300, 36), (x, y1 - 22)]; punta = true, ancho = 1))
        push!(t, caja(x, y1, 160, 40))
        push!(t, texto(x, y1 + 6, s))
        push!(t, texto(x, y1 + 40, que; tam = 13, color = GRIS))
    end
    # ⟨b, c⟩ y luego ⟨a, ⟨b, c⟩⟩
    push!(t, linea([(300, y1 + 46), (390, y2 - 20)]))
    push!(t, linea([(480, y1 + 46), (400, y2 - 20)]))
    push!(t, caja(395, y2, 170, 40; relleno = SUAVE))
    push!(t, texto(395, y2 + 6, "⟨$(it("b")), $(it("c"))⟩ = ⟨2, 1⟩ = 11"))
    push!(t, linea([(120, y1 + 46), (120, y3), (210, y3)]))
    push!(t, linea([(395, y2 + 20), (395, y3 - 20)]))
    push!(t, caja(300, y3, 220, 40; relleno = TINTA))
    push!(t, texto(300, y3 + 6, "⟨$(it("a")), 11⟩ = ⟨2, 11⟩ = 91"; color = "white"))
    escribir_svg(fichero, 600, y3 + 32, t)
end

# ── El programa universal ─────────────────────────────────────────────────────────────────────────────────────────

function universal(fichero)
    t = String[]
    cx = 300
    # el principio
    push!(t, caja(cx, 30, 420, 40))
    push!(t, texto(cx, 36, "$(it("Z")) ← $(it("X"))$(sub(it("n") * "+1")) + 1 (el programa),  $(it("S")) ← el estado inicial,  $(it("K")) ← 1"; tam = 14))
    # [C] ¿se ha salido del programa?
    yC, wC, hC = 112, 240, 60
    push!(t, linea([(cx, 50), (cx, yC - hC / 2)]))
    push!(t, """<polygon points="$cx,$(yC - hC / 2) $(cx + wC / 2),$yC $cx,$(yC + hC / 2) $(cx - wC / 2),$yC" fill="$SUAVE" stroke="$TINTA" stroke-width="1.6"/>""")
    push!(t, texto(cx, yC - 2, "[$(it("C"))] ¿está $(it("K")) fuera"; tam = 14))
    push!(t, texto(cx, yC + 15, "del programa?"; tam = 14))
    push!(t, linea([(cx + wC / 2, yC), (500, yC)]))
    push!(t, texto(cx + wC / 2 + 10, yC - 7, "sí"; tam = 13, color = TINTA, ancla = "start"))
    push!(t, """<ellipse cx="560" cy="$yC" rx="60" ry="22" fill="$TINTA"/>""")
    push!(t, texto(560, yC - 1, "$(it("Y")) ← ($(it("S")))$(sub("1"))"; tam = 14, color = "white"))
    push!(t, texto(560, yC + 14, "y para"; tam = 12, color = "white"))
    # leer la instrucción K
    yL = 196
    push!(t, linea([(cx, yC + hC / 2), (cx, yL - 20)]))
    push!(t, texto(cx + 8, yC + hC / 2 + 14, "no"; tam = 13, color = TINTA, ancla = "start"))
    push!(t, caja(cx, yL, 360, 40))
    push!(t, texto(cx, yL + 6, "lee la instrucción $(it("K")): su tipo y su variable ($(it("P")) = su primo)"; tam = 14))
    # los cuatro casos
    yT = 290
    casos = ((80, ["$(it("V")) ← $(it("V"))", "no hace nada"]), (230, ["$(it("V")) ← $(it("V")) + 1", "$(it("S")) ← $(it("S")) · $(it("P"))"]),
             (380, ["$(it("V")) ← $(it("V")) − 1", "si $(it("P")) | $(it("S")), $(it("S")) ← $(it("S")) / $(it("P"))"]),
             (530, ["IF $(it("V")) ≠ 0 GOTO $(it("L"))", "$(it("K")) ← la primera", "con la etiqueta $(it("L"))"]))
    for (x, ls) in casos
        push!(t, linea([(cx, yL + 20), (x, yT - 30)]; ancho = 1.2))
        push!(t, caja(x, yT, 140, 58; relleno = SUAVE))
        for (i, l) in enumerate(ls)
            push!(t, texto(x, yT - 8 + 17 * (i - 1) - (length(ls) == 3 ? 8 : 0), l; tam = 13.5))
        end
    end
    # K ← K + 1, para los tres primeros, y de vuelta a [C]
    yK = 376
    for x in (80, 230, 380, 530)
        push!(t, linea([(x, yT + 29), (x, yK - 18)]; ancho = 1.2))
    end
    push!(t, texto(538, yT + 46, "si $(it("P")) ∤ $(it("S"))"; tam = 12.5, color = TINTA, ancla = "start"))
    push!(t, caja(305, yK, 570, 34))
    push!(t, texto(305, yK + 5, "$(it("K")) ← $(it("K")) + 1"; tam = 14))
    push!(t, linea([(305 - 285, yK), (8, yK), (8, yC), (cx - wC / 2, yC)]))
    # el salto, si V ≠ 0 (P | S), vuelve a [C] sin sumar 1
    push!(t, linea([(600, yT), (645, yT), (645, 70), (cx + 30, 70), (cx + 30, yC - hC / 2 + 15)]; ancho = 1.2))
    push!(t, texto(606, yT - 6, "si $(it("P")) | $(it("S"))"; tam = 12.5, color = TINTA, ancla = "start"))
    escribir_svg(fichero, 700, yK + 26, t)
end

arbol_suma(joinpath(@__DIR__, "arbol_suma.svg"))
modelos(joinpath(@__DIR__, "modelos.svg"))
codigo_instruccion(joinpath(@__DIR__, "codigo_instruccion.svg"))
universal(joinpath(@__DIR__, "universal.svg"))
