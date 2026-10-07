export const TRANSLATIONS = {
  en: {
    labNumber: "LAB 05",
    appTitle: "Thermal Conductivity of Lead in the Superconducting State",
    appSubtitle: "3D Cryostat · Drag to orbit · Scroll to zoom",

    statusIdle: "READY",
    statusManual: "MANUAL",
    statusSweeping: "SWEEPING",

    connOpen: "LIVE",
    connConnecting: "CONNECTING…",
    connClosed: "DISCONNECTED",

    secCryostat: "Cryostat",
    secHeaters: "Heaters",
    secField: "Applied Field",
    secLive: "Live Readout",
    secReadouts: "Instrument Readouts",
    secMeasurements: "Measurements",
    secChart: "λ(T): Superconducting vs. Normal State",

    labelBaseTemp: "Target temperature",
    labelGradientHeater: "Gradient heater",
    labelBreakawayHeater: "Breakaway heater",
    labelLanguage: "Language",
    labelSolenoidCurrent: "Solenoid current (field)",

    btnStartSweep: "Start 2→10 K sweep",
    btnStop: "Stop",
    btnReset: "Reset",
    btnRecordPoint: "Record point",
    btnClear: "Clear",

    liveTemp: "T (K)",
    liveTarget: "T target (K)",
    liveField: "H (Oe)",
    liveCriticalField: "Hc(T) (Oe)",
    liveState: "State",
    liveDeltaT: "ΔT (K)",
    liveLambda: "λ(T) (W/m·K)",
    liveTime: "t (s)",

    stateSC: "Superconducting",
    stateN: "Normal",

    readoutV727: "V7-27 — heater / RN1",
    readoutV734: "V7-34 — thermometer / RN2",
    readoutV238: "V2-38 — thermocouple ΔT",
    readoutThermCurrent: "Thermometer current",

    colId: "#",
    colTemp: "T (K)",
    colPower: "P (mW)",
    colDeltaT: "ΔT (K)",
    colLambda: "λ(T) (W/m·K)",
    colState: "State",
    noResultsSidebar: "Set the target temperature, switch on the gradient heater, and run a sweep (or tap Record point) to log λ(T) rows.",

    chartLegendSC: "Superconducting (model)",
    chartLegendN: "Normal (model)",
    chartLegendPointsSC: "Recorded — SC",
    chartLegendPointsN: "Recorded — N",

    btnSettings: "⚙ Settings",
    btnAbout: "ℹ About Us",
    aboutTitle: "About the Project",
    aboutDeveloperRole: "Developer & Lead Author",
    aboutDeveloperDesc:
      "Andrii Korniienko — Bachelor's Student, Department of Physics, V. N. Karazin Kharkiv National University.",
    aboutSupervisorRole: "Scientific Supervisor & Co-Developer",
    aboutSupervisorDesc:
      "Valeria Greis - Candidate of Technical Sciences (Ph.D.). Responsible for physics consultations, core logic verification, code review, and author of original laboratory manuals.",
    aboutYear: "Year of Development",
    aboutContact: "Contact",
    btnTerms: "Terms of Service"
  },

  uk: {
    labNumber: "ЛАБ. 05",
    appTitle: "Теплопровідність свинцю у надпровідному стані",
    appSubtitle: "3D-кріостат · Перетягніть для огляду · Прокрутіть для масштабу",

    statusIdle: "ОЧІКУВАННЯ",
    statusManual: "РУЧНИЙ РЕЖИМ",
    statusSweeping: "РОЗГОРТКА",

    connOpen: "ПІДКЛЮЧЕНО",
    connConnecting: "ПІДКЛЮЧЕННЯ…",
    connClosed: "НЕМАЄ З'ЄДНАННЯ",

    secCryostat: "Кріостат",
    secHeaters: "Нагрівачі",
    secField: "Магнітне поле",
    secLive: "Поточні дані",
    secReadouts: "Показники приладів",
    secMeasurements: "Вимірювання",
    secChart: "λ(T): надпровідний і нормальний стан",

    labelBaseTemp: "Цільова температура",
    labelGradientHeater: "Нагрівач градієнта",
    labelBreakawayHeater: "Нагрівач відриву",
    labelLanguage: "Мова",
    labelSolenoidCurrent: "Струм соленоїда (поле)",

    btnStartSweep: "Розгортка 2→10 К",
    btnStop: "Зупинити",
    btnReset: "Скинути",
    btnRecordPoint: "Записати точку",
    btnClear: "Очистити",

    liveTemp: "T (К)",
    liveTarget: "T ціль (К)",
    liveField: "H (Е)",
    liveCriticalField: "Hc(T) (Е)",
    liveState: "Стан",
    liveDeltaT: "ΔT (К)",
    liveLambda: "λ(T) (Вт/м·К)",
    liveTime: "t (с)",

    stateSC: "Надпровідний",
    stateN: "Нормальний",

    readoutV727: "В7-27 — нагрівач / RN1",
    readoutV734: "В7-34 — термометр / RN2",
    readoutV238: "В2-38 — термопара ΔT",
    readoutThermCurrent: "Струм термометра",

    colId: "#",
    colTemp: "T (К)",
    colPower: "P (мВт)",
    colDeltaT: "ΔT (К)",
    colLambda: "λ(T) (Вт/м·К)",
    colState: "Стан",
    noResultsSidebar: "Встановіть цільову температуру, увімкніть нагрівач градієнта і запустіть розгортку (або натисніть «Записати точку»), щоб зберегти значення λ(T).",

    chartLegendSC: "Надпровідний (модель)",
    chartLegendN: "Нормальний (модель)",
    chartLegendPointsSC: "Записано — СП",
    chartLegendPointsN: "Записано — Н",

    btnSettings: "⚙ Налаштування",
    btnAbout: "ℹ Про нас",
    aboutTitle: "Про проєкт",
    aboutDeveloperRole: "Розробник та головний автор",
    aboutDeveloperDesc:
      "Корнієнко Андрій Андрійович — здобувач освіти бакалаврського рівня фізичного факультету Харківського національного університету імені В. Н. Каразіна.",
    aboutSupervisorRole: "Науковий керівник та співрозробник",
    aboutSupervisorDesc:
      "Валерія Юріївна Гресь — кандидат технічних наук, доцент. Відповідальна за фізичні консультації, перевірку логіки, рев'ю коду та автор оригінальних лабораторних робіт.",
    aboutYear: "Рік розробки",
    aboutContact: "Контакти",
    btnTerms: "Умови використання"
  },
};