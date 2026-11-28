
# RFFM Football Widgets ⚽

<p align="center">
  <strong>iOS widgets to follow football teams in RFFM competitions.</strong>
</p>

<p align="center">
  Built with <strong>JavaScript</strong> and <strong>Scriptable</strong>.
</p>

---

## 📌 About the Project

RFFM Football Widgets is a personal project that provides iOS widgets to follow football teams competing in the **Real Federación de Fútbol de Madrid (RFFM)**.

The project retrieves information from the RFFM website and displays it directly on the iPhone home screen through Scriptable.

It currently includes two widgets:


## ⚽ Widgets

### 1. Standings Widget

Displays the team's current position in the league table.

<table>
  <tr>
    <td width="55%" valign="middle">
      <strong>Features</strong>
      <ul>
        <li>League position</li>
        <li>Points</li>
        <li>Matches played</li>
        <li>Wins, draws and losses</li>
        <li>Current matchday</li>
      </ul>
    </td>
    <td width="45%" align="center">
      <img src="standings-widget.jpeg" width="270" alt="Standings Widget">
    </td>
  </tr>
</table>

### 2. Fixtures & Results Widget

Displays the team's recent and upcoming matches.

<table>
  <tr>
    <td width="55%" valign="middle">
      <strong>Features</strong>
      <ul>
        <li>Matchday</li>
        <li>Home or away status</li>
        <li>Opponent</li>
        <li>Match date and time</li>
        <li>Match results</li>
        <li>Goal scorers, when available</li>
      </ul>
    </td>
    <td width="45%" align="center">
      <img src="fixtures-widget.jpeg" width="450" alt="Fixtures & Results Widget">
    </td>
  </tr>
</table>

---

## 🛠️ Technologies

- **JavaScript** – Widget logic and data processing.
- **Scriptable** – iOS widget creation and execution.
- **RFFM Website** – Source of competition, standings and match information.
- **JSON** – Data handling and local caching.

---

## 📁 Project Structure

```text
rffm-widget/
├── README.md
├── widgets/
│   ├── standings-widget.js
│   └── fixtures-widget.js
└── .gitignore
```

---

## ⚙️ Configuration

Before running a widget, configure the team and competition information in the `CONFIG` object at the beginning of the corresponding JavaScript file.

The configuration includes:

- Season ID
- Competition ID
- Group ID
- Team ID
- Team name
- Short team name
- Category

Replace the example placeholders with the appropriate values for your team.

Each widget maintains its own local cache to reduce unnecessary requests and improve performance.

---

## 📱 Installation

1. Install [Scriptable](https://scriptable.app/) on your iPhone.
2. Download or copy the desired JavaScript file from the `widgets/` folder.
3. Open Scriptable and create a new script.
4. Paste the code into the script.
5. Configure the team and competition information.
6. Run the script to preview the widget.
7. Add a Scriptable widget to your iPhone home screen and select the corresponding script.

---

## 🔒 Notes

- This project is an independent personal project and is not officially affiliated with RFFM.
- Competition and match information is retrieved from the RFFM website.
- Team-specific configuration values are provided by each user.
- Widget information depends on the availability and accuracy of the source data.

---

## 👩‍💻 Author

Developed as a personal project to explore iOS widgets, JavaScript and data integration.
