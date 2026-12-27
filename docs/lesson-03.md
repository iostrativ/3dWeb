# Lesson 03 — Make it look right (done 2026-12-13)

## What Prompt 03 asked, step by step

1. **Materials from pixels, not guesses** — read the refs/ photos through a
   canvas in Chrome (throwaway script, nothing installed):
   - main.jpg 15×15 grid: green enamel range #738377…#a0afa8, brass
     highlight #d9cdb8/#e6d7b3, cream rim #dad6ce, bg #ffffff
   - brass.jpg points: dome lit #778f82, sleeve #77633e (shadow side),
     inside-shadow #b1aa8e, bg grey #d9dce1
   - checked against the white/grey parts of the same photos.
   Real metalness/roughness per the course rules: painted metal 0.3/0.4
   (enamel, cream inside), polished metal 1/0.2 (brass), rubber 0/0.9
   (cord). Reflections: scene.environment from RoomEnvironment through
   PMREMGenerator.
2. **Light** — subject.js exports `look = { time: 'studio' }` (the official
   photos are studio shots). scene.js keeps one preset per time
   (studio/day/golden/night, the course's values) and applies the asked
   one; r160 has no scene.environmentIntensity so envMapIntensity is set
   on every material.
3. **Context** — subject.js exports `context(scene, subject)`: seamless
   studio backdrop (floor plane + quarter cove + back wall, thin surfaces,
   DoubleSide), floor at y = 0, the 4 km ground moved to y = −0.1,
   backdrop envMapIntensity 0.3 so it doesn't wash out the shadow.
4. **Main shot** — `shots.hero` from the angle of refs/roedflik_main.jpg:
   lamp from the side, shade to the left, camera slightly above the base.
   The subject is turned 180° so the shade faces −x for that camera.
   The page opens on the hero shot.
5. **Critic** — hero screenshots with the course's Chrome headless command
   (`--headless=new --window-size=1600,900 --virtual-time-budget=10000
   --screenshot=…`), scored against the ref, lowest score fixed each
   round. Four rows of scores are in subject.md. Last (32) > first (27).

## Decisions
- **studio** preset chosen (refs are studio photos).
- Green albedo ended at #697c70, a bit deeper than the raw photo read:
  rendered pixels under our studio light are not the photo's pixels, the
  critic compares looks, and the ref reads darker on screen. Hue and
  detail match; brightness stays a touch lighter than the ref because the
  course's studio preset has more fill than the photo's lighting.
- Plate/toggle sides swapped after round 1: the root's 180° turn had put
  the plate facing the camera.
- Backdrop widened to 10 m after round 1 showed its edges in frame.