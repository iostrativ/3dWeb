# Course text: 3D AI Mastery (Omnya Lab)
# Extracted verbatim from docs/3d-ai-mastery.pdf (52 pages) with pypdf on 2026-12-13.
# Page markers kept. This file is the source for every lesson prompt.

===== PAGE 1 =====


===== PAGE 2 =====
START HERE
EVERYTHING
IN THIS COURSE
This course teaches you to build any 3D with Claude, a building,
an interior, a product, a vehicle or a whole place, from an empty
folder to real photos, real clips and a page people can play with.
Every example comes from something we really built: a stadium
where you pick your seat (its reel got 2,483,966 views on our
Instagram), a tower where you choose your ï¬‚oor, a plane, a ship
and a neighbourhood of villas.
A TOWER

===== PAGE 3 =====
AN INTERIOR
WHAT YOU NEED
WHAT IT COSTS
HOW A LESSON WORKS
Every lesson has a prompt you paste into Claude Code, with your
subject in the [brackets], a check with three things to see before you
move on, what to ask Claude if it breaks, and often the trick, one thing
we learned by getting it wrong ï¬rst.
THE LESSONS
Â· Start here
PART 1 Â· BUILD ANY 3D IN CODE
Claude Code with a paid Claude plan: Claude writes every line of
code from the prompts
Chrome, Python 3 and Node 22 or newer (all free) to open and
check the page on your computer, and ffmpeg (free) to record and
join videos
From Lesson 07, a Higgsï¬eld account for Seedream 5.5 (the photos)
and Kling 4.0 video edit (the clips)
Lessons 01 to 06: 0 credits, it is all code on your computer
A photo on Seedream 5.5 at 2K: 3.5 credits
A clip on Kling 4.0 video edit at 1080p: 13.5 credits for 3 seconds and
18 for 4 seconds, what we paid on 20 November

===== PAGE 4 =====
01 The empty scene
02 Your subject in real measures
03 Make it look right
04 Cameras and the ï¬‚ight
05 The choice
06 The auto tour and the video
PART 2 Â· MAKE IT REAL
07 From the 3D to real photos
08 The clips
09 The real page and the reel
PART 3 Â· WHAT EACH BUILD TAUGHT US
10 Buildings and towers
11 Interiors
12 Vehicles
13 Places: stadiums and neighbourhoods
14 The checklist before you post
Â· What's next
Keep the lessons in order: every one builds on the page you made
in the one before.
PROMPT 00 Â· CLAUDE CODE Â· THE FAST WAY
I bought the course "3D AI Mastery" by Omnya Lab and the PDF is in 
this folder. Read Start here and Lessons 01 to 06 before you do 
anything.
I want to build [your subject]. Build it one lesson at a time: use 
the prompt of each lesson as it is, putting my subject in the 
brackets, run the checks of that lesson, show me the result in the 
browser and wait for my OK before the next lesson. If something isn't 
in the PDF, choose the simplest option and tell me what you chose 
instead of stopping to ask.

===== PAGE 5 =====
PART 1
BUILD ANY 3D
IN CODE
From an empty folder to your subject in real measures, looking
right, with cameras, a choice people can make and a tour that
plays by itself. Lessons 01 to 06 are all code and cost nothing.

===== PAGE 6 =====
LESSON 01
THE EMPTY
SCENE
CLAUDE CODE 0 CREDITS
One page, one library pinned to one version and a small local
server: that is all the 3D needs, and it is what lets every shot,
every frame and every video later come out of the same scene.
The 1 m cube is there to give you the scale and the shadow
before your subject arrives.
PROMPT 01 Â· CLAUDE CODE Â· PASTE IT AS IT IS
Make a new folder called my-3d (or any name you like) and build a 3D 
page in it with three.js. Use three files only, index.html, scene.js 
and style.css, with no npm and no build step. In index.html load 
three.js 0.160.0 from jsDelivr with an import map for "three" 
(https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js) 
and "three/addons/" 
(https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/), both 
pinned to that exact version, put the import map before the script, 
load scene.js as a module, and add <link rel="icon" href="data:,"> so 
the browser does not ask for a favicon.
Work in real metres everywhere, 1 unit = 1 metre. Make a full-screen 
scene with a soft blue sky colour and fog that fades the ground into 
the sky, a flat ground 4 km wide, a sun (DirectionalLight) with soft 
shadows (PCFSoftShadowMap) and a HemisphereLight for the sky and the 
ground, ACES tone mapping and sRGB output. Put a 1 m test cube in the 
middle so I can see the scale and its shadow. Add OrbitControls with 
damping, and never let the camera go under the ground: after every 
controls.update() clamp the camera height to at least 0.3 m, and do 
not use maxPolarAngle, because it moves every shot that looks 
upwards.
Print "scene ready" in the console after the first frame. Then start 
a local server in the folder with python3 -m http.server 8000.
You can't see my browser, so also write check.mjs, a Node 22 or newer 
script with no npm: it starts Google Chrome headless with its own --
user-data-dir in a temporary folder and --remote-debugging-port=0, 
reads the real port from the file DevToolsActivePort in that folder, 
opens the address it gets (default http://localhost:8000), and 
through the DevTools protocol prints every console message and every 
page error for 5 seconds, then closes Chrome. Run node check.mjs and 
tell me what it prints. We'll run it again after every lesson.

===== PAGE 7 =====
OUR TEST OF LESSON 01: SKY, GROUND, THE 1 M CUBE AND ITS SHADOW
CHECK BEFORE LESSON 02
IF IT BREAKS
CODE Â· THE IMPORT MAP EVERY LESSON STANDS ON
<script type="importmap">
{ "imports": {
    "three": 
"https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
    "three/addons/": 
"https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/" } }
</script>
<script type="module" src="scene.js"></script>
http://localhost:8000 opens on a blue sky, a grey ground and a
white cube with its shadow
node check.mjs prints scene ready and no errors
Dragging turns around the cube and the camera never goes
under the ground
Black page and Â«Failed to resolve module speciï¬er threeÂ»: the
import map is missing, comes after the script, or the two addresses
point to different versions. Ask Claude to check the import map
against Prompt 01.
One red line Â«favicon.ico 404Â»: harmless, but it hides the real errors.
Ask for <link rel="icon" href="data:,">.
The page opened by double click shows nothing: modules need
the server. Always open it through http://localhost:8000.

===== PAGE 8 =====
The ï¬les that run the page never know what your subject is:
everything about it lives in subject.js, so your next subject is a new
subject.js and nothing else.
YOUR FOLDER AT THE END OF PART 1
my-3d/
  index.html style.css scene.js   L01
  subject.md                      L02
  subject.js                      L02-05
  flight.js                       L04
  choice.js                       L05
  tour.js  record.mjs             L06

===== PAGE 9 =====
LESSON 02
YOUR SUBJECT
IN REAL MEASURES
CLAUDE CODE 0 CREDITS
A 3D looks fake the moment one proportion is wrong, so before
any shape Claude ï¬nds the real measures and writes where each
one comes from. Then it builds your subject in its own ï¬le, in
metres, split into named parts, which are what people will
choose in Lesson 05, with everything that repeats drawn once as
instances.
PROMPT 02A Â· CLAUDE CODE Â· THE RESEARCH
My subject is [what it is, as precisely as you can: its real name, 
model or place, e.g. "the Anglepoise Original 1227 desk lamp" or "a 
70,000-seat football stadium"]. Search the web for its real 
measurements: overall width, height and depth, and the size of [its 
main parts, or write: every main part]. Write them in a file 
subject.md as a table with three columns: the measure, the value in 
metres or centimetres, and the source (the link). Every number needs 
its source. When you cannot find one, estimate it from photos or from 
the standards of that kind of object, write ESTIMATE next to it and 
say how you estimated it. If you cannot search the web, estimate 
everything, mark it all ESTIMATE and tell me. For a vehicle write the 
width with and without mirrors. Add the colours and materials you see 
in the official photos, and if you can download them, save 2 to 4 
reference photos in a folder refs/. Do not build anything yet.

===== PAGE 10 =====
A PRODUCT: OUR TEST LAMP, 0.48 X 0.38 X 0.15 M
PROMPT 02B Â· CLAUDE CODE Â· THE SUBJECT
Now build [my subject] in 3D from subject.md, in its own file 
subject.js that scene.js imports, in real metres. subject.js exports 
info = { name } and a function buildSubject() that returns { root, 
parts }: root is a THREE.Group standing on the ground (its lowest 
point at y = 0, centred on x = 0 and z = 0), and parts is an object 
of named THREE.Groups, one for every main part, so later I can light 
up and choose each part by its name. Use simple shapes (BoxGeometry, 
CylinderGeometry, LatheGeometry for round profiles, ExtrudeGeometry 
for flat outlines, TubeGeometry along a path for bent tubes, pipes 
and rails) and MeshStandardMaterial in the right colours. Everything 
that repeats (seats, windows, steps, trees, wheels, spokes, slats, 
springs) is ONE InstancedMesh per kind, never one mesh per copy. If 
the subject is big you may split it into more files that subject.js 
imports. Every mesh casts and receives shadows.
In scene.js remove the test cube, add the subject, and frame it: 
measure its bounding box, move the camera back on a three-quarter 
view from about 30 degrees above until the whole subject fits, set 
the camera's near and far from that distance, and fit the sun's 
shadow box around the subject. Print "subject ready: [name], W x H x 
D m" with the size of the bounding box in metres (W along x, H along 
y, D along z; put the length of the subject on x). Also print the 
size of every part. Compare all those numbers with subject.md, tell 
me any that is more than 10% off, and fix it.

===== PAGE 11 =====
A PLACE: OUR TEST STADIUM, 70,035 SEATS
The stadium does the same with 70,035 seats: one InstancedMesh, and
next to it one list that remembers the stand, block, row and number of
every seat. Drawing them one by one would stop any browser.
CODE Â· FIFTY-FOUR SPRING COILS, ONE OBJECT
const coils = new THREE.InstancedMesh(new THREE.TorusGeometry(0.006, 
0.0012, 6, 16), chrome, 54);
let k = 0;
for (const [x, z] of [[-0.012, -0.022], [0.012, -0.022], [0, 0.022]])      
// 3 springs
  for (let c = 0; c < 18; c++) {                                            
// 18 coils each
    m.compose(new THREE.Vector3(x, 0.03 + c * 0.005, z), q, one);
    coils.setMatrixAt(k++, m);
  }
CODE Â· THE CAMERA FRAMES ANY SUBJECT, FROM 15 CM TO 250 M
const box = new THREE.Box3().setFromObject(subject.root);
const size = box.getSize(new THREE.Vector3()), centre = 
box.getCenter(new THREE.Vector3());
const R = size.length() / 2, dist = R / 
Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.1;
camera.position.copy(centre).add(new THREE.Vector3(0.6, 0.67, 
1).normalize().multiplyScalar(dist));   // about 30 degrees above
camera.near = dist / 200; camera.far = dist * 50; 
camera.updateProjectionMatrix();

===== PAGE 12 =====
CHECK BEFORE LESSON 03
IF IT BREAKS
subject.md has a source or ESTIMATE on every line
node check.mjs prints subject ready with three numbers, and
they and the parts match subject.md within 10%
From the ï¬rst view you recognise your subject, with its shadow
on the ground
The numbers are ten or a thousand times off: a part was made in
centimetres or millimetres. Ask Claude to convert everything to
metres.
The box is much bigger than the subject: one part sits far away
because of a forgotten position or rotation. Ask Claude to log the box
of every part.
The box is a few percent too big: repeated pieces that are rotated
(leaves, slats) make the measured box grow. Ask Claude to measure
them unrotated.
Repeated things along a curve bunch up in some places and leave
gaps in others: they were spaced by angle. Ask Claude to walk along
the curve by real distance (this is what ï¬xed the rows of our
stadium).

===== PAGE 13 =====
LESSON 03
MAKE IT
LOOK RIGHT
CLAUDE CODE 0 CREDITS
Same shapes, real look: colours read from the reference photos,
materials with real roughness and metal, reï¬‚ections, the light of
one time of day and something real around your subject. Then
Claude looks at its own screenshot next to the reference and
scores it, because the only way to see what is wrong is to
compare.

===== PAGE 14 =====
PROMPT 03 Â· CLAUDE CODE
Now make [my subject] look right. If refs/ is empty, use the colours 
written in subject.md for steps 1, 4 and 5.
1. Materials: take the colours from the photos in refs/ by reading 
their pixels, not by guessing: read them with a canvas in Chrome 
(nothing to install), on the shadow side for dark materials, and 
check them against a white or grey part of the same photo. Give every 
material a real metalness and roughness: polished metal metalness 1 
and roughness 0.2, painted metal 0.3 and 0.4, plastic 0 and 0.5, 
leather 0 and 0.6, glass 0 and 0.05, rubber, fabric, wood and 
concrete 0 and 0.9. Add reflections with scene.environment from 
RoomEnvironment through a PMREMGenerator.
2. Light: in subject.js export look = { time } with 'studio', 'day', 
'golden' or 'night'. In scene.js keep one preset for each time (sky 
colour, ground colour, sun colour and strength, sun direction, 
ambient strength, reflection strength) and apply the one subject.js 
asks for; three.js 0.160 has no scene.environmentIntensity, so set 
the reflection strength as envMapIntensity on every material. For [my 
subject] use [studio | day | golden | night].
3. Context: in subject.js export context(scene, subject) and build 
what is around the subject: for a product a seamless studio backdrop 
where the floor curves up into a back wall (a plane, a quarter of an 
open cylinder and a plane, thin surfaces, not a solid), for a 
building or a place a street or a plaza and a park with trees, for a 
vehicle a road. The floor of the context is at y = 0, where the 
subject stands, and the 4 km ground of Lesson 01 moves down to y = 
-0.1 so it never shows through; any other flat thing (a plaza, a 
pitch, a rug, a desk) sits at least 10 cm above whatever is under it, 
while lines and markings (on a road, a pitch, a floor) are painted 
into the texture of their surface, not separate planes. Keep the 
reflections of a studio backdrop low (envMapIntensity 0.3), or it 
washes out the shadow.
4. The main shot: in subject.js export shots = { hero: { pos, target, 
fov } } from the same angle as the best photo in refs/, and open the 
page on it. If refs/ is empty, use the colours written in subject.md 
and an eye-level three-quarter view.
5. The critic: take a screenshot of the hero shot with Chrome 
headless, for example on a Mac "/Applications/Google 
Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-
dir=/tmp/chrome-shot --hide-scrollbars --window-size=1600,900 --
virtual-time-budget=10000 --screenshot=hero.png 
http://localhost:8000/ (on Windows or Linux use the path of Chrome on 
your system). Look at it next to the photos in refs/ (or, if refs/ is 
empty, against what subject.md says) and score it from 1 to 10 for 
shape, proportions, materials and light. Then three times: fix the 
lowest score, take a new screenshot and score again. Write all four 
rows of scores in subject.md.

===== PAGE 15 =====
STUDIO LIGHT AND A CURVED BACKDROP
NIGHT, FLOODLIGHTS AND A PARK

===== PAGE 16 =====
CHECK BEFORE LESSON 04
IF IT BREAKS
This 3D doesn't need to be beautiful, it needs to be right: the
right shapes, proportions and cameras. The real look comes in
Lesson 07, when every frame of it becomes a real photo.
CODE Â· ONE PRESET PER TIME OF DAY
const LOOKS = {
  studio: { sky: '#d9d6d0', ground: '#cfcac2', sun: '#fff4e6', sunI: 
2.0, hemi: 0.7, dir: [0.5, 1, 0.7], env: 1 },
  day:    { sky: '#b9cde0', ground: '#a8a59c', sun: '#fff2df', sunI: 
2.4, hemi: 0.45, dir: [0.6, 1, 0.4], env: 0.45 },
  golden: { sky: '#e8b98a', ground: '#8f7f66', sun: '#ffb46b', sunI: 
2.6, hemi: 0.5, dir: [1, 0.35, 0.3], env: 0.6 },
  night:  { sky: '#0b1530', ground: '#1f2a1a', sun: '#9fb6ff', sunI: 
0.5, hemi: 0.35, dir: [-0.5, 1, 0.3], env: 0.25 },
};
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new 
RoomEnvironment(renderer), 0.04).texture;
scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m 
=> (m.envMapIntensity = look.env)); });   // r160: no 
scene.environmentIntensity
The page opens on the hero shot, from the angle of your
reference photo
Metal parts show reï¬‚ections, matte parts do not shine
subject.md has four rows of scores, and the last one is higher
than the ï¬rst
The whole screen is one ï¬‚at colour: the camera is inside a solid. A
studio backdrop made by extruding a ï¬lled shape is a block, not a
wall (it happened to us). Ask for thin surfaces.
Big ï¬‚at things ï¬‚icker (a ï¬‚oor, a desk, a plaza, a pitch): two surfaces
at the same height. Ask Claude to lift the upper one by 10 cm.
Your subject disappears in the dark at night: night needs its own
lights (ï¬‚oodlights, lamps, lit windows). Ask Claude to add them on
the subject, not to raise the sun.
Daylight washes everything out: too much sky light and reï¬‚ection.
Ask for a lower ambient (hemi about 0.45) and envMapIntensity
about 0.45.
T H E  T R I C K

===== PAGE 17 =====
LESSON 04
CAMERAS AND
THE FLIGHT
CLAUDE CODE 0 CREDITS
Every view you'll need becomes a named shot, and the camera
moves between shots in one straight line that starts and stops
gently, because a camera that curves or turns is the ï¬rst thing
that looks cheap in a video. The same lesson adds two switches
for later: ?clean=1 hides the interface for clean frames, and ?rec=1
stops the real clock, so the page moves only when told to, one
1/24 of a second at a time.
PROMPT 04 Â· CLAUDE CODE
Add named shots and straight flights. In subject.js add to shots 3 to 
5 more cameras, each { pos, target, fov } in metres: [the views you 
want, e.g. close on the shade, the base from the front, from straight 
above].
In a new file flight.js make two things:
- a clock: in normal mode it follows real time; with ?rec=1 in the 
address it only moves when window.step(n) is called, and every step 
is exactly 1/24 of a second. clock.wait(ms) waits on this clock, 
never on setTimeout.
- a flight: flight.to(shot, seconds = 1.6) moves the camera position, 
the OrbitControls target and the lens from where they are to the shot 
in ONE straight line with smoothstep easing, x*x*(3-2x): no arcs, no 
turns, no overshoot. flight.landed() waits until the camera arrives.
A shot from straight above gets its camera moved 1 mm sideways, so 
the camera never flips. After a flight, OrbitControls go back to the 
on or off state they had before. In scene.js: ?shot=name opens on 
that shot, the keys 1, 2, 3... fly through the shots in order, 
window.fly('name') flies from the console, and ?clean=1 adds the 
class clean to the body and makes every title, button and cursor 
invisible (give all of them class="ui") with opacity: 0, never 
display: none, so the auto tour of Lesson 06 can still press them. 
The render loop becomes one frame() function: with ?rec=1 there is no 
animation loop, one frame is drawn at load and then window.step(n) 
draws n frames; otherwise renderer.setAnimationLoop runs it. Print 
the names of the shots in the console.

===== PAGE 18 =====
A SHOT CLOSE ON THE SHADE
A SHOT INSIDE THE STADIUM

===== PAGE 19 =====
CHECK BEFORE LESSON 05
IF IT BREAKS
CODE Â· ONE STRAIGHT MOVE, EASED AT BOTH ENDS
const smooth = x => x * x * (3 - 2 * x);
update() {
  const k = Math.min((clock.now() - f.start) / f.dur, 1), e = 
smooth(k);
  camera.position.lerpVectors(f.p0, f.p1, e);          // position in 
a straight line
  controls.target.lerpVectors(f.t0, f.t1, e);          // and the 
point it looks at
  camera.fov = f.f0 + (f.f1 - f.f0) * e; 
camera.updateProjectionMatrix();
}
window.step = (n = 1) => { for (let i = 0; i < n; i++) { clock.tick(1 
/ 24); frame(); } };
?shot=[a name] opens on that view, and the keys 1, 2, 3 ï¬‚y
between the shots without turning
With ?rec=1, typing ï¬‚y('[a name]'); step(20) in the console stops
the camera halfway (20 frames of a 1.6 s ï¬‚ight)
?clean=1 shows only the 3D
The camera jumps instead of ï¬‚ying, or shakes at the end:
OrbitControls is pulling against the ï¬‚ight. Ask Claude to move the
target together with the camera and call controls.update() after the
ï¬‚ight in the same frame.
The ï¬‚ight curves: the angles were interpolated instead of the
positions. Ask for a straight lerp of position and target.
A shot that looks upwards opens in the wrong place:
maxPolarAngle moved it. Ask Claude to remove it and clamp the
camera height instead.
With ?rec=1 the page stays empty: nothing is drawn until step() is
called. Ask for one frame at load.

===== PAGE 20 =====
LESSON 05
THE
CHOICE
CLAUDE CODE 0 CREDITS
People scroll past a 3D, but they stop when you give them
something to choose, so your subject becomes a choice: a seat, a
ï¬‚oor, a room, the colour of a car, the wood of a chair. subject.js
only describes what can be chosen, as a tree from the whole to
the single piece, and choice.js does the rest for any subject.
One of our reels on Instagram, a stadium where you pick your seat, got
2,483,966 views, and it was this gesture that stopped people.

===== PAGE 21 =====
PROMPT 05 Â· CLAUDE CODE
Now the choice: people choose [what they choose, e.g. their seat, 
their floor, the finish of each part] by pointing at the 3D.
In subject.js export choices(subject) that returns a tree: { name, 
currency, levels, start, items }. levels names each level, from the 
whole to the single piece [e.g. 'stand', 'block', 'seat', or 'part', 
'finish']; start is the shot to start from, it must show at least one 
taken item of the first level, and when there is a choice the page 
opens on it. Every item has name, details, price, taken (true when 
already taken or sold out), targets (the parts or meshes it lights 
up; for instances { mesh, ids: [instance numbers] }), an optional 
shot, and then either children (the next level, chosen in the 3D) or 
options (the last level, chosen in the card: each { name, swatch, 
price, taken, apply() }, where apply() changes the 3D, for example 
the colour of that part: choice.js copies the materials, so apply() 
walks the part and recolours the material each mesh has now). Prices 
and availability are sample data, seeded so they are the same on 
every load, with [about a third] of all items taken (counted like the 
choice ready line), at least one taken item on every level; for a 
product with only a few parts, make some finishes taken rather than 
whole parts.
In a new file choice.js, written only against that tree so it works 
for any subject:
- under the mouse the item of the current level lights up in orange 
#ff7a12 (emissive on meshes, setColorAt on instances; give each mesh 
its own copy of its material first, so lighting one part does not 
light every part that shares it), and a card next to the mouse shows 
its name, details and price, or Taken;
- raycast only the meshes that can be chosen, and when the ray falls 
between small instances, take the instance whose centre is nearest 
the mouse on screen, within 14 px;
- a group's meshes belong to its item, but not the meshes of another 
item of the same level nested inside it (a door inside a cabin, a 
shade inside an arm);
- taken items are grey from their own level down, stay grey under the 
mouse with a card that says Taken, and cannot be clicked;
- a click flies (flight.js) to the item's shot, or frames the item 
from where you look now, and opens its children; on the last level it 
opens a final card "Your [last level]" with the names of the whole 
path, the options as buttons, the total price, "Choose another" and 
"Confirm", and Confirm shows a CONFIRMED stamp; a chosen finish shows 
its own colour, not orange;
- Back and Esc go one level up, and a title on top says "Choose your 
[level]" on a dark glass pill so it reads on any background;
- subject.js may add onLevel(level) to the tree to change things per 
level (hide a roof that covers what you choose).
In scene.js, when subject.js has choices(), the choice owns the mouse 
(OrbitControls off, ?free=1 gives it back). Print "choice ready: 
[levels], N items, N taken", counting every item of every level, 
options included.

===== PAGE 22 =====
CHOOSE YOUR PART: THE SHADE UNDER THE MOUSE
CHOOSE YOUR STAND

===== PAGE 23 =====
THE FINAL CARD: YOUR SEAT, THE PRICE, CONFIRM
CHECK BEFORE LESSON 06
IF IT BREAKS
CODE Â· WHAT THE STADIUM GIVES CHOICE.JS (THE LAMP GIVES THREE PARTS WITH FOUR FINISHES)
// stand > block > seat, every seat one instance of the seats 
InstancedMesh
b.children.push({ name: `Row ${s[3]} Â· Seat ${s[4]}`, price: 
price(s), taken: rnd() < CONFIG.taken,
  targets: [{ mesh: seats, ids: [i] }],
  shot: () => ({ pos: [s[5] * 0.995, s[6] + 1.25, s[7] * 0.995], 
target: [0, 0, 0], fov: 62 }) });  // sitting in it
return { name: info.name, currency: 'â‚¬', levels: ['stand', 'block', 
'seat'], start: shots.plan, items: stands,
  onLevel: level => roof.forEach(o => (o.visible = level > 0)) };   
// from above the roof would hide the stands
The console says choice ready with your levels and how many
are taken
Moving the mouse lights one item at a time in orange with its
card, and taken ones say Taken
Clicking ï¬‚ies there and opens the next level, and at the end the
card shows your choice, the total and Conï¬rm
Pointing at one part lights another too (we pointed at the shade
and the arm lit up): the shade sits inside the arm's group. Ask Claude
not to let a group own the meshes of another item nested inside it.
Lighting one part lights every part of the same colour: the parts
shared one material. Ask Claude to copy each mesh's material before

===== PAGE 24 =====
Not everything free: about a third already taken, and one whole
stand or ï¬nish sold out. The taken ones make the free ones feel
real; a page with nothing taken feels like a demo.
lighting it.
Dark materials come out light grey (black leather read #656667 on
the lit side): read the colour on the shadow side and check it against
a white part of the same photo.
Nothing lights up from far away: the ray falls in the gaps between
small instances. Ask for the nearest instance on screen within 14 px.
A part never lights: something covers it (our roof covered the seats).
Hide it on that level with onLevel.
The ï¬nal card stays on screen at every level: an element with
display:ï¬‚ex ignores the hidden attribute. Ask Claude to add [hidden]
{ display: none !important; } to style.css.
T H E  T R I C K

===== PAGE 25 =====
LESSON 06
THE AUTO TOUR
AND THE VIDEO
CLAUDE CODE 0 CREDITS
The reel is the choice made by itself, so a drawn cursor plays it
with real mouse events, passing over something taken before it
picks something free. Then the same tour is recorded frame by
frame at exactly 24 fps in 16:9, straight into a video ï¬le, however
slow your computer is.
PROMPT 06 Â· CLAUDE CODE
Add ?auto=1: a drawn cursor (a white dot) plays the whole choice by 
itself with real pointer events, in a new file tour.js that only 
reads the choice tree, so it works for any subject. Every move glides 
with smoothstep on the clock of flight.js. At every level it glides 
over one taken item and waits so the card says Taken, then glides to 
the free item nearest the middle of the screen and clicks it; for an 
item made of instances it aims at the instance closest to the item's 
middle; for a part it skips InstancedMeshes (unless the part has 
nothing else, then it aims at its instances) and aims at the point of 
the part's biggest mesh nearest its middle that the same raycast as 
choice.js really picks (the middle of a tube frame or of a wall with 
a door is empty or belongs to another item). On the final card it 
clicks one or two free options, then Confirm, waits 2 seconds, sets 
window.tourDone = true and prints "tour done: [your choice], N s".
Then write record.mjs, a Node 22 or newer script with no npm 
(WebSocket and fetch are built in). It starts Google Chrome headless 
with its own --user-data-dir in a temporary folder and --remote-
debugging-port=0, reading the real port from DevToolsActivePort (on a 
Mac add --use-angle=metal), opens http://localhost:8000/?auto=1&rec=1 
at 1920 x 1080, and for every frame calls window.step(1), takes a 
screenshot through the DevTools protocol and writes it straight into 
ffmpeg through a pipe (-f image2pipe -framerate 24, -vf 
scale=out_range=tv:out_color_matrix=bt709, libx264, crf 16, yuv420p, 
-color_range tv -colorspace bt709, +faststart), until 
window.tourDone, with no frames saved on disk. Attach the WebSocket 
"open" listener the moment you create the socket, and kill Chrome 
when the script ends, even after an error. Run node record.mjs 
tour.mp4 and tell me the length of the video.

===== PAGE 26 =====
THE LAMP TOUR, 9.8 S
THE STADIUM TOUR, 16.6 S

===== PAGE 27 =====
CHECK, END OF PART 1
IF IT BREAKS
CODE Â· FRAMES GO INTO FFMPEG THROUGH A PIPE, NOTHING ON DISK
const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', 
'24', '-i', '-',
  '-vf', 'scale=out_range=tv:out_color_matrix=bt709', '-c:v', 
'libx264', '-pix_fmt', 'yuv420p',
  '-color_range', 'tv', '-colorspace', 'bt709', '-crf', '16', '-
movflags', '+faststart', out]);
for (let f = 0; f < MAX; f++) {
  await run('window.step(1)');                                        
// 1/24 s later
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', 
quality: 95 });
  ff.stdin.write(Buffer.from(shot.data, 'base64'));
  if (await run('window.tourDone === true')) break;
}
?auto=1 plays the whole choice in the browser and the console
says tour done
node record.mjs tour.mp4 ends with the number of frames, and
tour.mp4 is 1920 x 1080 at 24 fps
?auto=1&clean=1 plays the same tour with no interface, for clean
frames
record.mjs starts and then waits forever: the Â«openÂ» event of the
socket came before anyone listened (it happened to us), or it
connected to another Chrome on the same port. Ask for the listener
right after new WebSocket, --remote-debugging-port=0 with the
port read from DevToolsActivePort, and close any Chrome left open.
The video looks washed out or too dark in some players: the
frames went in as full-range JPEG. Ask for
scale=out_range=tv:out_color_matrix=bt709 and -color_range tv -
colorspace bt709.
Â«ffmpeg: command not foundÂ»: install it (on a Mac, brew install
ffmpeg).
Â«WebSocket is not deï¬nedÂ»: Node is older than 22. Install Node 22
or newer.
The cursor clicks next to the item or on another one (the middle of
a wall can be a door): ask Claude to check with the choice's own
picking that the point lights that item before clicking.
With ?auto=1&clean=1 the tour skips the buttons: the interface was
hidden with display: none. Ask for opacity: 0.

===== PAGE 28 =====
Part 1 ends with a page that works and a video of it, for 0 credits.
Everything after this makes it real.

===== PAGE 29 =====
PART 2
MAKE IT
REAL
The 3D becomes real photos, the photos become clips, and the
page swaps the 3D for the real thing while it keeps working
underneath.

===== PAGE 30 =====
LESSON 07
FROM THE 3D
TO REAL PHOTOS
HIGGSFIELD SEEDREAM 5.5 Â· 2K 3.5 CREDITS A PHOTO
This is the lesson where your 3D stops looking like a game. The
3D already decides the camera and every line, so the photo
model only has to change materials and light, and it does that
well only when it gets the right two images.
OUR STADIUM FROM ABOVE, THE SAME FRAME IN THE 3D AND IN THE PHOTO
Take the frames ï¬rst. Open your page with ?clean=1 at 1920 by 1080 and
save one clean frame wherever the camera stops and wherever a clip
will start or end: those frames become the photos people see when
they choose, and later the ï¬rst and last frames of the clips.
Then give the model two images. Image 1 is the clean 3D frame and it
decides where everything is. Image 2 is a real photo of your subject,
the ofï¬cial render of a building, the maker's photo of a car or a chair, or
photos of the real materials, and it decides materials, colours and light.
The prompt says which image does what and names what is in the
frame, so the model has nothing left to invent.
3D Real

===== PAGE 31 =====
WHICH MODEL
We ran the same three shots on Nano Banana Pro and on Seedream 5.5
and gave them to a reviewer who didn't know which was which:
Seedream scored 7.5, 8 and 7 out of 10, Nano Banana Pro 3.5, 5 and 4,
because it kept the look of the 3D and invented skyscrapers and
writing. Do the same test on your ï¬rst subject before you make all the
photos.
CHECK EVERY PHOTO NEXT TO ITS 3D FRAME
When one check fails, run it again from the same 3D frame and name
the problem in the prompt, the way we added "do not lower the
camera" when a view came out lower than the 3D. After the model,
every photo goes through a light ï¬lter of our own (contrast, vibrance, a
PROMPT 07 Â· SEEDREAM 5.5 Â· THE TEMPLATE FOR ANY SUBJECT
Turn image 1 into an ultra-realistic photograph of [your subject]. 
Keep exactly the camera position, framing and composition of image 1 
and every part where it is: [list what is in the frame]. Take 
materials, colours and light from image 2, [a real photo of this 
subject, or of the real materials]. [People only as blurred 
silhouettes, no faces.] Photorealistic [architectural / product / car 
/ interior] photography, crisp detail. No text, no logos, no 
watermark. Do not change the composition.
PROMPT 07B Â· OUR REAL PROMPT FOR THE STADIUM FROM ABOVE
Turn image 1 into an ultra-realistic aerial photograph at dusk. Keep 
exactly the camera angle, framing and composition of image 1: the 
same stadium shape, the 16 roof petals, the slits between them, the 
oculus over the pitch, the straight main avenue and the radial paths. 
Take materials, colours and light from image 2, the official 
architectural render of this same stadium: warm sandstone roof plates 
with thin dark joints, lush faceted green planted slopes, slits 
glowing warm gold from inside, amber-lit plaza and paths, deep blue 
to lilac sky with a soft pink horizon haze, dark park with scattered 
warm lights. Photorealistic architectural photography, crisp detail, 
cinematic. No text, no logos, no watermark. Do not change the 
composition.
Same camera: the horizon and the edges of your subject sit
where the 3D has them
Nothing added: no extra buildings, objects, cars, writing or
logos
People only as a blur, a silhouette or seen from behind

===== PAGE 32 =====
little sharpness) and gets checked up close, and when we need 4K we
export that ï¬ltered photo at 3840 by 2160 instead of paying for an
upscale.
Never make the next photo from the last one that came out,
because every round drifts a little further from your subject.
Start every single round again from the 3D frame and the real
reference.
The craft of a single photo (the words to name, light and lenses,
the words that make a picture look generated) is in our Playbook
01, From a 3D to a photo clients pay for.
T H E  T R I C K

===== PAGE 33 =====
LESSON 08
THE CLIPS,
START AND END
HIGGSFIELD KLING 4.0 VIDEO EDIT 13.5 TO 18 CREDITS A CLIP
A clip is the ï¬‚ight between two still photos. Kling takes the move
from the 3D video of that piece of your tour and the ï¬rst and last
frames from your two photos, so all it has to do is make the ï¬‚ight
look real.
START
END

===== PAGE 34 =====
Cut the 3D video of your tour at the clicks, so that every piece lasts 3 or
4 seconds, never less and never more, and is one straight move: in
through the roof, towards a facade, along a street. If a move needs
longer, split it with one more photo in the middle.
SETTING VALUE
Model Kling 4.0 video edit
Input
video the clean 3D video of that piece
Start Â· end your two photos
References start, end and the real reference as @image1, @image2,
@image3
Size 1080p, 16:9, 3 or 4 s
Cost 13.5 credits for 3 s, 18 for 4 s
Change only the parts in brackets. We wrote "never a 3D render, never
mannequins" after a clip came back looking like the 3D, and we added
the real reference as @image3 so the materials stay the same from one
clip to the next.
ONE CLIP AT A TIME
PROMPT 08 Â· KLING 4.0 VIDEO EDIT Â· THE RULES WE PUT IN EVERY CLIP
The input video is only a 3D previsualization: use it only as the 
guide for the camera move and never copy its look, never a 3D render, 
never CGI, never mannequins. The first frame is exactly @image1 and 
the last frame is exactly @image2. @image3 is the real [your 
subject]: keep its materials, colours and light in every frame. One 
smooth straight move [the move of this clip, for example straight in 
towards the front door], no rotation, no warping, no new objects, no 
readable faces, no text.
Compare its ï¬rst and last frames with your start and end photos:
two of our clips joined with a mean difference of 5.4 out of 255,
and under about 6 you can't see the seam
Watch it at full speed for jumps, faces and anything that melts
Start the next clip from the real last frame of this one, taken
from the video ï¬le, never from the photo

===== PAGE 35 =====
WHAT THE CLIPS TAUGHT US
If a zoom in comes out shaky, make it the other way: start on the
close photo, end on the far one, ask for a zoom out, then play it
backwards with the command above.
TERMINAL Â· LAST FRAME, BACKWARDS AND JOIN, TESTED ON OUR CLIPS
# the real last frame of a clip = the start photo of the next one
ffmpeg -sseof -1 -i C2.mp4 -update 1 -q:v 1 C2_last.png
# need the same move the other way? play it backwards, 0 credits
ffmpeg -i C3.mp4 -vf reverse -an C3_back.mp4
# join: the first clip whole, the next one without its first frame
ffmpeg -i C2.mp4 -i C3.mp4 -filter_complex \
 "[0:v]setpts=PTS-STARTPTS[a];[1:v]trim=start_frame=1,setpts=PTS-
STARTPTS[b];\
  [a][b]concat=n=2:v=1:a=0,format=yuv420p[v]" \
 -map "[v]" -c:v libx264 -crf 14 -r 24 TOUR.mp4
Kling copies what is close to the camera. When the 3D had people
near the lens, the clip had mannequins, so we emptied the crowd
within 12 m of the camera in the 3D video.
Never circle around your subject with the camera pointed at it: in
the real clip it looks like the subject is turning. To go up, go straight
up in front of it.
If you change the 3D, redo every clip where that thing shows,
starting from the ï¬rst one, or one clip ends on the old version and
the next starts on the new.
Plan with the real price. The 3 and 4 second clips cost us about 20%
more than the estimate the tool showed.
T H E  T R I C K

===== PAGE 36 =====
LESSON 09
THE REAL PAGE
AND THE REEL
CLAUDE CODE 0 CREDITS
Now the page swaps the 3D for the real thing: the clips play in
the ï¬‚ights, the real last frame stays still where people choose,
and the 3D keeps working underneath, invisible, to know what is
under the mouse.
THE CHOICE PAINTED ON THE REAL PHOTO
Every still is the real last frame of the clip that lands there, and the
choice is painted on it: the 3D draws the same camera as a mask, with
the part in one ï¬‚at colour and everything else black, and only those
pixels of the photo change colour, keeping their light and shadows. For
big things people choose one by one, like armchairs or cars in a row, we
cut each one out of the photo instead, because a mask from the 3D is a
little soft and a little off on them.

===== PAGE 37 =====
GREY ARMCHAIRS ARE TAKEN, THE ORANGE ONES ARE FREE
CHECK
THE REEL
Record the real tour step by step as in Lesson 06, in 16:9 at 24 frames a
second, the same rate as the clips. We ï¬lm the monitor with a phone for
the vertical reel and keep the hook as a separate layer on top, never
inside the video, so we can try different hooks on the same ï¬lm. From
PROMPT 09 Â· CLAUDE CODE Â· THE REAL VERSION
Add a real version of the tour that opens with ?real=1. I have one 
clip for each flight in clips/ (C1.mp4, C2.mp4 and so on, in the 
order of the tour) and the last frame of each one as a photo in 
stills/. During a flight, play the clip of that flight full screen 
instead of the 3D, and when it ends show its last frame as a still 
photo.
Keep the 3D running underneath but invisible, with the same camera, 
so the mouse still knows which part it is over. Paint the highlight 
on the photo from a mask the 3D draws with that camera: the part 
under the mouse or the chosen one in orange #ff7a12, the taken ones 
in a soft grey, keeping the light and shadows of the photo. Show 
titles and buttons only when the camera is still, and keep ?auto=1, ?
rec=1 and ?clean=1 working on the real version.
?real=1 plays the whole tour with no black frame between a clip
and its still
The orange sits exactly on the part under the mouse
Titles and buttons appear only when the camera has stopped

===== PAGE 38 =====
one build we make three videos: two for our followers and a trial reel
with another entrance or another light.
If the last clip changes your subject in its last seconds (Kling
sometimes does on long moves), start a fade to black with one
line of text as soon as that clip begins: it reads as the ending and
hides the change.
How to write the hook, the caption and the comment word, and
how views turn into sales, is in our Playbook 02, How to go viral in
days, not years.
T H E  T R I C K

===== PAGE 39 =====
PART 3
WHAT EACH BUILD
TAUGHT US
The same method on our real builds, with the rules each one
added: buildings, interiors, vehicles and places. Take the rules
that ï¬t your subject.

===== PAGE 40 =====
LESSON 10
BUILDINGS
AND TOWERS
OUR TOWERS Ã†THER AND BURJ AL SAHAB
Ã†THER, THE OPENING PHOTO FROM THE STREET
A building is chosen from one photo. Ours open from below, like a real
photo taken on the street, with the building in the middle of something
real and believable (an avenue, palms, low houses on the sides) and
never alone on an empty plain. From outside the glass reï¬‚ects, so no
interiors show: the house is the reward for clicking.
Look up the real heights of the buildings around yours before you build
them, because a tower even a little too short looks fake next to its
neighbours. Then choose a ï¬‚oor the way we do: every ï¬‚oor lights up
under the mouse with a soft amber band that fades at the edges, a thin
line with the ï¬‚oor number and a glass card on the right with the level,
the name, the square metres and Enter.

===== PAGE 41 =====
BURJ AL SAHAB ABOVE THE FOG AT SUNRISE
Give the building and its special ï¬‚oor a name. Ours are Ã†ther
and The Sky Majlis, after the room where Emirati families receive
their guests.
If the photo model makes your building smaller in the opening
shot, keep the building from a version where it came out right and
put it into the new scene with a mask taken from the 3D, then
move the 3D camera until it matches the photo.
PROMPT 10 Â· CLAUDE CODE Â· A TOWER
Add a new subject, a glass tower of [height] m in [its real place], 
seen from the street below like a real photo, with the camera tilted 
up and the vertical lines kept straight.
Under the mouse each floor lights up with a soft amber band (#ffc35e) 
that fades towards the edges of the tower, with a thin line and the 
floor number, and a glass card on the right shows the level, the name 
of the floor, its area in square metres and an Enter button. Enter 
flies straight into that floor, which is one open space at real 
sizes: a 3 m ceiling, a living room, a dining table with the chairs 
facing it and a kitchen with an island, all seen at once as you come 
in.
Add an "Upgrade to the penthouse" button that goes straight up in 
front of the facade to the top floor in 3 seconds, with no orbit 
around the tower.
T H E  T R I C K

===== PAGE 42 =====
LESSON 11
INTERIORS
AT REAL SIZE
OUR INTERIORS
THE SKY MAJLIS
INSIDE A VILLA
An interior looks fake the moment one size is wrong, so build it at real
sizes: a ceiling between 2.5 and 3 metres, a seat at 45 cm, a back at 80, a
kitchen island at 92, doors and sofas from a real catalogue. Our ï¬‚oors

===== PAGE 43 =====
are one open space you see at once as you come in, living room, dining
and kitchen, closed only at the back.
THE PENTHOUSE, ANOTHER PALETTE AND ANOTHER LAYOUT
In the 3D the furniture can be plain boxes at the right size and
place. The real look comes from the photo, with luxury reference
photos as image 2.
Chairs face the table, three a side at most plus the ends. Check the
back of every chair before a photo: a chair turned the wrong way is
the ï¬rst thing people see.
Never empty. Flowers, books, a bowl of lemons, candles, tall vases
with branches: a room with nothing in it reads as a 3D.
Not always the same colours. Try two or three palettes on the same
room before you choose one.
Let people look around. Our View the house is a 180-degree
panorama made from the 3D and then made real like any photo, and
the mouse turns the view left and right.
T H E  T R I C K

===== PAGE 44 =====
LESSON 12
VEHICLES,
INSIDE AND OUT
OUR PLANE OUR SHIP KING OF THE SEAS
THE PLANE THROUGH A GLASS FUSELAGE, FIRST LIT
A vehicle is a product you can walk into. Our plane is a big jet above the
clouds that never stops ï¬‚ying, and you choose from above through a
glass fuselage: the class lights up, then the seat, and the camera goes
down into it. We drew the cabins from Economy at the back to a
Residence at the front with a living room, a bedroom and a shower, 349
seats in all, and a boarding pass at the end.
THE BOARDING PASS

===== PAGE 45 =====
THE RESIDENCE, THE SHOWER
KING OF THE SEAS, OUR SHIP FROM THE BOW
For the ship we copied a real one exactly, from its ofï¬cial renders, under
a name of our own, and the tour follows a real visit: the ship from
outside in the evening, the whole side seen straight on and still, where
you choose the cabin, then straight into the cabin and a more exclusive
suite next to it.
Copy the reference exactly when you have one, and take the real
measures from the maker's sheet: for a car or a plane they are
published.
Every new photo uses the approved photo before it as its main
reference, or the model reinvents the vehicle from one photo to the

===== PAGE 46 =====
Our ï¬rst ship tour used 13 clips from 12 photos, 260 credits, and
we threw it away because the ship changed between photos
and the tour stopped outside twice. Fewer cuts: outside, inside,
the second room, out.
next and the clip shows it changing.
Check the logos up close and replace any real brand with a logo of
your own in the same style (ours is a crown on a K), with one edit of
that photo.
T H E  T R I C K

===== PAGE 47 =====
LESSON 13
PLACES, STADIUMS
AND NEIGHBOURHOODS
OUR STADIUM 2034 OUR VILLAS IN DUBAI HILLS
PICK YOUR SEAT
THE TICKET
A place is chosen in levels, from the whole to one spot: our stadium
goes from the stadium seen from above to a stand, a block, one seat,
then you sit and watch the match, and Want more? Go VIP takes you to
the box. Not everything is sold out: a few taken seats and one sold-out

===== PAGE 48 =====
block make the free ones feel real, and a page full of grey only feels
broken.
DUBAI HILLS, DROP YOUR PIN
A neighbourhood is chosen from the air. Ours starts on the skyline over
the houses with Drop your pin: the pin lands on a street, the street
lights up, the villas along it get their numbers, and then you drive down
the street like on Maps and stop just before the camera turns to the
house you picked. Use the real map: our streets and buildings come
from OpenStreetMap, and the lines and dots on the photos are
projected from the 3D with the same camera, never drawn by eye.
PROMPT 13 Â· CLAUDE CODE Â· A STADIUM
Add a subject for a stadium of [capacity] seats in [city], in real 
metres: a [105 x 68 m] pitch, [three] tiers whose rows rise so every 
row sees over the heads of the row in front, aisles every few metres 
and a roof like the real one. Draw every seat as one InstancedMesh 
that knows its stand, block, row and number, print the real number of 
seats in the console, and let me choose a stand, then a block, then 
one seat, with a few blocks sold out and some seats already taken in 
grey.

===== PAGE 49 =====
One gesture per build: choose your seat, your ï¬‚oor, your villa,
your cabin, the colour of your car. If you can't say the idea in
three words that start with Â«choose yourÂ», it isn't ready yet.
PROMPT 13B Â· CLAUDE CODE Â· A NEIGHBOURHOOD
Add a subject for a neighbourhood of villas. Download the streets and 
the building outlines of [your area] from OpenStreetMap and build 
them in real metres, villas as simple white volumes with their real 
footprint, gardens and palms.
Start on a wide view with the skyline behind and a "Drop your pin" 
button. The pin follows the mouse and snaps to the nearest street, 
that street lights up in orange and every villa along it gets a 
numbered dot, odd numbers on one side and even on the other, growing 
in the direction you drive. A card on the right shows the villa 
number big, and which villas are free and which are sold.
Then let me drive along the street with the mouse wheel, forward and 
back, the camera at eye level, and stop just before the camera turns 
towards the villa I chose.
T H E  T R I C K

===== PAGE 50 =====
LESSON 14
THE CHECKLIST
BEFORE YOU POST
EVERY RULE COST US A REDO
Real measures ï¬rst. Look up the real sizes of your subject and of
what stands around it, and write down where each number comes
from; what isn't published is an estimate.
01
Nobody sees the raw 3D. It is the guide for the camera, the shapes
and the clicks; the ï¬rst thing anyone sees is the real photo.
02
Every photo from the 3D, every round, never from the last photo
that came out.
03
Two images for every photo: the 3D frame and the real reference.
Never a nice photo of someone else's building or product, or the
model copies it.
04
People only as traces: a blur, a silhouette against the light, out of
focus or from behind. A sharp face is the ï¬rst thing that looks fake.
05
No real logos or brand names in the generated photos: check up
close and put a logo of your own in their place.
06
Look for impossible things: grass on the asphalt, objects ï¬‚oating,
chairs facing away from the table, a room hanging in the air. Most
of them start in the 3D, so ï¬x them there.
07
One straight move per clip, 3 or 4 seconds, and every clip starts
from the real last frame of the one before.
08
The opposite move is the same clip backwards, never a new
generation.
09
Not everything sold out: a few taken ones make the free ones feel
real.
10
Everything in 16:9, the hook as a separate layer, the real logo of an
event only in the edit.
11

===== PAGE 51 =====
Before you post, watch the last two seconds of the last clip and
open the page on a phone.
12

===== PAGE 52 =====
WHAT'S NEXT
BUILD IT
WITH US
This course is the method written down, and you can build
everything in it on your own. If you'd rather build with us, THE
3D FUTURE is our club where you learn to build the 3D that sells:
step-by-step video courses (the ï¬rst one is your own stadium in
your colours, where people pick their seat), a new build every
Friday with its ï¬les, prompts and Claude skills, and our
comments on your builds every Monday.
JOIN THE 3D FUTURE
omnyalab.com/the-3d-future
Questions about the course: info@omnyalab.com
