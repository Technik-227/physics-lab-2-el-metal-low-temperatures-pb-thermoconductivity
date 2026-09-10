# Lab №6: Moment of Inertia — Flywheel 3D Simulation

An interactive, web-based 3D physics simulation designed for students and educators to study the rotational dynamics of a rigid body (flywheel) and experimentally determine its moment of inertia.

Developed for the **Physics Department at V. N. Karazin Kharkiv National University**.

---

## Overview

This laboratory application provides a realistic 3D viewport of a rotational apparatus where a mass unravels from a fixed shaft, driving a flywheel to spin. It serves as a digital twin for traditional mechanics laboratory experiments, allowing students to change parameters, measure falling times via a built-in virtual digital stopwatch, record datasets, and compute kinetic properties.

### Key Features
* **Interactive 3D Environment:** Powered by React Three Fiber (Three.js), supporting orbiting, zooming, and dynamic component highlighting (Flywheel, Shaft, Frame, Weight).
* **Realistic Physical Simulation:** Models gravitational acceleration, string unwinding, and kinetic dissipation effects (bouncing/string rewinding).
* **Integrated Measurement Tools:** Features a digital stopwatch simulation (`DALROGER YS-805C`) to record fallback times over multi-run trials and automatically calculate averages.
* **Bilingual UI:** Native support for English and Ukrainian languages (`EN` / `UA`).
* **Clean Tech Stack:** Built using React, `@react-three/fiber`, and `@react-three/drei`.

---

## Theoretical Setup & Constants

The simulation relies on rigid body rotational dynamics. A mass $m$ falls from a pre-determined height $h$, providing a torque to a shaft of radius $r$, which rotates the integrated flywheel. 

Based on the default system configuration (`constants.js`):
* **Acceleration of Gravity ($g$):** $9.81 \, \text{m/s}^2$
* **Fixed Shaft Radius ($r$):** $0.02 \, \text{m}$ ($2 \times 10^{-2} \, \text{m}$)
* **Drop Height ($h$):** $0.865 \, \text{m}$ (Rendered value: $1.25 \, \text{m}$)
* **Configurable Masses ($m$):** 0.2 kg, 0.3 kg, and 0.5 kg variants with custom geometric parameters.

Students can track the time $t$ it takes for the mass to descend and utilize these values to calculate the experimental experimental moment of inertia ($I$).

---

## Getting Started

### Prerequisites
Make sure you have Node.js (v16+) and npm installed on your system.

### Installation
1. Clone the repository to your local machine:
   ```bash
   git clone [https://github.com/your-username/flywheel-moment-of-inertia.git](https://github.com/your-username/flywheel-moment-of-inertia.git)
   cd flywheel-moment-of-inertia