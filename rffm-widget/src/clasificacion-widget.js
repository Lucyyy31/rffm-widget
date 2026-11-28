// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: magic;

// ======================================================
// 1. CONFIGURATION
// ======================================================

const CONFIG = {
    season: "YOUR_SEASON_ID",
    competitionId: "YOUR_COMPETITION_ID",
    groupId: "YOUR_GROUP_ID",
    teamId: "YOUR_TEAM_ID",

    teamName: "YOUR TEAM NAME",
    shortName: "YOUR TEAM",
    category: "YOUR CATEGORY"
};

// ======================================================
// 2. CONFIGURATION VALIDATION
// ======================================================

function validateConfig() {
    const requiredFields = [
        "season",
        "competitionId",
        "groupId",
        "teamId",
        "teamName",
        "shortName",
        "category"
    ];

    for (const field of requiredFields) {
        const value = CONFIG[field];

        if (
            !value ||
            String(value).startsWith("YOUR_")
        ) {
            throw new Error(
                `Please configure "${field}" before running the widget.`
            );
        }
    }
}

// ======================================================
// 3. CACHE CONFIGURATION
// ======================================================

const fm = FileManager.local();

const cacheKey = [
    CONFIG.season,
    CONFIG.competitionId,
    CONFIG.groupId,
    CONFIG.teamId
].join("-").replace(/[^a-zA-Z0-9_-]/g, "_");

const cachePath = fm.joinPath(
    fm.documentsDirectory(),
    `standings-${cacheKey}.json`
);

function getCacheDuration() {
    const day = new Date().getDay();

    // Sunday
    if (day === 0) {
        return 20;
    }

    // Saturday
    if (day === 6) {
        return 120;
    }

    // Monday to Friday
    return 720;
}

function readCache() {
    if (!fm.fileExists(cachePath)) {
        return null;
    }

    try {
        const content = JSON.parse(
            fm.readString(cachePath)
        );

        const age = Date.now() - content.timestamp;
        const maxAge = getCacheDuration() * 60 * 1000;

        if (
            content.data &&
            age < maxAge
        ) {
            console.log("Using cached standings data.");
            return content;
        }

    } catch (error) {
        console.log("Could not read cache:", error);
    }

    return null;
}

function readOldCache() {
    if (!fm.fileExists(cachePath)) {
        return null;
    }

    try {
        return JSON.parse(
            fm.readString(cachePath)
        );
    } catch (error) {
        console.log("Could not read old cache:", error);
        return null;
    }
}

function saveCache(data, round) {
    const content = {
        timestamp: Date.now(),
        round: round,
        data: data
    };

    fm.writeString(
        cachePath,
        JSON.stringify(content)
    );
}

// ======================================================
// 4. DATA RETRIEVAL
// ======================================================

async function getCurrentRound() {
    const url =
        `https://www.rffm.es/competicion/clasificaciones` +
        `?temporada=${CONFIG.season}` +
        `&competicion=${CONFIG.competitionId}` +
        `&grupo=${CONFIG.groupId}` +
        `&tipojuego=1`;

    const request = new Request(url);
    const html = await request.loadString();

    const match = html.match(/"jornada":"(\d+)"/);

    if (!match) {
        throw new Error("Could not retrieve the current round.");
    }

    return match[1];
}

async function getStandings(round) {
    const url =
        `https://www.rffm.es/api/standings` +
        `?idGroup=${CONFIG.groupId}` +
        `&round=${round}`;

    const request = new Request(url);

    request.headers = {
        "User-Agent": "Mozilla/5.0",
        "Accept": "application/json",
        "Referer": "https://www.rffm.es/competicion/clasificaciones"
    };

    return await request.loadJSON();
}

// ======================================================
// 5. TEAM DATA
// ======================================================

function getTeam(data) {
    if (
        !data ||
        !Array.isArray(data.clasificacion)
    ) {
        throw new Error("Invalid standings data.");
    }

    const team = data.clasificacion.find(
        item => String(item.codequipo) === String(CONFIG.teamId)
    );

    if (!team) {
        throw new Error("The configured team was not found.");
    }

    return team;
}

// ======================================================
// 6. TEAM CREST
// ======================================================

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

// ======================================================
// 7. REFRESH SCHEDULE
// ======================================================

function calculateRefreshDate() {
    const now = new Date();

    const day = now.getDay();
    const hour = now.getHours();

    let minutes = 720;

    // Saturday
    if (day === 6) {
        minutes = 120;
    }

    // Sunday
    if (day === 0) {
        if (hour >= 10 && hour <= 23) {
            minutes = 20;
        } else {
            minutes = 120;
        }
    }

    const nextRefresh = new Date(
        now.getTime() + minutes * 60 * 1000
    );

    return nextRefresh;
}

// ======================================================
// 8. WIDGET DESIGN
// ======================================================

function createWidget(team, crest, round) {
    const widget = new ListWidget();

    widget.setPadding(10, 10, 10, 10);

    // Background
    const gradient = new LinearGradient();

    gradient.colors = [
        new Color("#ffffff"),
        new Color("#eaf2ff")
    ];

    gradient.locations = [0, 1];

    widget.backgroundGradient = gradient;
    widget.cornerRadius = 18;

    // Top accent line
    const line = widget.addStack();
    line.size = new Size(0, 5);
    line.backgroundColor = Color.blue();

    // Header
    const header = widget.addStack();
    header.centerAlignContent();

    if (crest) {
        const image = header.addImage(crest);
        image.imageSize = new Size(42, 42);
        header.addSpacer(8);
    }

    const texts = header.addStack();
    texts.layoutVertically();

    const teamName = texts.addText(CONFIG.shortName);
    teamName.font = Font.boldSystemFont(17);
    teamName.textColor = Color.black();
    teamName.lineLimit = 2;
    teamName.minimumScaleFactor = 0.7;

    const category = texts.addText(CONFIG.category);
    category.font = Font.boldSystemFont(17);
    category.textColor = Color.black();
    category.lineLimit = 2;
    category.minimumScaleFactor = 0.7;

    widget.addSpacer(6);

    // Position and points
    const summary = widget.addStack();
    summary.centerAlignContent();

    summary.addSpacer();

    const position = summary.addText(
        `${team.posicion}º`
    );

    position.font = Font.boldSystemFont(26);
    position.textColor = Color.black();

    summary.addSpacer(10);

    const points = summary.addText(
        `${team.puntos} pts`
    );

    points.font = Font.boldSystemFont(15);
    points.textColor = Color.gray();
    points.backgroundColor = new Color("#333333");
    points.cornerRadius = 8;

    summary.addSpacer();

    // Divider
    const dividerOne = widget.addText(
        "───────────────"
    );

    dividerOne.font = Font.systemFont(8);
    dividerOne.textColor = Color.lightGray();
    dividerOne.centerAlignText();

    // Statistics table
    const tableContainer = widget.addStack();
    tableContainer.centerAlignContent();
    tableContainer.addSpacer();

    const table = tableContainer.addStack();
    table.centerAlignContent();

    tableContainer.addSpacer();

    function addStatistic(label, value) {
        const column = table.addStack();
        column.layoutVertically();
        column.centerAlignContent();

        const title = column.addText(label);
        title.font = Font.systemFont(13);
        title.textColor = Color.gray();
        title.centerAlignText();

        const statistic = column.addText(String(value));
        statistic.font = Font.boldSystemFont(16);
        statistic.textColor = Color.black();
        statistic.centerAlignText();
    }

    addStatistic("PJ", team.jugados);
    table.addSpacer(8);

    addStatistic("PG", team.ganados);
    table.addSpacer(8);

    addStatistic("PE", team.empatados);
    table.addSpacer(8);

    addStatistic("PP", team.perdidos);

    widget.addSpacer(2);

    // Bottom divider
    const dividerTwo = widget.addText(
        "───────────────"
    );

    dividerTwo.font = Font.systemFont(8);
    dividerTwo.textColor = Color.lightGray();
    dividerTwo.centerAlignText();

    // Current round
    const roundText = widget.addText(
        `Round ${round}`
    );

    roundText.font = Font.systemFont(12);
    roundText.textColor = Color.gray();
    roundText.centerAlignText();

    return widget;
}

// ======================================================
// 9. ERROR WIDGET
// ======================================================

function createErrorWidget(error) {
    console.log("Widget error:", error);

    const widget = new ListWidget();

    widget.setPadding(12, 12, 12, 12);
    widget.backgroundColor = new Color("#eaf2ff");

    const title = widget.addText("Standings unavailable");
    title.font = Font.boldSystemFont(15);
    title.textColor = Color.black();

    widget.addSpacer(6);

    const message = widget.addText(
        "Check your configuration or internet connection."
    );

    message.font = Font.systemFont(11);
    message.textColor = Color.gray();
    message.lineLimit = 3;

    return widget;
}

// ======================================================
// 10. MAIN EXECUTION
// ======================================================

let widget;

try {
    validateConfig();

    let round;
    let data;

    const cachedData = readCache();

    if (cachedData) {
        console.log("Loading standings from cache.");

        data = cachedData.data;
        round = cachedData.round;

    } else {
        console.log("Updating standings from RFFM.");

        round = await getCurrentRound();
        data = await getStandings(round);

        saveCache(data, round);
    }

    const team = getTeam(data);
    const crest = getTeamCrest();

    widget = createWidget(
        team,
        crest,
        round
    );

} catch (error) {
    console.log("Update failed:", error);

    const oldCache = readOldCache();

    if (oldCache && oldCache.data) {
        try {
            const team = getTeam(oldCache.data);
            const crest = getTeamCrest();

            widget = createWidget(
                team,
                crest,
                oldCache.round
            );

            console.log("Using older cached data.");

        } catch (cacheError) {
            widget = createErrorWidget(cacheError);
        }

    } else {
        widget = createErrorWidget(error);
    }
}

widget.refreshAfterDate = calculateRefreshDate();

if (!config.runsInWidget) {
    await widget.presentSmall();
}

Script.setWidget(widget);
Script.complete();