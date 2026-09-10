# Architecture
```mermaid
%%{init: { 
  'theme': 'base', 
  'themeVariables': { 
    'background': '#ffffff',
    'primaryColor': '#ffffff',
    'clusterBkg': '#fffde7',
    'clusterBorder': '#fbc02d',
    'lineColor': '#111111',
    'mainBkg': '#ffffff',
    'nodeBorder': '#111111',
    'textModifier': '#111111'
  } 
}}%%
classDiagram

    namespace PresentationLayer {
        class FlywheelLab3D {
            +String lang
            +Object L
            +toggleLang() void
            +render() JSX
        }
        class Sidebar {
            +Object L
            +Float mass
            +Float height
            +Float radius
            +Array results
            +render() JSX
        }
        class Stopwatch {
            +Float swTime
            +Boolean isSwRunning
            +onToggleSw() void
            +onResetSw() void
            +render() JSX
        }
    }

    namespace StateManagement {
        class useSimulation {
            +Float mass
            +Float time
            +Boolean isRunning
            +Float fallen
            +Float spin
            +Boolean spinning
            +Array results
            +Float swTime
            +Boolean isSwRunning
            +start() void
            +stop() void
            +reset() void
            +record() void
            +clearResults() void
            +toggleSw() void
            +resetSw() void
        }
    }

    namespace GraphicsEngine3D {
        class Scene3D {
            +Number massKey
            +Object activeWeight
            +render() JSX
        }
        class Components3D {
            +Flywheel(spin, spinning) JSX
            +Shaft(spin) JSX
            +SupportFrame() JSX
            +Weight(massKey) JSX
            +Rope(from, to) JSX
        }
    }

    namespace DataAndConfiguration {
        class Constants {
            +Float G
            +Float I_FIXED
            +Object WEIGHT_CONFIGS
            +Float SHAFT_HEIGHT
        }
        class Translations {
            +Object en
            +Object uk
        }
    }

    %% Relationships and Dependencies
    FlywheelLab3D ..> useSimulation : ініціалізує та використовує стан
    FlywheelLab3D *-- Sidebar : компонує (renders)
    FlywheelLab3D *-- Scene3D : компонує у Canvas
    
    Sidebar *-- Stopwatch : містить
    Scene3D *-- Components3D : візуалізує елементи
    
    useSimulation ..> Constants : використовує фізичні константи
    FlywheelLab3D ..> Translations : локалізує інтерфейс через
    Components3D ..> Constants : бере габарити з
```