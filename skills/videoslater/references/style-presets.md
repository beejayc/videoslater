# VideoSlater Style Presets (16:9 Classroom & Desktop)

All four presets are built into `runtime/videoslater.css` via `data-preset="..."` and use 100% offline-safe font stacks.

## Preset Matrix

| Preset | Best Disciplines | Background | Accent Palette | Motion Personality |
| :--- | :--- | :--- | :--- | :--- |
| **`kurzgesagt-pop`** | General science, ecology, energy, tech, everyday phenomena | Deep cosmic navy `#0b1026` → `#18234d` | Coral `#ff5d8f`, Sun `#ffd166`, Mint `#38e4ae`, Sky `#4cc9f0` | Bouncy springs (`stiffness: 180, damping: 14`), soft radial glows, playful geometric icons |
| **`vox-editorial`** | Earth science, climate, history of science, data & statistics | Warm cream `#f6f1e7` → `#ebe3d3` | Crimson `#e63946`, Ochre `#f4a261`, Teal `#2a9d8f`, Slate `#264653` | Crisp editorial slides (`ease.outQuart`), serif headlines, thin leader-line callouts, tactile paper grain |
| **`chalk-cosmos`** | Physics, astronomy, relativity, quantum, math | Midnight slate `#070b14` → `#10182b` | Amber `#ffb703`, Cyan `#48cae4`, Coral `#ff6b6b`, Violet `#c77dff` | Smooth orbital glides (`ease.inOutCubic`), luminous vector strokes, starfields, subtle bloom |
| **`bio-atlas`** | Biology, neuroscience, medicine, chemistry, botany | Clean sage `#f1f7f4` → `#dfeee6` | Emerald `#1b998b`, Terracotta `#e76f51`, Forest `#2d6a4f`, Gold `#e9c46a` | Organic fluid eases (`stiffness: 120, damping: 18`), translucent layered cells, smooth SVG morphs |

## 16:9 Typography & Layout Rules
- **Stage:** Fixed `1920 × 1080`.
- **Safe area:** Keep all titles, badges, and callouts inside `110px` left/right and `72px` top/bottom. Reserve the bottom `140px` (`y > 940`) for optional burned-in captions.
- **Hierarchy:**
  - Beat headline: `56px–78px` bold (`--font-display`)
  - Key-term callout: `26px–32px` semibold (`--font-body`)
  - Diagram annotations / units: `22px–26px` (`--font-mono`) — never smaller than `20px` so students in the back row of a classroom can read it effortlessly.
- **Visual breathing room:** Keep at least 30% negative space so the animated mechanism is the unmistakable hero.
