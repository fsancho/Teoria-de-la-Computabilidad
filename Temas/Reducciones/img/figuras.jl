#=
figuras.jl — las figuras PROPIAS del capítulo «Reducciones y Problemas Indecidibles», REPRODUCIBLES: este script las
vuelve a dibujar. Solo usa Julia (escribe el SVG a mano), así que no necesita ningún paquete:

    julia Temas/Reducciones/img/figuras.jl

- grados.svg: los conjuntos del libro ordenados por la reducción: los recursivos abajo, K y su complementario en
  medio, TOT arriba; cada flecha, una reducción.
- fichas.svg: un ejemplo del problema de correspondencia de Post: tres fichas y una solución, con la fila de arriba
  y la de abajo alineadas letra a letra.
- reduccion.svg: qué hace una reducción f de A a B: lleva A dentro de B y lo de fuera de A fuera de B.
- wang.svg: un juego de cuatro baldosas de Wang y un trozo del cubrimiento periódico del plano que hacen.
- post.svg: la idea de la demostración del teorema de Post con una máquina pequeña: las fichas que se usan y las
  nueve primeras de una partida, con la fila de abajo una configuración por delante de la de arriba.
- incompletitud.svg: los x con N_x teorema, un conjunto r.e. dentro de ℕ − K que no lo llena: queda fuera d.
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

caja(cx, cy, ancho, alto; relleno = "white", grosor = 1.6) =
    """<rect x="$(cx - ancho / 2)" y="$(cy - alto / 2)" width="$ancho" height="$alto" rx="8" fill="$relleno" stroke="$TINTA" stroke-width="$grosor"/>"""

it(s) = "<tspan font-style=\"italic\">$s</tspan>"

# ── Los grados ────────────────────────────────────────────────────────────────────────────────────────────────────

function grados(fichero)
    t = String[]
    nodos = Dict(
        :rec => (330, 300, 300, 54, "recursivos", "los pares, los primos, $(it("STP"))…"),
        :K => (170, 175, 250, 54, "$(it("K")), $(it("H")), {$(it("e")): dom φ$(it("<tspan font-size=\"11\" dy=\"4\">e</tspan>"))<tspan dy=\"-4\"> ≠ ∅}</tspan>", "r.e. completos"),
        :coK => (490, 175, 200, 54, "ℕ − $(it("K"))", "complementario de un r.e. completo"),
        :TOT => (330, 50, 230, 54, "$(it("TOT")),  ℕ − $(it("TOT"))", "ni r.e. ni de complementario r.e."),
    )
    flechas = [(:rec, :K), (:rec, :coK), (:K, :TOT), (:coK, :TOT)]
    for (a, b) in flechas
        xa, ya, _, ha = nodos[a]
        xb, yb, _, hb = nodos[b]
        dx = (xb - xa) * 0.18
        push!(t, """<line x1="$(xa + dx)" y1="$(ya - ha / 2 - 2)" x2="$(xb - dx * 0.6)" y2="$(yb + hb / 2 + 4)" stroke="$TINTA" stroke-width="1.6" marker-end="url(#punta)"/>""")
    end
    for (k, (x, y, w, h, nombre, nota)) in nodos
        push!(t, caja(x, y, w, h; relleno = k == :rec ? SUAVE : "white"))
        push!(t, texto(x, y - 2, nombre; tam = 16, color = TINTA))
        push!(t, texto(x, y + 17, nota; tam = 12, color = GRIS))
    end
    # la reducción que falta: K y su complementario no se reducen el uno al otro
    push!(t, """<line x1="300" y1="175" x2="385" y2="175" stroke="$GRIS" stroke-width="1.2" stroke-dasharray="4,4"/>""")
    push!(t, texto(342, 196, "ni una ni otra"; tam = 12, color = GRIS))
    push!(t, texto(342, 210, "reducción"; tam = 12, color = GRIS))
    push!(t, texto(630, 300, "A → B:  A ≤ B"; tam = 13, color = GRIS, ancla = "end"))
    push!(t, texto(630, 316, "(más arriba, más difícil)"; tam = 12, color = GRIS, ancla = "end"))
    escribir_svg(fichero, 640, 340, t)
end

# ── El problema de correspondencia de Post ──────────────────────────────────────────────────────────────────────────

function fichas(fichero)
    t = String[]
    juego = [("a", "aab"), ("bb", "b"), ("baa", "b")]
    solucion = [1, 1, 3, 2, 2]
    letra = 22
    # las tres fichas
    x = 40
    push!(t, texto(20, 40, "las fichas"; tam = 13, color = GRIS, ancla = "start"))
    for (k, (u, v)) in enumerate(juego)
        w = max(length(u), length(v)) * letra + 24
        push!(t, """<rect x="$x" y="54" width="$w" height="64" rx="6" fill="white" stroke="$TINTA" stroke-width="1.6"/>""")
        push!(t, """<line x1="$x" y1="86" x2="$(x + w)" y2="86" stroke="$TINTA" stroke-width="1"/>""")
        push!(t, texto(x + w / 2, 77, u; tam = 18))
        push!(t, texto(x + w / 2, 109, v; tam = 18))
        push!(t, texto(x + w / 2, 138, "$k"; tam = 14, color = TINTA))
        x += w + 26
    end
    # la solución: arriba y abajo, letra a letra, con las fronteras de cada ficha
    y0, x0 = 214, 40
    push!(t, texto(20, y0 - 30, "la solución 1, 1, 3, 2, 2"; tam = 13, color = GRIS, ancla = "start"))
    arriba = join(juego[i][1] for i in solucion)
    for (fila, (y, parte)) in enumerate(((y0, 1), (y0 + 44, 2)))
        p = 0
        for (k, i) in enumerate(solucion)
            s = juego[i][parte]
            push!(t, """<rect x="$(x0 + p * letra)" y="$y" width="$(length(s) * letra)" height="34" fill="$(isodd(k) ? SUAVE : "white")" stroke="$TINTA" stroke-width="1.4"/>""")
            for (j, c) in enumerate(s)
                push!(t, texto(x0 + (p + j - 0.5) * letra, y + 23, string(c); tam = 18))
            end
            push!(t, texto(x0 + (p + length(s) / 2) * letra, fila == 1 ? y - 6 : y + 52, "$i"; tam = 12, color = TINTA))
            p += length(s)
        end
    end
    push!(t, texto(x0 + length(arriba) * letra + 16, y0 + 44, "= $(arriba)"; tam = 16, ancla = "start", color = TINTA))
    escribir_svg(fichero, 420, y0 + 112, t)
end

# ── Una reducción ─────────────────────────────────────────────────────────────────────────────────────────────────

"Una flecha curva de `p` a `q` (que se dobla hacia arriba `curva` píxeles)."
function flecha_curva(p, q; curva = 30)
    mx, my = (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 - curva
    """<path d="M$(p[1]),$(p[2]) Q$mx,$my $(q[1]),$(q[2])" fill="none" stroke="$TINTA" stroke-width="1.4" marker-end="url(#punta)"/>"""
end

punto(x, y) = """<circle cx="$x" cy="$y" r="4" fill="$TINTA"/>"""

function reduccion(fichero)
    t = String[]
    for (x0, nombre) in ((30, "A"), (370, "B"))
        push!(t, """<rect x="$x0" y="40" width="240" height="200" rx="14" fill="white" stroke="$TINTA" stroke-width="1.6"/>""")
        push!(t, texto(x0 + 14, 62, "ℕ"; tam = 16, ancla = "start", color = TINTA))
        push!(t, """<rect x="$(x0 + 30)" y="70" width="180" height="96" rx="30" fill="$SUAVE" stroke="$TINTA" stroke-width="1.2"/>""")
        push!(t, texto(x0 + 120, 92, it(nombre); tam = 18, color = TINTA))
    end
    # los puntos de A van dentro de B (dos al mismo); los de fuera, fuera (por debajo de B)
    origen = [(110, 122, "x"), (180, 145, "x′"), (190, 198, "z"), (115, 222, "z′")]
    destino = [(490, 125, "f(x) = f(x′)"), (490, 125, ""), (440, 198, "f(z)"), (545, 222, "f(z′)")]
    for ((x, y, _), (u, v, _)) in zip(origen, destino)
        push!(t, flecha_curva((x + 5, y), (u - 7, v); curva = v > 180 ? 14 : 26))
    end
    for (x, y, s) in origen
        push!(t, punto(x, y))
        push!(t, texto(x - 8, y + 5, it(s); tam = 15, ancla = "end"))
    end
    for (u, v, r) in destino
        push!(t, punto(u, v))
        r == "" && continue
        push!(t, v > 180 ? texto(u + 9, v + 5, it(r); tam = 14, ancla = "start") : texto(u, v + 22, it(r); tam = 14))
    end
    push!(t, texto(320, 28, it("f"); tam = 18, color = TINTA))
    escribir_svg(fichero, 640, 254, t)
end

# ── Baldosas de Wang ───────────────────────────────────────────────────────────────────────────────────────────────

# Una baldosa, sus cuatro colores: (norte, este, sur, oeste). El juego cubre el plano: lo hace con un patrón que se
# repite cada 4 × 4 baldosas (lo encontró una búsqueda; el bloque del capítulo usa el mismo juego).
const BALDOSAS = [(0, 0, 2, 1), (2, 2, 0, 2), (2, 1, 2, 2), (0, 2, 0, 0)]
const PATRON = [1 4 2 3; 3 1 4 2; 2 3 1 4; 4 2 3 1]      # el cubrimiento periódico (índices de BALDOSAS)
const COLORES = ["#56b4e9", "#e69f00", "#009e73"]       # (Okabe-Ito: se distinguen también con daltonismo)

"Una baldosa de lado `s` con su esquina en (x, y): cuatro triángulos, uno por lado, del color de ese lado."
function baldosa(x, y, s, b)
    cx, cy = x + s / 2, y + s / 2
    vertices = [((x, y), (x + s, y)), ((x + s, y), (x + s, y + s)), ((x + s, y + s), (x, y + s)), ((x, y + s), (x, y))]
    trozos = ["""<polygon points="$(a[1]),$(a[2]) $(c[1]),$(c[2]) $cx,$cy" fill="$(COLORES[b[k] + 1])" stroke="white" stroke-width="0.8"/>"""
              for (k, (a, c)) in enumerate(vertices)]
    push!(trozos, """<rect x="$x" y="$y" width="$s" height="$s" fill="none" stroke="$TINTA" stroke-width="1"/>""")
    return trozos
end

function wang(fichero)
    # antes de dibujar: que el patrón encaje de verdad, también al repetirse
    for f in 1:4, c in 1:4
        b, derecha, abajo = BALDOSAS[PATRON[f, c]], BALDOSAS[PATRON[f, mod1(c + 1, 4)]], BALDOSAS[PATRON[mod1(f + 1, 4), c]]
        @assert b[2] == derecha[4] && b[3] == abajo[1] "el patrón no encaja en ($f, $c)"
    end
    t = String[]
    push!(t, texto(20, 34, "las baldosas"; tam = 13, color = GRIS, ancla = "start"))
    s = 52
    for (k, b) in enumerate(BALDOSAS)
        x, y = 24 + ((k - 1) % 2) * (s + 22), 50 + ((k - 1) ÷ 2) * (s + 34)
        append!(t, baldosa(x, y, s, b))
        push!(t, texto(x + s / 2, y + s + 18, "$k"; tam = 13, color = TINTA))
    end
    n, l, x0, y0 = 7, 38, 200, 24
    push!(t, texto(x0 + n * l + 14, y0 + 14, "un trozo del"; tam = 13, color = GRIS, ancla = "start"))
    push!(t, texto(x0 + n * l + 14, y0 + 30, "cubrimiento"; tam = 13, color = GRIS, ancla = "start"))
    for f in 1:n, c in 1:n
        append!(t, baldosa(x0 + (c - 1) * l, y0 + (f - 1) * l, l, BALDOSAS[PATRON[mod1(f, 4), mod1(c, 4)]]))
    end
    escribir_svg(fichero, 590, y0 + n * l + 14, t)
end

# ── La incompletitud ───────────────────────────────────────────────────────────────────────────────────────────────

function incompletitud(fichero)
    t = String[]
    push!(t, """<rect x="20" y="30" width="600" height="210" rx="14" fill="white" stroke="$TINTA" stroke-width="1.6"/>""")
    push!(t, texto(34, 52, "ℕ"; tam = 16, ancla = "start", color = TINTA))
    push!(t, """<line x1="220" y1="30" x2="220" y2="240" stroke="$TINTA" stroke-width="1.2"/>""")
    push!(t, texto(120, 120, it("K"); tam = 18, color = TINTA))
    push!(t, texto(120, 144, "el programa " * it("x"); tam = 13, color = GRIS))
    push!(t, texto(120, 160, "para con la entrada " * it("x"); tam = 13, color = GRIS))
    push!(t, texto(420, 54, "ℕ − " * it("K") * ":  " * it("N") * "<tspan font-size=\"11\" dy=\"4\">" * it("x") * "</tspan><tspan dy=\"-4\"> es verdadero</tspan>"; tam = 15, color = TINTA))
    push!(t, """<rect x="250" y="78" width="230" height="140" rx="36" fill="$SUAVE" stroke="$TINTA" stroke-width="1.2"/>""")
    push!(t, texto(365, 140, it("N") * "<tspan font-size=\"11\" dy=\"4\">" * it("x") * "</tspan><tspan dy=\"-4\"> es un teorema</tspan>"; tam = 15, color = TINTA))
    push!(t, texto(365, 162, "(un conjunto r.e.)"; tam = 13, color = GRIS))
    push!(t, punto(550, 150))
    push!(t, texto(550, 176, it("d"); tam = 17, color = TINTA))
    escribir_svg(fichero, 640, 256, t)
end

# ── La idea de la demostración de Post ─────────────────────────────────────────────────────────────────────────────

# Una máquina que empieza con las quíntuplas p B B R q y q 1 1 R q, con la entrada 2: sus configuraciones, escritas
# como la cinta con el estado delante de la casilla que lee, son c0 = pB11, c1 = Bq11, c2 = B1q1. Las fichas:
# (arriba, abajo, tipo). Una quíntupla q a b R r da la ficha qa / br.
const FICHAS_POST = [("#", "#pB11#", :inicio), ("pB", "Bq", :quintupla), ("q1", "1q", :quintupla),
                     ("B", "B", :copia), ("1", "1", :copia), ("#", "#", :copia)]
const PARTIDA_POST = [1, 2, 5, 5, 6, 4, 3, 5, 6]        # las nueve primeras fichas de la partida

"Una palabra de las fichas de Post, letra a letra: los estados (p, q) en cursiva y del color del códice."
function letras_post(t, x, y, s, l; tam = 18)
    for (j, c) in enumerate(s)
        estado = c in "pq"
        push!(t, texto(x + (j - 0.5) * l, y, estado ? it(string(c)) : string(c); tam = tam, color = estado ? TINTA : "#222"))
    end
end

function post(fichero)
    arriba = join(FICHAS_POST[i][1] for i in PARTIDA_POST)
    abajo = join(FICHAS_POST[i][2] for i in PARTIDA_POST)
    @assert startswith(abajo, arriba) "la fila de arriba no coincide con el principio de la de abajo"
    @assert abajo == arriba * "B1q1#" "la fila de abajo no lleva una configuración de ventaja"
    relleno(tipo) = tipo == :quintupla ? "#f6dfb4" : tipo == :inicio ? SUAVE : "white"
    nombres = Dict(:inicio => "inicio", :quintupla => "quíntupla", :copia => "copia")
    t = String[]
    # las fichas del juego (las que se usan)
    push!(t, texto(20, 22, "las fichas"; tam = 13, color = GRIS, ancla = "start"))
    x, l = 20, 16
    for (k, (u, v, tipo)) in enumerate(FICHAS_POST)
        w = max(length(u), length(v)) * l + 16
        push!(t, """<rect x="$x" y="34" width="$w" height="58" rx="6" fill="$(relleno(tipo))" stroke="$TINTA" stroke-width="1.4"/>""")
        push!(t, """<line x1="$x" y1="63" x2="$(x + w)" y2="63" stroke="$TINTA" stroke-width="0.8"/>""")
        letras_post(t, x + 8 + (max(length(u), length(v)) - length(u)) * l / 2, 55, u, l; tam = 16)
        letras_post(t, x + 8 + (max(length(u), length(v)) - length(v)) * l / 2, 84, v, l; tam = 16)
        push!(t, texto(x + w / 2, 110, "$k"; tam = 13, color = TINTA))
        push!(t, texto(x + w / 2, 125, nombres[tipo]; tam = 11, color = GRIS))
        x += w + 16
    end
    # la partida: arriba y abajo, letra a letra, con las fronteras de cada ficha
    y0, x0, L = 200, 78, 24
    push!(t, texto(20, y0 - 34, "las fichas 1, 2, 5, 5, 6, 4, 3, 5, 6"; tam = 13, color = GRIS, ancla = "start"))
    push!(t, texto(x0 - 10, y0 + 23, "arriba"; tam = 13, color = GRIS, ancla = "end"))
    push!(t, texto(x0 - 10, y0 + 67, "abajo"; tam = 13, color = GRIS, ancla = "end"))
    for (fila, y) in ((1, y0), (2, y0 + 44))
        p = 0
        for i in PARTIDA_POST
            s = FICHAS_POST[i][fila]
            push!(t, """<rect x="$(x0 + p * L)" y="$y" width="$(length(s) * L)" height="34" fill="$(relleno(FICHAS_POST[i][3]))" stroke="$TINTA" stroke-width="1.3"/>""")
            letras_post(t, x0 + p * L, y + 23, s, L)
            p += length(s)
        end
    end
    # las configuraciones: arriba, c0 y c1; abajo, c0, c1 y c2 (entre los #)
    function llave(desde, hasta, y, nombre, sube)
        a, b = x0 + desde * L + 3, x0 + hasta * L - 3
        d = sube ? 6 : -6                     # (los brazos, hacia la fila)
        push!(t, """<path d="M$a,$(y + d) L$a,$y L$b,$y L$b,$(y + d)" fill="none" stroke="$GRIS" stroke-width="1.1"/>""")
        push!(t, texto((a + b) / 2, sube ? y - 6 : y + 18, it("c") * "<tspan font-size=\"10\" dy=\"3\">$nombre</tspan>"; tam = 14, color = GRIS))
    end
    for (k, desde) in enumerate((1, 6))
        llave(desde, desde + 4, y0 - 10, k - 1, true)
    end
    for (k, desde) in enumerate((1, 6, 11))
        llave(desde, desde + 4, y0 + 88, k - 1, false)
    end
    escribir_svg(fichero, x0 + length(abajo) * L + 24, y0 + 118, t)
end

grados(joinpath(@__DIR__, "grados.svg"))
fichas(joinpath(@__DIR__, "fichas.svg"))
reduccion(joinpath(@__DIR__, "reduccion.svg"))
wang(joinpath(@__DIR__, "wang.svg"))
incompletitud(joinpath(@__DIR__, "incompletitud.svg"))
post(joinpath(@__DIR__, "post.svg"))
