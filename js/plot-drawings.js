/* Drawings the landing-page CNC plots, in turn (sorted by sheet number).
   Each drawing's toolpaths live in its own file (paths_src), traced from its
   image by tools/vectorize-drawing.py, and are only loaded when that drawing
   comes up. Coordinates are pixels in the traced image (w x h). Callouts are
   [anchorX%, anchorY%, labelX%, labelY%, 'start'|'end', text].
   To add a project: make a cutout (tools/make-cutout.py), trace it, write
   js/plots/<id>.js, and add an entry here. */
window.PLOT_DRAWINGS = [
 {
  "id": "vex-ou",
  "title": "VEX Over Under",
  "sheet": 1,
  "job": "OverUnder4813B.nc",
  "href": "projects/project-3.html",
  "img": "images/vex-ou-lineart-cutout.png",
  "alt": "Line drawing of the VEX Over Under robot 4813B chassis, traced from its CAD render",
  "callouts": [
   [
    82.0,
    15.0,
    70.0,
    4.0,
    "end",
    "Pneumatics: wings + climb"
   ],
   [
    88.0,
    46.0,
    100.0,
    92.0,
    "end",
    "Floor intake"
   ],
   [
    22.0,
    47.0,
    1.0,
    97.0,
    "start",
    "6-motor drive · 333 RPM"
   ],
   [
    45.0,
    24.0,
    30.0,
    8.0,
    "end",
    "V5 brain"
   ]
  ],
  "w": 1726,
  "h": 864,
  "paths_src": "js/plots/vex-ou.js"
 },
 {
  "id": "fpv",
  "title": "FPV Drone",
  "sheet": 2,
  "job": "FPVDrone.nc",
  "href": "projects/project-5.html",
  "img": "images/fpv-lineart-cutout.png",
  "alt": "Line drawing of the 5-inch FPV drone, traced from a photo",
  "callouts": [
   [
    46.9,
    37.4,
    60.7,
    3.0,
    "start",
    "Betaflight-tuned flight controller"
   ],
   [
    27.7,
    41.9,
    0,
    100,
    "start",
    "Carbon-fibre frame, my own design"
   ],
   [
    89.4,
    37.4,
    100,
    79.0,
    "end",
    "5-inch props"
   ]
  ],
  "w": 988,
  "h": 773,
  "paths_src": "js/plots/fpv.js"
 },
 {
  "id": "vex-hs",
  "title": "VEX High Stakes",
  "sheet": 3,
  "job": "HighStakes4253B.nc",
  "href": "projects/project-4.html",
  "img": "images/vex-hs-lineart-cutout.png",
  "alt": "Line drawing of the VEX High Stakes robot 4253B, three-quarter view",
  "callouts": [
   [
    21.5,
    27.6,
    2.1,
    8.2,
    "start",
    "Lift: high goal + climb"
   ],
   [
    63.2,
    57.1,
    100,
    46.9,
    "end",
    "Geared down for torque"
   ],
   [
    66,
    86,
    0,
    97,
    "start",
    "6 × 11W motors · 400 RPM"
   ]
  ],
  "w": 655,
  "h": 613,
  "paths_src": "js/plots/vex-hs.js"
 },
 {
  "id": "frc",
  "title": "FRC 8503 Elevator",
  "sheet": 4,
  "job": "Elevator8503.nc",
  "href": "projects/project-2.html",
  "img": "images/frc-lineart-cutout.png",
  "alt": "Line drawing of the FRC 8503 Raid One robot and its elevator, traced from a photo",
  "callouts": [
   [
    43.8,
    18,
    0,
    7,
    "start",
    "3-stage belt-driven elevator"
   ],
   [
    54.5,
    71,
    100,
    92,
    "end",
    "Rotates on a large base gear"
   ],
   [
    73.6,
    5,
    100,
    16,
    "end",
    "CNC’d box tubing + SLS parts"
   ]
  ],
  "w": 822,
  "h": 1200,
  "paths_src": "js/plots/frc.js"
 },
 {
  "id": "dog-v1",
  "title": "Robotic Dog V1",
  "sheet": 5,
  "job": "RoboticDogV1.nc",
  "href": "projects/project-7.html",
  "img": "images/dog1-lineart-cutout.png",
  "alt": "Line drawing of the Robotic Dog V1 quadruped robot, three-quarter view",
  "callouts": [
   [
    49.5,
    5.7,
    65.4,
    -4.3,
    "start",
    "3D-printed PLA body"
   ],
   [
    83.5,
    40.0,
    100,
    11.8,
    "end",
    "3:1 reduction for torque"
   ],
   [
    79.0,
    70.3,
    100,
    86.4,
    "end",
    "3 DOF per leg · 12 servos"
   ],
   [
    48.3,
    93.5,
    0,
    99.5,
    "start",
    "Inverse-kinematics gait"
   ],
   [
    1.8,
    52.1,
    4.1,
    15.8,
    "end",
    "Hip servos · 25 kg·cm"
   ]
  ],
  "w": 1045,
  "h": 950,
  "paths_src": "js/plots/dog-v1.js"
 },
 {
  "id": "techtrike",
  "title": "TechTrike",
  "sheet": 6,
  "job": "TechTrike.nc",
  "href": "projects/project-9.html",
  "img": "images/techtrike-lineart-cutout.png",
  "alt": "Line drawing of the TechTrike foam chassis mock-up, traced from a photo",
  "callouts": [
   [
    36.4,
    39.2,
    0,
    6.4,
    "start",
    "Full-scale foam mock-up"
   ],
   [
    92.9,
    15.3,
    100,
    2,
    "end",
    "Checking layout + ergonomics"
   ],
   [
    6.9,
    90.0,
    0,
    100,
    "start",
    "Final frame: aluminium, simulated in Fusion"
   ]
  ],
  "w": 953,
  "h": 1044,
  "paths_src": "js/plots/techtrike.js"
 },
 {
  "id": "cnc",
  "title": "CNC Conversion",
  "sheet": 7,
  "job": "CNCConversion.nc",
  "href": "projects/project-1.html",
  "img": "images/cnc-lineart-cutout.png",
  "alt": "Line drawing of the converted CNC machine, traced from a photo",
  "callouts": [
   [
    49.7,
    5.8,
    60.3,
    1.4,
    "start",
    "Spindle · PWM, ~12,000 RPM"
   ],
   [
    70.3,
    83.7,
    100,
    100,
    "end",
    "Emergency stop"
   ],
   [
    39.0,
    44.2,
    34.3,
    4.7,
    "end",
    "Original belt-and-rod gantry"
   ]
  ],
  "w": 1186,
  "h": 956,
  "paths_src": "js/plots/cnc.js"
 },
 {
  "id": "dog-v2",
  "title": "Robotic Dog V2",
  "sheet": 8,
  "job": "RoboticDogV2.nc",
  "href": "projects/project-8.html",
  "img": "images/dog2-lineart-cutout.png",
  "alt": "Line drawing of the Robotic Dog V2 quadruped robot, three-quarter view",
  "callouts": [
   [
    45,
    24,
    3,
    6,
    "start",
    "700 g without electronics"
   ],
   [
    79,
    25,
    100,
    6,
    "end",
    "New joint geometry · 25 kg·cm servos"
   ],
   [
    60,
    80,
    50,
    97,
    "end",
    "Carbon-fibre legs, rubber-padded feet"
   ]
  ],
  "w": 627,
  "h": 624,
  "paths_src": "js/plots/dog-v2.js"
 },
 {
  "id": "pendulum",
  "title": "Inverted Pendulum",
  "sheet": 9,
  "job": "InvertedPendulum.nc",
  "href": "projects/project-6.html",
  "img": "images/pendulum-lineart-cutout.png",
  "alt": "Line sketch of the inverted pendulum rig: a rod balanced upright on a belt-driven cart on a linear rail",
  "callouts": [
   [
    45.0,
    39.4,
    51.8,
    26.4,
    "start",
    "Swings up + balances with LQR"
   ],
   [
    47.8,
    86.2,
    57.5,
    46,
    "start",
    "10,000-count encoder on the pivot"
   ],
   [
    88.4,
    79.7,
    99.9,
    62.3,
    "end",
    "NEMA 17 + TMC5160, 200 Hz loop"
   ],
   [
    22.1,
    91.6,
    2.7,
    99,
    "start",
    "600 mm rail, custom PCB"
   ]
  ],
  "w": 1679,
  "h": 993,
  "paths_src": "js/plots/pendulum.js"
 }
];
