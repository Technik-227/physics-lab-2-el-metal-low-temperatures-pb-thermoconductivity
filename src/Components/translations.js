export const TRANSLATIONS = {
  en: {
    labNumber: "SdH LAB", // TODO: set the actual lab number once assigned
    appTitle: "Shubnikov–de Haas Effect in Bismuth",
    appSubtitle: "3D Cryostat & Solenoid · Drag to orbit · Scroll to zoom",

    statusIdle: "IDLE",
    statusRamping: "RAMPING",
    statusMeasuring: "MEASURING",
    statusQuench: "QUENCH",

    btnSettings: "⚙ Settings",
    labelLanguage: "Language",

    secCryostat: "Cryostat",
    labelTemperature: "Temperature",
    temp42: "4.2 K (liquid He)",
    temp21: "2.1 K (pumped He)",

    secSweep: "Field Sweep",
    labelSweepMode: "Mode",
    modeContinuous: "Auto sweep",
    modeDiscrete: "Discrete step",
    labelRampRate: "Ramp rate",
    labelFieldStep: "Field step ΔH",

    btnStartSweep: "Start sweep",
    btnRunStep: "Run discrete step",
    btnReset: "Reset",
    btnClearQuench: "Acknowledge & reset",

    secLive: "Live Readout",
    liveField: "H (kOe)",
    liveCurrent: "I_sol (A)",
    liveUx: "Ux (mV)",
    liveRho: "ρ/ρ0",
    liveTime: "t (s)",

    btnRecordPoint: "Record point",

    secMeasurements: "Measurements",
    noResultsSidebar: "Sweep the field and tap Record point to log ρ(H) values for the FFT analysis.",
    colId: "#",
    colField: "H (kOe)",
    colInvField: "1/H (kOe⁻¹)",
    colRho: "ρ/ρ0",
    btnClear: "Clear",

    quenchWarningTitle: "Quench warning",
    quenchWarningBody:
      "Solenoid current changed too fast or the circuit was broken. The shunt has discharged the field. Re-energizing is locked out for a few minutes.",

    noResults: "No results yet.",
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
    btnTerms: "Terms of Service",
  },

  uk: {
    labNumber: "Лабораторна робота — ефект Шубнікова-де Гааза", // TODO: вкажіть номер роботи
    appTitle: "Ефект Шубнікова–де Гааза у вісмуті",
    appSubtitle: "3D-кріостат і соленоїд · Перетягніть для огляду · Прокрутіть для масштабу",

    statusIdle: "ОЧІКУВАННЯ",
    statusRamping: "НАРОЩУВАННЯ ПОЛЯ",
    statusMeasuring: "ВИМІРЮВАННЯ",
    statusQuench: "ЗРИВ НАДПРОВІДНОСТІ",

    btnSettings: "⚙ Налаштування",
    labelLanguage: "Мова",

    secCryostat: "Кріостат",
    labelTemperature: "Температура",
    temp42: "4.2 К (рідкий гелій)",
    temp21: "2.1 К (відкачаний гелій)",

    secSweep: "Розгортка поля",
    labelSweepMode: "Режим",
    modeContinuous: "Автоматична розгортка",
    modeDiscrete: "Дискретний крок",
    labelRampRate: "Швидкість наростання",
    labelFieldStep: "Крок поля ΔH",

    btnStartSweep: "Почати розгортку",
    btnRunStep: "Виконати крок",
    btnReset: "Скинути",
    btnClearQuench: "Підтвердити та скинути",

    secLive: "Поточні дані",
    liveField: "H (кЕ)",
    liveCurrent: "I_сол (А)",
    liveUx: "Ux (мВ)",
    liveRho: "ρ/ρ0",
    liveTime: "t (с)",

    btnRecordPoint: "Записати точку",

    secMeasurements: "Вимірювання",
    noResultsSidebar: "Проведіть розгортку поля і натисніть «Записати точку», щоб зберегти значення ρ(H) для FFT-аналізу.",
    colId: "#",
    colField: "H (кЕ)",
    colInvField: "1/H (кЕ⁻¹)",
    colRho: "ρ/ρ0",
    btnClear: "Очистити",

    quenchWarningTitle: "Зрив надпровідності",
    quenchWarningBody:
      "Струм соленоїда змінювався надто швидко, або коло було розірване. Шунт розрядив поле. Повторне увімкнення заблоковано на кілька хвилин.",

    noResults: "Поки немає результатів.",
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
    btnTerms: "Умови використання",
  },
};

export function t(dict, key, vars) {
  let str = dict?.[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(`{${k}}`, v);
    }
  }
  return str;
}