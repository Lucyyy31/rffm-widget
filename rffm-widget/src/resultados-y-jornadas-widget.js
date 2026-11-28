
// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: purple; icon-glyph: futbol;

// 1. CONFIGURATION
const CONFIG = {
    season: "YOUR_SEASON",
    competitionId: "YOUR_COMPETITION_ID",
    groupId: "YOUR_GROUP_ID",
    teamId: "YOUR_TEAM_ID",

    teamName: "YOUR TEAM NAME",
    shortName: "YOUR TEAM",
    category: "YOUR CATEGORY"
};

// 2. CONFIGURATION VALIDATION
function validateConfig() {
    const required = [
        "season",
        "competitionId",
        "groupId",
        "teamId",
        "teamName",
        "shortName",
        "category"
    ];

    for (const key of required) {
        const value = CONFIG[key];

        if (
            !value ||
            String(value).startsWith("YOUR_")
        ) {
            throw new Error(
                `Please configure CONFIG.${key} before running the widget.`
            );
        }
    }
}

validateConfig();

// 3. CACHE
const fm = FileManager.local();

const cacheKey = [
    CONFIG.season,
    CONFIG.competitionId,
    CONFIG.groupId,
    CONFIG.teamId
].join("_");

const resultsCachePath = fm.joinPath(
    fm.documentsDirectory(),
    `results_${cacheKey}.json`
);

const calendarCachePath = fm.joinPath(
    fm.documentsDirectory(),
    `calendar_${cacheKey}.json`
);

function loadResultsCache() {
    if (!fm.fileExists(resultsCachePath)) {
        return {};
    }

    try {
        return JSON.parse(
            fm.readString(resultsCachePath)
        );
    } catch (e) {
        console.log("Error reading results cache:", e);
        return {};
    }
}

function saveResultsCache(cache) {
    fm.writeString(
        resultsCachePath,
        JSON.stringify(cache)
    );
}

function loadCalendarCache() {
    if (!fm.fileExists(calendarCachePath)) {
        return null;
    }

    try {
        return JSON.parse(
            fm.readString(calendarCachePath)
        );
    } catch (e) {
        console.log("Error reading calendar cache:", e);
        return null;
    }
}

function saveCalendarCache(data) {
    fm.writeString(
        calendarCachePath,
        JSON.stringify(data)
    );
}

let cache = loadResultsCache();

// 4. TEAM CREST
function getTeamCrest() {
    const path = fm.joinPath(
        fm.documentsDirectory(),
        "escudo.png"
    );

    if (fm.fileExists(path)) {
        return fm.readImage(path);
    }

    return null;
}

// 5. CALENDAR AND MATCHES
async function obtenerCalendario() {

    const cachedCalendar = loadCalendarCache();

    let maxCacheTime = 2 * 60 * 60 * 1000;

    const now = new Date();

    if (cachedCalendar && cachedCalendar.calendar) {

        const upcoming = cachedCalendar.calendar
            .filter(p => p.fecha)
            .filter(p => {
                const [d, m, a] = p.fecha
                    .split(/[\/-]/)
                    .map(Number);

                const [h, min] = (p.hora || "23:59")
                    .split(":")
                    .map(Number);

                const matchDate = new Date(
                    a, m - 1, d, h, min
                );

                return matchDate > now;
            })
            .sort((a, b) => {
                const [da, ma, aa] = a.fecha
                    .split(/[\/-]/)
                    .map(Number);

                const [db, mb, ab] = b.fecha
                    .split(/[\/-]/)
                    .map(Number);

                return new Date(aa, ma - 1, da) -
                    new Date(ab, mb - 1, db);
            });

        if (upcoming.length > 0) {

            const next = upcoming[0];

            const [d, m, a] = next.fecha
                .split(/[\/-]/)
                .map(Number);

            const [h, min] = (next.hora || "23:59")
                .split(":")
                .map(Number);

            const matchDate = new Date(
                a, m - 1, d, h, min
            );

            const hoursRemaining =
                (matchDate - now) / (60 * 60 * 1000);

            if (hoursRemaining <= 12) {
                maxCacheTime = 30 * 60 * 1000;
            } else if (hoursRemaining <= 48) {
                maxCacheTime = 60 * 60 * 1000;
            }
        }
    }

    console.log(
        "MAXIMUM CALENDAR CACHE: " +
        (maxCacheTime / 60000) + " minutes"
    );

    if (cachedCalendar) {

        const age = Date.now() - cachedCalendar.fecha;

        if (
            age < maxCacheTime &&
            cachedCalendar.calendar
        ) {
            console.log("USING CALENDAR CACHE");
            return cachedCalendar.calendar;
        }
    }

    console.log("DOWNLOADING RFFM MATCHES");

    // Get the list of matchdays
    const baseUrl =
        `https://www.rffm.es/competicion/resultados-y-jornadas?temporada=${CONFIG.season}&competicion=${CONFIG.competitionId}&grupo=${CONFIG.groupId}&jornada=11&tipojuego=1`;

    const baseRequest = new Request(baseUrl);
    const baseHtml = await baseRequest.loadString();

    const baseStart = baseHtml.indexOf(
        '<script id="__NEXT_DATA__"'
    );

    if (baseStart === -1) {
        throw new Error("NEXT_DATA not found in matchday list");
    }

    const baseJsonStart =
        baseHtml.indexOf(">", baseStart) + 1;

    const baseJsonEnd =
        baseHtml.indexOf("</script>", baseJsonStart);

    const baseData = JSON.parse(
        baseHtml.substring(baseJsonStart, baseJsonEnd)
    );

    const matchdays =
        baseData.props.pageProps.results
            .listado_jornadas[0].jornadas;

    const matchdayNumbers = matchdays.map(
        j => Number(j.codjornada)
    );

    console.log(
        "MATCHDAYS SELECTED: " +
        JSON.stringify(matchdayNumbers)
    );

    const matches = [];

    // Download each matchday
    for (const matchday of matchdayNumbers) {

        const url =
            `https://www.rffm.es/competicion/resultados-y-jornadas?temporada=${CONFIG.season}&competicion=${CONFIG.competitionId}&grupo=${CONFIG.groupId}&jornada=${matchday}&tipojuego=1`;

        const request = new Request(url);
        const html = await request.loadString();

        const start = html.indexOf(
            '<script id="__NEXT_DATA__"'
        );

        if (start === -1) {
            throw new Error(
                "NEXT_DATA not found in matchday " + matchday
            );
        }

        const jsonStart =
            html.indexOf(">", start) + 1;

        const jsonEnd =
            html.indexOf("</script>", jsonStart);

        const data = JSON.parse(
            html.substring(jsonStart, jsonEnd)
        );

        const results =
            data.props.pageProps.results;

        if (!results || !Array.isArray(results.partidos)) {
            throw new Error(
                "Matches not found in matchday " + matchday
            );
        }

        for (const p of results.partidos) {

            const isNotOurMatch =
                String(p.CodEquipo_local) !== String(CONFIG.teamId) &&
                String(p.CodEquipo_visitante) !== String(CONFIG.teamId);

            if (isNotOurMatch) {
                continue;
            }

            console.log(
                "MATCH FOUND IN MATCHDAY " + matchday
            );

            matches.push({

                jornada: matchday,

                codacta: p.codacta,

                fecha: p.fecha,

                hora: p.hora || "",

                equipoLocal: p.Nombre_equipo_local,

                equipoVisitante: p.Nombre_equipo_visitante,

                codigoLocal: p.CodEquipo_local,

                codigoVisitante: p.CodEquipo_visitante,

                golesLocal: p.Goles_casa,

                golesVisitante: p.Goles_visitante

            });
        }
    }

    console.log("TOTAL MATCHES:", matches.length);

    saveCalendarCache({
        fecha: Date.now(),
        calendar: matches
    });

    return matches;
}

function obtenerProximosPartidos(calendar) {

    const matches = [];

    for (const match of calendar) {

        matches.push({

            jornada: match.jornada,
            codacta: match.codacta,
            fecha: match.fecha,
            hora: match.hora,

            local: match.equipoLocal,
            visitante: match.equipoVisitante,

            localCodigo: match.codigoLocal,

            golesLocal: match.golesLocal,
            golesVisitante: match.golesVisitante,

            resultado: null,
            goleadores: []

        });
    }

    return matches;
}

// 6. MATCH MANAGEMENT
function tieneResultado(partido) {

    return (
        partido.golesLocal !== "" &&
        partido.golesLocal != null &&
        partido.golesVisitante !== "" &&
        partido.golesVisitante != null &&
        partido.golesLocal !== undefined &&
        partido.golesVisitante !== undefined
    );
}

function buscarVentanaPartidos(partidos) {

    const now = new Date();

    const ordered = [...partidos].sort((a, b) => {

        const [da, ma, aa] = a.fecha.split(/[\/-]/).map(Number);
        const [db, mb, ab] = b.fecha.split(/[\/-]/).map(Number);

        const dateA = new Date(aa, ma - 1, da);
        const dateB = new Date(ab, mb - 1, db);

        return dateA - dateB;
    });

    const currentIndex = ordered.findIndex(p => {

        const [d, m, a] = p.fecha.split(/[\/-]/).map(Number);
        const [h, min] = (p.hora || "00:00").split(":").map(Number);

        const matchDate = new Date(a, m - 1, d, h, min);

        return matchDate >= now;
    });

    if (currentIndex === -1) {
        return ordered.slice(-3);
    }

    const start = Math.max(0, currentIndex - 1);

    return ordered.slice(start, start + 3);
}

function formatearFecha(fecha) {

    const parts = fecha.includes("/")
        ? fecha.split("/")
        : fecha.split("-");

    const day = parts[0];
    const month = parts[1];

    const months = [
        "Ene", "Feb", "Mar",
        "Abr", "May", "Jun",
        "Jul", "Ago", "Sep",
        "Oct", "Nov", "Dic"
    ];

    return `${day} ${months[parseInt(month) - 1]}`;
}

function abreviarNombre(nombre) {

    nombre = nombre.trim();

    if (nombre.includes(",")) {

        const parts = nombre.split(",");
        const names = parts[1].trim().split(" ");

        return names[0];
    }

    return nombre;
}

function abreviarEquipo(nombre) {

    return nombre
        .replace(/A\.D\./g, "")
        .replace(/C\.F\./g, "")
        .replace(/C\.D\./g, "")
        .replace(/E\.F\./g, "")
        .replace(/E\.M\.F\./g, "")
        .replace(/S\.A\.D\./g, "")
        .replace(/'.*?'/g, "")
        .trim();
}

// 7. RESULTS AND MATCH REPORTS
async function actualizarResultados(partidos) {

    for (const partido of partidos) {

        if (!partido.codacta) {
            console.log(
                "NO MATCH REPORT FOR MATCHDAY:",
                partido.jornada
            );
            continue;
        }

        if (!debeConsultarActa(partido)) {
            continue;
        }

        const url =
            `https://www.rffm.es/acta-partido/${partido.codacta}?temporada=${CONFIG.season}&competicion=${CONFIG.competitionId}&grupo=${CONFIG.groupId}`;

        console.log("CHECKING MATCH REPORT:", partido.codacta);

        const request = new Request(url);
        const html = await request.loadString();

        const start = html.indexOf(
            '<script id="__NEXT_DATA__"'
        );

        if (start === -1) {
            console.log("NEXT_DATA NOT FOUND");
            continue;
        }

        const jsonStart = html.indexOf(">", start) + 1;

        const jsonEnd = html.indexOf(
            "</script>",
            jsonStart
        );

        const data = JSON.parse(
            html.substring(jsonStart, jsonEnd)
        );

        const game = data.props.pageProps.game;

        if (!game) {

            console.log("MATCH REPORT NOT AVAILABLE:", partido.codacta);

            cache[partido.codacta] = {
                resultado: null,
                goleadores: [],
                ultimaConsulta: Date.now()
            };

            saveResultsCache(cache);

            continue;
        }

        const isLocal =
            String(game.codigo_equipo_local) === String(CONFIG.teamId);

        const players = isLocal
            ? game.jugadores_equipo_local
            : game.jugadores_equipo_visitante;

        const scorers = isLocal
            ? game.goles_equipo_local
            : game.goles_equipo_visitante;

        const shirtNumbers = {};

        for (const player of (players || [])) {
            shirtNumbers[player.codjugador] = player.dorsal;
        }

        partido.resultado =
            `${game.goles_local}-${game.goles_visitante}`;

        partido.goleadores = (scorers || []).map(
            goal =>
                `${shirtNumbers[goal.codjugador] ?? ""} ${abreviarNombre(goal.nombre_jugador)} (${goal.minuto}')`.trim()
        );

        cache[partido.codacta] = {
            resultado: partido.resultado || null,
            goleadores: partido.goleadores || [],
            actaProcesada: true,
            ultimaConsulta: Date.now()
        };

        saveResultsCache(cache);

        console.log("MATCH REPORT PROCESSED:", partido.codacta);
    }

    return partidos;
}

function debeConsultarActa(partido) {

    if (!partido.fecha || !partido.hora) {
        return false;
    }

    const [d, m, a] = partido.fecha.split(/[\/-]/).map(Number);
    const [h, min] = partido.hora.split(":").map(Number);

    const start = new Date(a, m - 1, d, h, min);

    const now = new Date();

    start.setMinutes(start.getMinutes() + 90);

    if (now < start) {
        return false;
    }

    const cachedData = cache[partido.codacta];

    if (!cachedData) {
        return true;
    }

    if (cachedData.actaProcesada === true) {
        return false;
    }

    return true;
}

function aplicarCache(partidos) {

    for (const partido of partidos) {

        const cachedData = cache[partido.codacta];

        if (cachedData) {

            if (
                cachedData.resultado &&
                cachedData.resultado !== "-"
            ) {
                partido.resultado = cachedData.resultado;
            }

            partido.goleadores =
                cachedData.goleadores || [];
        }
    }

    return partidos;
}

// 8. WIDGET REFRESH
function calcularActualizacion(partidos) {

    const now = new Date();

    // Default: every 5 hours
    let minutes = 300;

    const day = now.getDay();

    // Saturday and Sunday: every 2 hours
    if (day === 6 || day === 0) {
        minutes = 120;
    }

    // Check matches that started between 90 minutes and 24 hours ago
    for (const partido of partidos) {

        const cachedData = cache[partido.codacta];

        if (cachedData && cachedData.actaProcesada === true) {
            continue;
        }

        if (!partido.fecha || !partido.hora) {
            continue;
        }

        const [d, m, a] = partido.fecha.split(/[\/-]/).map(Number);
        const [h, min] = partido.hora.split(":").map(Number);

        const start = new Date(a, m - 1, d, h, min);

        const difference = now - start;

        if (
            difference >= 90 * 60 * 1000 &&
            difference <= 24 * 60 * 60 * 1000
        ) {
            minutes = 15;
            break;
        }
    }

    const nextUpdate = new Date(
        now.getTime() + minutes * 60 * 1000
    );

    console.log("REFRESH INTERVAL:", minutes, "minutes");

    return nextUpdate;
}

// 9. WIDGET DESIGN
function crearWidget(partidos, escudo) {

    const widget = new ListWidget();

    widget.setPadding(12, 12, 12, 12);

    const gradient = new LinearGradient();

    gradient.colors = [
        new Color("#ffffff"),
        new Color("#eaf2ff")
    ];

    gradient.locations = [0, 1];

    widget.backgroundGradient = gradient;
    widget.cornerRadius = 18;

    // Header
    const header = widget.addStack();
    header.centerAlignContent();

    if (escudo) {
        const image = header.addImage(escudo);
        image.imageSize = new Size(42, 42);
        header.addSpacer(8);
    }

    const texts = header.addStack();
    texts.layoutVertically();

    const name = texts.addText(
        CONFIG.shortName + " " + CONFIG.category
    );

    name.font = Font.boldSystemFont(22);
    name.textColor = Color.black();

    const subtitle = texts.addText("Resultados y jornadas");

    subtitle.font = Font.systemFont(13);
    subtitle.textColor = Color.gray();

    widget.addSpacer(5);

    // Separator
    const separator = widget.addText(
        "──────────────────────────────────────"
    );

    separator.font = Font.systemFont(8);
    separator.textColor = Color.lightGray();

    widget.addSpacer(3);

    for (const partido of partidos) {

        // Matchday
        const row = widget.addStack();
        row.centerAlignContent();

        const matchday = row.addText(
            `J${partido.jornada}`
        );

        matchday.font = Font.boldSystemFont(15);
        matchday.textColor = Color.black();

        row.addSpacer(8);

        // Home or away
        const isLocal =
            String(partido.localCodigo) === String(CONFIG.teamId);

        const localVisitante = isLocal ? "L" : "V";

        const lv = row.addText(localVisitante);

        lv.font = Font.boldSystemFont(15);

        lv.backgroundColor = isLocal
            ? new Color("#E8F5E9")
            : new Color("#E3F2FD");

        lv.cornerRadius = 6;

        lv.textColor = isLocal
            ? new Color("#2E7D32")
            : new Color("#1565C0");

        row.addSpacer(8);

        // Opponent
        const rival = isLocal
            ? partido.visitante
            : partido.local;

        const opponent = row.addText(
            String(abreviarEquipo(rival) || "SIN RIVAL")
        );

        opponent.font = Font.boldSystemFont(12);
        opponent.textColor = Color.black();
        opponent.lineLimit = 1;

        row.addSpacer();

        // Date, time or result
        const dateText = formatearFecha(partido.fecha);
        const hour = partido.hora || "--:--";

        let rightText;

        if (tieneResultado(partido)) {
            rightText =
                partido.resultado ||
                `${partido.golesLocal}-${partido.golesVisitante}`;
        } else {
            rightText = `${dateText} · ${hour}`;
        }

        let resultColor = Color.gray();

        if (tieneResultado(partido)) {

            const result = partido.resultado ||
                `${partido.golesLocal}-${partido.golesVisitante}`;

            const parts = result.split("-");

            let goalsFor;
            let goalsAgainst;

            if (isLocal) {
                goalsFor = parseInt(parts[0]);
                goalsAgainst = parseInt(parts[1]);
            } else {
                goalsFor = parseInt(parts[1]);
                goalsAgainst = parseInt(parts[0]);
            }

            if (goalsFor > goalsAgainst) {
                resultColor = new Color("#1AA34A");
            } else if (goalsFor < goalsAgainst) {
                resultColor = new Color("#D32F2F");
            } else {
                resultColor = new Color("#F59E0B");
            }
        }

        const date = row.addText(rightText);

        date.font = Font.boldSystemFont(14);

        date.textColor = tieneResultado(partido)
            ? resultColor
            : Color.gray();

        widget.addSpacer(4);

        // Scorers
        if (partido.goleadores && partido.goleadores.length) {

            const scorers = widget.addText(
                "⚽ " + partido.goleadores.join(" · ")
            );

            scorers.font = Font.systemFont(10);
            scorers.textColor = Color.darkGray();
            scorers.lineLimit = 2;

            widget.addSpacer(3);
        }
    }

    return widget;
}

// 10. EXECUTION
try {

    const calendar = await obtenerCalendario();

    let partidos = obtenerProximosPartidos(calendar);

    partidos = aplicarCache(partidos);

    let ventana = buscarVentanaPartidos(partidos);

    ventana = await actualizarResultados(ventana);

    ventana = aplicarCache(ventana);

    const escudo = getTeamCrest();

    const widget = crearWidget(ventana, escudo);

    widget.refreshAfterDate =
        calcularActualizacion(ventana);

    if (!config.runsInWidget) {
        await widget.presentMedium();
    }

    Script.setWidget(widget);
    Script.complete();

} catch (error) {

    console.log("WIDGET ERROR:", error);

    const widget = new ListWidget();

    widget.addText("No se pudieron cargar los resultados");

    widget.addSpacer(5);

    const message = widget.addText(
        String(error.message || error)
    );

    message.font = Font.systemFont(10);
    message.textColor = Color.gray();

    if (!config.runsInWidget) {
        await widget.presentMedium();
    }

    Script.setWidget(widget);
    Script.complete();
}
