# Ales Skills

[AlesSystems/Skills](https://github.com/AlesSystems/Skills) is the home for our reusable skills and the [local recording viewer](widget/README.md) for scroll-driven 3D websites.

## Available skills

| Skill | Purpose |
| --- | --- |
| [landing-page-art-direction](skills/landing-page-art-direction/SKILL.md) | Turn project context and reference ideas into one original design brief and desktop/mobile wireframes, before implementation. |
| [raspberry-pi](skills/raspberry-pi/SKILL.md) | Record the Pi board, OS, pin numbering, voltage, and wiring before any hardware step. |
| [embedded-c](skills/embedded-c/SKILL.md) | Write the Pi program in C, with checked errors and the warning flags in the skill. |
| [datasheet-research](skills/datasheet-research/SKILL.md) | Fill a part record from the manufacturer datasheet, or leave the field unknown. |
| [gpio-safety-review](skills/gpio-safety-review/SKILL.md) | Block wiring and GPIO execution while voltage, current, or idle state is unknown. |
| [hardware-debug](skills/hardware-debug/SKILL.md) | Diagnose a Pi failure in layers before changing code. |
| [hardware-test-report](skills/hardware-test-report/SKILL.md) | Issue one physical test and require a structured result from the person with the board. |
| [software-idea-discovery](skills/software-idea-discovery/SKILL.md) | Interview the developer, research their preferred market, identify underserved needs, and assess differentiated software opportunities with future scenarios and validation experiments. |
| [product-demo-js](skills/product-demo-js/SKILL.md) | Create editable Remotion product demos with JavaScript, real screenshots, licensed music, and rendered-media checks. |
| [3d-ui-design](skills/3d-ui-design/SKILL.md) | Design, implement, and critique interactive 3D web interfaces, including model sourcing, scene integration, accessibility, and browser verification. |

The hardware skills do not assume a Pi model, a pin map, or a GPIO library. I2C, SPI, UART, deploy, and hardware-in-the-loop skills stay out until a hardware record names the board and the parts.

External skill collections and their adapters belong in separate sources. The [owned-library acceptance record](docs/validation/owned-skills-only.md) documents the skill library cleanup.

The [Frame product demo example](examples/product-demo-js/README.md) provides an editable Remotion walkthrough, local screenshot captures, a pinned dependency lockfile, and rendered-media checks. Obtain the documented music track from its official provider before rendering; raw music and generated output are excluded from Git.

## Infrastructure analysis widget

The [Journey Viewer](widget/README.md) compares recorded visits to 3D Room, ATMOS and Igloo. Inspect the captured frames, check a return against a visibility rule and export a complete offline report. For optional Astra 6.3 interpretation, preview a separate selection and transfer it manually. See the [Milestone 2 checks](docs/validation/journey-m2.md) and [roadmap](https://github.com/AlesSystems/Skills/issues/16).

To plan a new journey, use [3d-ui-design](skills/3d-ui-design/SKILL.md) with a brief describing how scrolling should move the camera or change the environment. The skill works independently of the viewer. Compare the [Tide Court direction draft](docs/examples/tide-court/direction.md) with the smaller [Studio Return example](docs/examples/studio-return/direction.md) and its optional checklist.

## Use

Point your agent at the skill's `SKILL.md`, or invoke its name after making it available in your agent's skill environment. Keep native Codex entries as symlinks to this checkout. Restart Codex after changing those entries.

No external skill submodules or generated adapter bundles are required. For updates, inspect the checkout, fast-forward safely, and validate the affected owned skills.

Example request:

> Use landing-page-art-direction to plan the Esmer Market homepage only. The main goal is store visits. Keep the shared header, footer, and other pages unchanged. Inspect the existing project and use these reference websites for ideas, not copying: [add links]. Ask up to three questions, one at a time, only for missing decisions. Finish with a brief and simple desktop/mobile wireframes; do not implement yet.

Keep each project’s brand choices, reference collection, and resulting brief in that project. This repository contains the reusable method. The landing-page-art-direction skill requires no other skills or specific browser provider; it records limitations when references cannot be inspected.

Adding a skill here does not install it into an agent runtime. Keep unrelated library and plugin sources separate. They are not the default home for new owned skills.
