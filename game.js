(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const CANVAS_WIDTH = canvas.width;
  const CANVAS_HEIGHT = canvas.height;
  const MAX_DELTA_TIME = 0.05;

  const GAME_STATES = {
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    WON: "WON",
    LOST: "LOST"
  };

  const PHYSICS = {
    gravity: 1350,
    moveSpeed: 280,
    jumpVelocity: -540,
    maxFallSpeed: 760
  };

  const LEVELS = [
    {
      id: 1,
      name: "Level 1: Sunken Quarterdeck",
      dawnSeconds: 75,
      objective: "Rotate the mirror switch (E), then align the astrolabe rings before dawn.",
      spawn: { x: 70, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 960, h: 52, kind: "hull" },
        { x: 140, y: 392, w: 190, h: 20, kind: "deck" },
        { x: 400, y: 320, w: 200, h: 20, kind: "deck" },
        { x: 670, y: 245, w: 210, h: 20, kind: "deck" },
        { x: 220, y: 205, w: 150, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        {
          x: 760,
          y: 195,
          r: 26,
          label: "Main Ring",
          rings: [
            { label: "Outer Ring", initialAngle: 0, targetAngle: 90 },
            { label: "Inner Ring", initialAngle: 45, targetAngle: 225 }
          ]
        }
      ],
      mirrorNodes: [
        { id: "m1", x: 495, y: 265, size: 36, angleDeg: 0, targetAngleDeg: 45 }
      ],
      mirrorSwitches: [
        { id: "s1", x: 235, y: 374, mirrorId: "m1", label: "Starboard Mirror Switch" }
      ],
      ballastZones: []
    },
    {
      id: 2,
      name: "Level 2: Gun-Deck Finale",
      dawnSeconds: 90,
      objective: "Align both mirror switches (E), dodge ballast, and triangulate the Zenith Ring.",
      spawn: { x: 56, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 300, h: 52, kind: "hull" },
        { x: 380, y: 488, w: 220, h: 52, kind: "hull" },
        { x: 680, y: 488, w: 280, h: 52, kind: "hull" },
        { x: 110, y: 390, w: 160, h: 18, kind: "deck" },
        { x: 360, y: 310, w: 220, h: 18, kind: "deck" },
        { x: 660, y: 355, w: 180, h: 18, kind: "deck" },
        { x: 720, y: 255, w: 180, h: 18, kind: "rigging" },
        { x: 435, y: 175, w: 160, h: 18, kind: "rigging" },
        { x: 120, y: 200, w: 160, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        {
          x: 495,
          y: 125,
          r: 26,
          label: "Zenith Ring",
          rings: [
            { label: "Outer Ring", initialAngle: 30, targetAngle: 135 },
            { label: "Middle Ring", initialAngle: 180, targetAngle: 45 },
            { label: "Inner Ring", initialAngle: 90, targetAngle: 315 }
          ]
        }
      ],
      mirrorNodes: [
        { id: "m1", x: 200, y: 155, size: 36, angleDeg: 0, targetAngleDeg: 90 },
        { id: "m2", x: 805, y: 170, size: 36, angleDeg: 90, targetAngleDeg: 135 }
      ],
      mirrorSwitches: [
        { id: "s1", x: 185, y: 372, mirrorId: "m1", label: "Port Mirror Switch" },
        { id: "s2", x: 750, y: 337, mirrorId: "m2", label: "Aft Mirror Switch" }
      ],
      ballastZones: [
        { x: 385, y: 452, w: 36, h: 36, minX: 385, maxX: 595, speed: 155, dir: 1 },
        { x: 480, y: 274, w: 34, h: 36, minX: 365, maxX: 575, speed: 125, dir: -1 },
        { x: 730, y: 219, w: 32, h: 36, minX: 725, maxX: 895, speed: 110, dir: 1 }
      ]
    },
    {
      id: 3,
      name: "Level 3: Bilge Pumpway",
      dawnSeconds: 80,
      objective: "Align both bilge mirrors (E), time the beam ballast, and triangulate.",
      spawn: { x: 48, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 960, h: 52, kind: "hull" },
        { x: 70, y: 396, w: 150, h: 18, kind: "deck" },
        { x: 740, y: 396, w: 150, h: 18, kind: "deck" },
        { x: 260, y: 310, w: 420, h: 20, kind: "hull" },
        { x: 390, y: 220, w: 180, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        {
          x: 480,
          y: 170,
          r: 26,
          label: "Bilge Ring",
          rings: [
            { label: "Outer Ring", initialAngle: 45, targetAngle: 180 },
            { label: "Inner Ring", initialAngle: 90, targetAngle: 270 }
          ]
        }
      ],
      mirrorNodes: [
        { id: "m1", x: 190, y: 215, size: 36, angleDeg: 0, targetAngleDeg: 45 },
        { id: "m2", x: 770, y: 215, size: 36, angleDeg: 90, targetAngleDeg: 225 }
      ],
      mirrorSwitches: [
        { id: "s1", x: 145, y: 378, mirrorId: "m1", label: "Port Bilge Switch" },
        { id: "s2", x: 815, y: 378, mirrorId: "m2", label: "Starboard Bilge Switch" }
      ],
      ballastZones: [
        { x: 300, y: 452, w: 36, h: 36, minX: 240, maxX: 700, speed: 150, dir: 1 },
        { x: 560, y: 274, w: 34, h: 36, minX: 270, maxX: 670, speed: 130, dir: -1 }
      ]
    },
    {
      id: 4,
      name: "Level 4: Powder Magazine",
      dawnSeconds: 85,
      objective: "Climb the zig-zag magazine decks, set both mirrors, and align 3 rings.",
      spawn: { x: 48, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 960, h: 52, kind: "hull" },
        { x: 80, y: 398, w: 150, h: 18, kind: "deck" },
        { x: 310, y: 320, w: 180, h: 18, kind: "deck" },
        { x: 570, y: 245, w: 170, h: 18, kind: "deck" },
        { x: 340, y: 165, w: 170, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        {
          x: 425,
          y: 115,
          r: 26,
          label: "Magazine Ring",
          rings: [
            { label: "Outer Ring", initialAngle: 0, targetAngle: 60 },
            { label: "Middle Ring", initialAngle: 45, targetAngle: 150 },
            { label: "Inner Ring", initialAngle: 180, targetAngle: 300 }
          ]
        }
      ],
      mirrorNodes: [
        { id: "m1", x: 165, y: 250, size: 36, angleDeg: 45, targetAngleDeg: 135 },
        { id: "m2", x: 760, y: 175, size: 36, angleDeg: 180, targetAngleDeg: 315 }
      ],
      mirrorSwitches: [
        { id: "s1", x: 130, y: 380, mirrorId: "m1", label: "Lower Magazine Switch" },
        { id: "s2", x: 685, y: 227, mirrorId: "m2", label: "Upper Magazine Switch" }
      ],
      ballastZones: [
        { x: 360, y: 452, w: 36, h: 36, minX: 250, maxX: 760, speed: 165, dir: 1 },
        { x: 320, y: 284, w: 34, h: 36, minX: 315, maxX: 485, speed: 115, dir: -1 },
        { x: 580, y: 209, w: 32, h: 36, minX: 575, maxX: 735, speed: 105, dir: 1 }
      ]
    },
    {
      id: 5,
      name: "Level 5: Crow's Nest Rigging",
      dawnSeconds: 85,
      objective: "Scale the high rigging, set all 3 mirrors, and align the Crow's Nest Ring.",
      spawn: { x: 48, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 960, h: 52, kind: "hull" },
        { x: 60, y: 396, w: 140, h: 18, kind: "deck" },
        { x: 270, y: 312, w: 140, h: 18, kind: "rigging" },
        { x: 490, y: 228, w: 150, h: 18, kind: "rigging" },
        { x: 720, y: 168, w: 160, h: 18, kind: "rigging" },
        { x: 430, y: 140, w: 140, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        {
          x: 500,
          y: 92,
          r: 26,
          label: "Crow's Nest Ring",
          rings: [
            { label: "Outer Ring", initialAngle: 0, targetAngle: 45 },
            { label: "Middle Ring", initialAngle: 90, targetAngle: 210 },
            { label: "Inner Ring", initialAngle: 180, targetAngle: 330 }
          ]
        }
      ],
      mirrorNodes: [
        { id: "m1", x: 180, y: 240, size: 36, angleDeg: 0, targetAngleDeg: 90 },
        { id: "m2", x: 565, y: 165, size: 36, angleDeg: 45, targetAngleDeg: 180 },
        { id: "m3", x: 800, y: 110, size: 36, angleDeg: 135, targetAngleDeg: 270 }
      ],
      mirrorSwitches: [
        { id: "s1", x: 120, y: 378, mirrorId: "m1", label: "Lower Rigging Switch" },
        { id: "s2", x: 565, y: 210, mirrorId: "m2", label: "Mid Rigging Switch" },
        { id: "s3", x: 800, y: 150, mirrorId: "m3", label: "Crow's Nest Switch" }
      ],
      ballastZones: [
        { x: 300, y: 452, w: 36, h: 36, minX: 220, maxX: 820, speed: 145, dir: 1 },
        { x: 500, y: 192, w: 32, h: 36, minX: 495, maxX: 635, speed: 120, dir: -1 }
      ]
    },
    {
      id: 6,
      name: "Level 6: Starboard Broadside",
      dawnSeconds: 80,
      objective: "Cross the split broadside decks, set 3 mirrors, and align 3 rings.",
      spawn: { x: 48, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 320, h: 52, kind: "hull" },
        { x: 410, y: 488, w: 550, h: 52, kind: "hull" },
        { x: 100, y: 394, w: 160, h: 18, kind: "deck" },
        { x: 360, y: 316, w: 220, h: 18, kind: "deck" },
        { x: 670, y: 394, w: 180, h: 18, kind: "deck" },
        { x: 690, y: 298, w: 160, h: 18, kind: "rigging" },
        { x: 150, y: 222, w: 160, h: 18, kind: "rigging" },
        { x: 400, y: 175, w: 170, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        {
          x: 485,
          y: 125,
          r: 26,
          label: "Broadside Ring",
          rings: [
            { label: "Outer Ring", initialAngle: 30, targetAngle: 105 },
            { label: "Middle Ring", initialAngle: 120, targetAngle: 240 },
            { label: "Inner Ring", initialAngle: 270, targetAngle: 15 }
          ]
        }
      ],
      mirrorNodes: [
        { id: "m1", x: 180, y: 315, size: 36, angleDeg: 0, targetAngleDeg: 45 },
        { id: "m2", x: 760, y: 230, size: 36, angleDeg: 90, targetAngleDeg: 135 },
        { id: "m3", x: 230, y: 150, size: 36, angleDeg: 180, targetAngleDeg: 315 }
      ],
      mirrorSwitches: [
        { id: "s1", x: 170, y: 376, mirrorId: "m1", label: "Port Broadside Switch" },
        { id: "s2", x: 760, y: 376, mirrorId: "m2", label: "Starboard Broadside Switch" },
        { id: "s3", x: 220, y: 204, mirrorId: "m3", label: "Upper Broadside Switch" }
      ],
      ballastZones: [
        { x: 440, y: 452, w: 36, h: 36, minX: 415, maxX: 930, speed: 205, dir: 1 },
        { x: 370, y: 280, w: 34, h: 36, minX: 365, maxX: 575, speed: 135, dir: -1 },
        { x: 700, y: 262, w: 32, h: 36, minX: 695, maxX: 845, speed: 120, dir: 1 },
        { x: 160, y: 186, w: 32, h: 36, minX: 155, maxX: 305, speed: 115, dir: -1 }
      ]
    },
    {
      id: 7,
      name: "Level 7: Captain's Cabin",
      dawnSeconds: 75,
      objective: "Set both cabin mirrors, cross the central deck, and align 4 rings.",
      spawn: { x: 48, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 960, h: 52, kind: "hull" },
        { x: 80, y: 396, w: 150, h: 18, kind: "deck" },
        { x: 730, y: 396, w: 150, h: 18, kind: "deck" },
        { x: 340, y: 318, w: 280, h: 18, kind: "deck" },
        { x: 390, y: 224, w: 180, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        {
          x: 480,
          y: 174,
          r: 26,
          label: "Cabin Ring",
          rings: [
            { label: "Outer Ring", initialAngle: 0, targetAngle: 90 },
            { label: "Upper Ring", initialAngle: 45, targetAngle: 180 },
            { label: "Lower Ring", initialAngle: 135, targetAngle: 270 },
            { label: "Inner Ring", initialAngle: 315, targetAngle: 45 }
          ]
        }
      ],
      mirrorNodes: [
        { id: "m1", x: 180, y: 260, size: 36, angleDeg: 90, targetAngleDeg: 225 },
        { id: "m2", x: 780, y: 260, size: 36, angleDeg: 180, targetAngleDeg: 315 }
      ],
      mirrorSwitches: [
        { id: "s1", x: 145, y: 378, mirrorId: "m1", label: "Port Cabin Switch" },
        { id: "s2", x: 805, y: 378, mirrorId: "m2", label: "Starboard Cabin Switch" }
      ],
      ballastZones: [
        { x: 300, y: 452, w: 36, h: 36, minX: 240, maxX: 720, speed: 165, dir: 1 },
        { x: 350, y: 282, w: 34, h: 36, minX: 345, maxX: 615, speed: 145, dir: -1 },
        { x: 400, y: 188, w: 32, h: 36, minX: 395, maxX: 565, speed: 115, dir: 1 }
      ]
    },
    {
      id: 8,
      name: "Level 8: Forecastle Breach",
      dawnSeconds: 75,
      objective: "Navigate the breached hull, set 3 mirrors, and align 4 rings.",
      spawn: { x: 48, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 260, h: 52, kind: "hull" },
        { x: 350, y: 488, w: 240, h: 52, kind: "hull" },
        { x: 680, y: 488, w: 280, h: 52, kind: "hull" },
        { x: 90, y: 394, w: 140, h: 18, kind: "deck" },
        { x: 355, y: 320, w: 200, h: 18, kind: "deck" },
        { x: 690, y: 394, w: 160, h: 18, kind: "deck" },
        { x: 680, y: 242, w: 170, h: 18, kind: "rigging" },
        { x: 390, y: 174, w: 170, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        {
          x: 475,
          y: 124,
          r: 26,
          label: "Forecastle Ring",
          rings: [
            { label: "Outer Ring", initialAngle: 30, targetAngle: 120 },
            { label: "Upper Ring", initialAngle: 120, targetAngle: 255 },
            { label: "Lower Ring", initialAngle: 270, targetAngle: 30 },
            { label: "Inner Ring", initialAngle: 180, targetAngle: 345 }
          ]
        }
      ],
      mirrorNodes: [
        { id: "m1", x: 160, y: 300, size: 36, angleDeg: 0, targetAngleDeg: 90 },
        { id: "m2", x: 470, y: 235, size: 36, angleDeg: 90, targetAngleDeg: 225 },
        { id: "m3", x: 765, y: 170, size: 36, angleDeg: 180, targetAngleDeg: 315 }
      ],
      mirrorSwitches: [
        { id: "s1", x: 150, y: 376, mirrorId: "m1", label: "Lower Breach Switch" },
        { id: "s2", x: 470, y: 302, mirrorId: "m2", label: "Mid Breach Switch" },
        { id: "s3", x: 765, y: 224, mirrorId: "m3", label: "Upper Breach Switch" }
      ],
      ballastZones: [
        { x: 360, y: 452, w: 36, h: 36, minX: 355, maxX: 585, speed: 175, dir: 1 },
        { x: 700, y: 452, w: 36, h: 36, minX: 685, maxX: 945, speed: 160, dir: -1 },
        { x: 380, y: 284, w: 34, h: 36, minX: 360, maxX: 550, speed: 140, dir: 1 },
        { x: 690, y: 206, w: 32, h: 36, minX: 685, maxX: 845, speed: 125, dir: -1 }
      ]
    },
    {
      id: 9,
      name: "Level 9: Mainmast Tempest",
      dawnSeconds: 70,
      objective: "Climb the mainmast rigging, set 3 mirrors, and align 4 rings.",
      spawn: { x: 48, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 960, h: 52, kind: "hull" },
        { x: 70, y: 396, w: 150, h: 18, kind: "deck" },
        { x: 310, y: 326, w: 220, h: 18, kind: "deck" },
        { x: 620, y: 396, w: 180, h: 18, kind: "deck" },
        { x: 640, y: 248, w: 180, h: 18, kind: "rigging" },
        { x: 160, y: 236, w: 170, h: 18, kind: "rigging" },
        { x: 400, y: 164, w: 170, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        {
          x: 485,
          y: 114,
          r: 26,
          label: "Mainmast Ring",
          rings: [
            { label: "Outer Ring", initialAngle: 0, targetAngle: 75 },
            { label: "Upper Ring", initialAngle: 60, targetAngle: 195 },
            { label: "Lower Ring", initialAngle: 180, targetAngle: 315 },
            { label: "Inner Ring", initialAngle: 270, targetAngle: 135 }
          ]
        }
      ],
      mirrorNodes: [
        { id: "m1", x: 145, y: 300, size: 36, angleDeg: 45, targetAngleDeg: 135 },
        { id: "m2", x: 710, y: 300, size: 36, angleDeg: 135, targetAngleDeg: 270 },
        { id: "m3", x: 245, y: 165, size: 36, angleDeg: 315, targetAngleDeg: 45 }
      ],
      mirrorSwitches: [
        { id: "s1", x: 135, y: 378, mirrorId: "m1", label: "Port Mainmast Switch" },
        { id: "s2", x: 710, y: 378, mirrorId: "m2", label: "Starboard Mainmast Switch" },
        { id: "s3", x: 245, y: 218, mirrorId: "m3", label: "Topmast Switch" }
      ],
      ballastZones: [
        { x: 240, y: 452, w: 36, h: 36, minX: 220, maxX: 560, speed: 175, dir: 1 },
        { x: 810, y: 452, w: 34, h: 36, minX: 600, maxX: 940, speed: 165, dir: -1 },
        { x: 320, y: 290, w: 34, h: 36, minX: 315, maxX: 525, speed: 145, dir: 1 },
        { x: 650, y: 212, w: 32, h: 36, minX: 645, maxX: 815, speed: 130, dir: -1 },
        { x: 170, y: 200, w: 32, h: 36, minX: 165, maxX: 325, speed: 120, dir: 1 }
      ]
    },
    {
      id: 10,
      name: "Level 10: Zenith Observatory",
      dawnSeconds: 70,
      objective: "Set all 4 observatory mirrors, brave 5 ballasts, and triangulate!",
      spawn: { x: 48, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 280, h: 52, kind: "hull" },
        { x: 360, y: 488, w: 240, h: 52, kind: "hull" },
        { x: 680, y: 488, w: 280, h: 52, kind: "hull" },
        { x: 80, y: 396, w: 150, h: 18, kind: "deck" },
        { x: 730, y: 396, w: 150, h: 18, kind: "deck" },
        { x: 340, y: 318, w: 280, h: 18, kind: "deck" },
        { x: 120, y: 238, w: 160, h: 18, kind: "rigging" },
        { x: 680, y: 238, w: 160, h: 18, kind: "rigging" },
        { x: 395, y: 162, w: 170, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        {
          x: 480,
          y: 112,
          r: 26,
          label: "Zenith Observatory",
          rings: [
            { label: "Outer Ring", initialAngle: 30, targetAngle: 165 },
            { label: "Upper Ring", initialAngle: 150, targetAngle: 285 },
            { label: "Lower Ring", initialAngle: 270, targetAngle: 45 },
            { label: "Inner Ring", initialAngle: 90, targetAngle: 225 }
          ]
        }
      ],
      mirrorNodes: [
        { id: "m1", x: 150, y: 310, size: 36, angleDeg: 0, targetAngleDeg: 45 },
        { id: "m2", x: 810, y: 310, size: 36, angleDeg: 45, targetAngleDeg: 135 },
        { id: "m3", x: 200, y: 165, size: 36, angleDeg: 135, targetAngleDeg: 225 },
        { id: "m4", x: 760, y: 165, size: 36, angleDeg: 225, targetAngleDeg: 315 }
      ],
      mirrorSwitches: [
        { id: "s1", x: 145, y: 378, mirrorId: "m1", label: "Lower Port Switch" },
        { id: "s2", x: 805, y: 378, mirrorId: "m2", label: "Lower Starboard Switch" },
        { id: "s3", x: 195, y: 220, mirrorId: "m3", label: "Upper Port Switch" },
        { id: "s4", x: 765, y: 220, mirrorId: "m4", label: "Upper Starboard Switch" }
      ],
      ballastZones: [
        { x: 370, y: 452, w: 36, h: 36, minX: 365, maxX: 595, speed: 190, dir: 1 },
        { x: 700, y: 452, w: 36, h: 36, minX: 685, maxX: 945, speed: 175, dir: -1 },
        { x: 350, y: 282, w: 34, h: 36, minX: 345, maxX: 615, speed: 160, dir: 1 },
        { x: 130, y: 202, w: 32, h: 36, minX: 125, maxX: 275, speed: 135, dir: -1 },
        { x: 690, y: 202, w: 32, h: 36, minX: 685, maxX: 835, speed: 135, dir: 1 }
      ]
    }
  ];

  const input = {
    left: false,
    right: false,
    upPressed: false,
    downPressed: false,
    leftPressed: false,
    rightPressed: false,
    jumpPressed: false,
    interactPressed: false,
    pausePressed: false,
    restartPressed: false,
    campaignRestartPressed: false,
    mouse: {
      x: 0,
      y: 0,
      clicked: false
    }
  };

  const ASTROLABE_STEP_DEG = 15;
  const ASTROLABE_TOLERANCE_DEG = 10;
  const ASTROLABE_INTERACT_RANGE = 68;
  const MIRROR_STEP_DEG = 45;
  const SWITCH_INTERACT_RANGE = 52;
  const UNLOCK_STORAGE_KEY = "g0527_max_unlocked_level";
  const BEST_TIME_STORAGE_KEY = "g0527_best_campaign_time";

  function loadBestCampaignTime() {
    try {
      const val = parseFloat(localStorage.getItem(BEST_TIME_STORAGE_KEY));
      return Number.isFinite(val) && val > 0 ? val : null;
    } catch (_err) {
      return null;
    }
  }

  function saveBestCampaignTime(seconds) {
    try {
      localStorage.setItem(BEST_TIME_STORAGE_KEY, seconds.toFixed(2));
    } catch (_err) {
      // Ignore storage errors if unavailable
    }
  }

  function createCampaignStats() {
    return {
      totalTime: 0,
      totalDeaths: 0,
      levelTime: 0,
      levelDeaths: 0,
      levelsCompleted: 0,
      perLevel: {},
      bestTime: loadBestCampaignTime(),
      isReplay: false
    };
  }

  function loadMaxUnlockedLevel() {
    try {
      const val = parseInt(localStorage.getItem(UNLOCK_STORAGE_KEY), 10);
      return Number.isFinite(val) ? Math.max(1, Math.min(val, LEVELS.length)) : 1;
    } catch (_err) {
      return 1;
    }
  }

  function saveMaxUnlockedLevel(levelNum) {
    try {
      localStorage.setItem(UNLOCK_STORAGE_KEY, String(levelNum));
    } catch (_err) {
      // Ignore storage errors if unavailable
    }
  }

  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },
    playTone(freq, duration = 0.1, type = "sine", gainVal = 0.08, slideTo = null) {
      try {
        const ctxAudio = this.ensure();
        if (!ctxAudio) return;
        const now = ctxAudio.currentTime;
        const osc = ctxAudio.createOscillator();
        const gain = ctxAudio.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo !== null) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
        }
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(ctxAudio.destination);
        osc.start(now);
        osc.stop(now + duration);
      } catch (_err) {
        // Ignore audio errors if blocked or unsupported
      }
    },
    play(name) {
      if (this.muted) return;
      if (name === "jump") this.playTone(240, 0.11, "sine", 0.07, 380);
      else if (name === "land") this.playTone(130, 0.07, "triangle", 0.06, 85);
      else if (name === "rotate") this.playTone(420, 0.06, "triangle", 0.05, 480);
      else if (name === "ringAligned") this.playTone(520, 0.14, "sine", 0.08, 720);
      else if (name === "mirrorSwitch") this.playTone(340, 0.12, "triangle", 0.07, 510);
      else if (name === "ballastHit") this.playTone(150, 0.22, "sawtooth", 0.08, 65);
      else if (name === "levelComplete") this.playTone(440, 0.28, "sine", 0.09, 660);
      else if (name === "win") this.playTone(523, 0.36, "sine", 0.1, 784);
      else if (name === "lose") this.playTone(220, 0.35, "sawtooth", 0.08, 110);
      else if (name === "pause") this.playTone(300, 0.08, "sine", 0.05, 220);
      else if (name === "resume") this.playTone(260, 0.08, "sine", 0.05, 360);
      else if (name === "uiSelect") this.playTone(460, 0.07, "triangle", 0.05, 580);
    }
  };

  const gameState = {
    mode: GAME_STATES.MENU,
    levelIndex: 0,
    dawnRemaining: LEVELS[0].dawnSeconds,
    statusMessage: "",
    statusTimer: 0,
    player: createPlayer(LEVELS[0].spawn),
    astrolabe: {
      active: false,
      nearNode: false,
      selectedRing: 0,
      rings: [],
      triangulated: false
    },
    mirrors: [],
    nearSwitch: null,
    ballasts: [],
    maxUnlockedLevel: loadMaxUnlockedLevel(),
    showLevelSelect: false,
    ambientTime: 0,
    ambientParticles: createAmbientParticles(),
    stats: createCampaignStats()
  };

  function createAmbientParticles() {
    const list = [];
    for (let i = 0; i < 22; i++) {
      list.push({
        x: (i * 137 + 41) % CANVAS_WIDTH,
        y: (i * 89 + 23) % CANVAS_HEIGHT,
        r: 1.2 + (i % 3) * 0.7,
        speedY: 8 + (i % 4) * 4,
        speedX: ((i % 2 === 0 ? 1 : -1) * (3 + (i % 3) * 2)),
        alpha: 0.14 + (i % 4) * 0.04
      });
    }
    return list;
  }

  function updateAmbientEffects(dt) {
    gameState.ambientTime += dt;
    for (const pt of gameState.ambientParticles) {
      pt.y -= pt.speedY * dt;
      pt.x += pt.speedX * dt;
      if (pt.y < -4) pt.y = CANVAS_HEIGHT + 4;
      if (pt.x < -4) pt.x = CANVAS_WIDTH + 4;
      if (pt.x > CANVAS_WIDTH + 4) pt.x = -4;
    }
  }

  function createPlayer(spawn) {
    return {
      x: spawn.x,
      y: spawn.y,
      w: 28,
      h: 42,
      vx: 0,
      vy: 0,
      onGround: false,
      facing: 1,
      invulnTimer: 0,
      animTime: 0,
      landTimer: 0
    };
  }

  function getPlayerAnimState(p) {
    if (!p.onGround) {
      return p.vy < 0 ? "jump" : "fall";
    }
    if (p.landTimer > 0) {
      return "land";
    }
    if (Math.abs(p.vx) > 1) {
      return "walk";
    }
    return "idle";
  }

  function loadLevel(index) {
    const safeIndex = Math.max(0, Math.min(index, LEVELS.length - 1));
    const level = LEVELS[safeIndex];
    const node = level.astrolabeNodes[0];
    gameState.levelIndex = safeIndex;
    gameState.dawnRemaining = level.dawnSeconds;
    gameState.player = createPlayer(level.spawn);
    gameState.astrolabe = {
      active: false,
      nearNode: false,
      selectedRing: 0,
      rings: node
        ? node.rings.map((ring) => ({
            label: ring.label,
            angle: ring.initialAngle,
            targetAngle: ring.targetAngle
          }))
        : [],
      triangulated: false
    };
    gameState.mirrors = (level.mirrorNodes || []).map((mirror) => ({
      id: mirror.id,
      x: mirror.x,
      y: mirror.y,
      size: mirror.size,
      angleDeg: mirror.angleDeg,
      targetAngleDeg: mirror.targetAngleDeg
    }));
    gameState.nearSwitch = null;
    gameState.ballasts = (level.ballastZones || []).map((b) => ({
      x: b.x,
      y: b.y,
      w: b.w,
      h: b.h,
      minX: b.minX,
      maxX: b.maxX,
      speed: b.speed,
      dir: b.dir
    }));
    gameState.statusMessage = `${level.name} loaded`;
    gameState.statusTimer = 2.0;
    if (gameState.stats) {
      gameState.stats.levelTime = 0;
      gameState.stats.levelDeaths = 0;
    }
  }

  function startGame() {
    gameState.stats = createCampaignStats();
    loadLevel(0);
    gameState.mode = GAME_STATES.PLAYING;
  }

  function restartCurrentRun() {
    if (gameState.mode === GAME_STATES.MENU) {
      startGame();
      return;
    }
    loadLevel(gameState.levelIndex);
    gameState.mode = GAME_STATES.PLAYING;
  }

  function selectLevel(index) {
    const levelNum = index + 1;
    if (index < 0 || index >= LEVELS.length || levelNum > gameState.maxUnlockedLevel) {
      return false;
    }
    loadLevel(index);
    gameState.stats.isReplay = true;
    gameState.showLevelSelect = false;
    gameState.mode = GAME_STATES.PLAYING;
    audio.play("uiSelect");
    return true;
  }

  function restartCampaign() {
    gameState.stats = createCampaignStats();
    loadLevel(0);
    gameState.statusMessage = "";
    gameState.statusTimer = 0;
    gameState.mode = GAME_STATES.PLAYING;
  }

  function togglePause() {
    if (gameState.mode === GAME_STATES.PLAYING) {
      gameState.mode = GAME_STATES.PAUSED;
      audio.play("pause");
    } else if (gameState.mode === GAME_STATES.PAUSED) {
      gameState.mode = GAME_STATES.PLAYING;
      audio.play("resume");
    }
  }

  function advanceLevel() {
    if (gameState.levelIndex + 1 < LEVELS.length) {
      loadLevel(gameState.levelIndex + 1);
      gameState.mode = GAME_STATES.PLAYING;
    } else {
      gameState.mode = GAME_STATES.WON;
    }
  }

  function setStatus(message, duration = 2.0) {
    gameState.statusMessage = message;
    gameState.statusTimer = duration;
  }

  function bindEvents() {
    window.addEventListener("keydown", (event) => {
      audio.ensure();
      const code = event.code;

      if (code === "KeyM" && !event.repeat) {
        audio.muted = !audio.muted;
        setStatus(audio.muted ? "Audio muted (M)" : "Audio unmuted (M)", 1.2);
      } else if (code === "KeyA" || code === "ArrowLeft") {
        input.left = true;
        if (!event.repeat) {
          input.leftPressed = true;
        }
      } else if (code === "KeyD" || code === "ArrowRight") {
        input.right = true;
        if (!event.repeat) {
          input.rightPressed = true;
        }
      } else if (code === "KeyW" || code === "ArrowUp") {
        if (!event.repeat) {
          input.upPressed = true;
        }
      } else if (code === "KeyS" || code === "ArrowDown") {
        if (!event.repeat) {
          input.downPressed = true;
        }
      } else if (code === "Space") {
        event.preventDefault();
        if (!event.repeat) {
          input.jumpPressed = true;
        }
      } else if (code === "KeyE") {
        if (!event.repeat) {
          input.interactPressed = true;
        }
      } else if (code === "KeyP" || code === "Escape") {
        if (!event.repeat) {
          input.pausePressed = true;
        }
      } else if (code === "KeyR") {
        if (!event.repeat) {
          if (event.shiftKey) {
            input.campaignRestartPressed = true;
          } else {
            input.restartPressed = true;
          }
        }
      } else if (code === "Enter") {
        if (gameState.mode === GAME_STATES.MENU) {
          startGame();
        } else if (gameState.mode === GAME_STATES.PLAYING && gameState.astrolabe.active) {
        const layout = getAstrolabeModalLayout();
        for (let i = 0; i < layout.ringRects.length; i++) {
          if (pointInRect(input.mouse.x, input.mouse.y, layout.ringRects[i])) {
            gameState.astrolabe.selectedRing = i;
            break;
          }
        }
        if (pointInRect(input.mouse.x, input.mouse.y, layout.minusBtn)) {
          rotateSelectedRing(-ASTROLABE_STEP_DEG);
        } else if (pointInRect(input.mouse.x, input.mouse.y, layout.plusBtn)) {
          rotateSelectedRing(ASTROLABE_STEP_DEG);
        }
        input.mouse.clicked = false;
      } else if (gameState.mode === GAME_STATES.LEVEL_COMPLETE) {
          advanceLevel();
        } else if (gameState.mode === GAME_STATES.WON) {
          restartCampaign();
        }
      }
    });

    window.addEventListener("keyup", (event) => {
      const code = event.code;
      if (code === "KeyA" || code === "ArrowLeft") {
        input.left = false;
      } else if (code === "KeyD" || code === "ArrowRight") {
        input.right = false;
      }
    });

    canvas.addEventListener("mousemove", (event) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = CANVAS_WIDTH / rect.width;
      const scaleY = CANVAS_HEIGHT / rect.height;
      input.mouse.x = (event.clientX - rect.left) * scaleX;
      input.mouse.y = (event.clientY - rect.top) * scaleY;
    });

    canvas.addEventListener("mousedown", (event) => {
      audio.ensure();
      const rect = canvas.getBoundingClientRect();
      const scaleX = CANVAS_WIDTH / rect.width;
      const scaleY = CANVAS_HEIGHT / rect.height;
      input.mouse.x = (event.clientX - rect.left) * scaleX;
      input.mouse.y = (event.clientY - rect.top) * scaleY;
      input.mouse.clicked = true;
    });
  }

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function updatePlayer(dt, level) {
    const p = gameState.player;
    const wasOnGround = p.onGround;
    p.animTime += dt;
    if (p.landTimer > 0) {
      p.landTimer = Math.max(0, p.landTimer - dt);
    }

    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    p.vx = moveDir * PHYSICS.moveSpeed;
    if (moveDir !== 0) {
      p.facing = moveDir;
    }

    if (input.jumpPressed && p.onGround) {
      p.vy = PHYSICS.jumpVelocity;
      p.onGround = false;
      audio.play("jump");
    }

    p.vy = Math.min(p.vy + PHYSICS.gravity * dt, PHYSICS.maxFallSpeed);

    // Horizontal movement & platform collision
    p.x += p.vx * dt;
    if (p.x < 0) p.x = 0;
    if (p.x + p.w > CANVAS_WIDTH) p.x = CANVAS_WIDTH - p.w;

    for (const plat of level.platforms) {
      if (rectsOverlap(p, plat)) {
        if (p.vx > 0) {
          p.x = plat.x - p.w;
        } else if (p.vx < 0) {
          p.x = plat.x + plat.w;
        }
      }
    }

    // Vertical movement & platform collision
    p.y += p.vy * dt;
    p.onGround = false;

    for (const plat of level.platforms) {
      if (rectsOverlap(p, plat)) {
        if (p.vy > 0) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.onGround = true;
        } else if (p.vy < 0) {
          p.y = plat.y + plat.h;
          p.vy = 0;
        }
      }
    }

    // Screen top boundary
    if (p.y < 0) {
      p.y = 0;
      p.vy = 0;
    }

    if (!wasOnGround && p.onGround) {
      p.landTimer = 0.12;
      audio.play("land");
    }

    // Bottom boundary respawn/fall check
    if (p.y > CANVAS_HEIGHT + 20) {
      p.x = level.spawn.x;
      p.y = level.spawn.y;
      p.vx = 0;
      p.vy = 0;
      if (!gameState.stats.isReplay) {
        gameState.stats.totalDeaths += 1;
      }
      gameState.stats.levelDeaths += 1;
      setStatus("Fell below the hull — returned to deck.", 1.8);
    }
  }

  function wrapAngle(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function angleDiff(a, b) {
    const diff = Math.abs(wrapAngle(a) - wrapAngle(b));
    return Math.min(diff, 360 - diff);
  }

  function isRingAligned(ring) {
    return angleDiff(ring.angle, ring.targetAngle) <= ASTROLABE_TOLERANCE_DEG;
  }

  function isMirrorAligned(mirror) {
    return wrapAngle(mirror.angleDeg) === wrapAngle(mirror.targetAngleDeg);
  }

  function areAllMirrorsAligned() {
    return gameState.mirrors.every(isMirrorAligned);
  }

  function getStarlightBeamState(level) {
    const mirrors = gameState.mirrors;
    const astroNode = level && level.astrolabeNodes ? level.astrolabeNodes[0] : null;
    const segments = [];
    if (mirrors.length === 0) {
      return { segments, complete: false, triangulated: gameState.astrolabe.triangulated };
    }

    for (let i = 0; i < mirrors.length; i++) {
      if (!isMirrorAligned(mirrors[i])) {
        break;
      }
      const from = i === 0 ? { x: mirrors[0].x, y: 0 } : { x: mirrors[i - 1].x, y: mirrors[i - 1].y };
      segments.push({ from, to: { x: mirrors[i].x, y: mirrors[i].y } });
    }

    const complete = segments.length === mirrors.length && areAllMirrorsAligned();
    if (complete && astroNode) {
      const last = mirrors[mirrors.length - 1];
      segments.push({ from: { x: last.x, y: last.y }, to: { x: astroNode.x, y: astroNode.y } });
    }

    return { segments, complete, triangulated: gameState.astrolabe.triangulated };
  }

  function findNearestSwitch(level) {
    const switches = level.mirrorSwitches || [];
    const p = gameState.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h / 2;
    for (const sw of switches) {
      if (Math.hypot(px - sw.x, py - sw.y) <= SWITCH_INTERACT_RANGE) {
        return sw;
      }
    }
    return null;
  }

  function checkTriangulationComplete() {
    const astro = gameState.astrolabe;
    if (astro.triangulated || gameState.mode !== GAME_STATES.PLAYING) {
      return false;
    }
    if (astro.rings.length === 0 || !astro.rings.every(isRingAligned) || !areAllMirrorsAligned()) {
      return false;
    }
    astro.triangulated = true;
    astro.active = false;
    if (!gameState.stats.isReplay) {
      gameState.stats.perLevel[gameState.levelIndex] = {
        time: gameState.stats.levelTime,
        deaths: gameState.stats.levelDeaths
      };
      gameState.stats.levelsCompleted += 1;
    }
    setStatus("Star bearing successfully triangulated!", 2.5);
    if (gameState.levelIndex + 1 < LEVELS.length) {
      const nextUnlock = gameState.levelIndex + 2;
      if (nextUnlock > gameState.maxUnlockedLevel) {
        gameState.maxUnlockedLevel = nextUnlock;
        saveMaxUnlockedLevel(nextUnlock);
      }
      audio.play("levelComplete");
      gameState.mode = GAME_STATES.LEVEL_COMPLETE;
    } else {
      gameState.maxUnlockedLevel = LEVELS.length;
      saveMaxUnlockedLevel(LEVELS.length);
      if (
        !gameState.stats.isReplay &&
        (gameState.stats.bestTime === null || gameState.stats.totalTime < gameState.stats.bestTime)
      ) {
        gameState.stats.bestTime = gameState.stats.totalTime;
        saveBestCampaignTime(gameState.stats.bestTime);
      }
      audio.play("win");
      gameState.mode = GAME_STATES.WON;
    }
    return true;
  }

  function activateSwitch(sw) {
    const mirror = gameState.mirrors.find((m) => m.id === sw.mirrorId);
    if (!mirror) return;
    mirror.angleDeg = wrapAngle(mirror.angleDeg + MIRROR_STEP_DEG);
    audio.play("mirrorSwitch");
    const alignedText = isMirrorAligned(mirror) ? "Aligned!" : `Target: ${mirror.targetAngleDeg}°`;
    setStatus(`${sw.label}: Mirror rotated to ${mirror.angleDeg}° (${alignedText})`, 1.8);
    checkTriangulationComplete();
  }

  function getAstrolabeFeedback() {
    const rings = gameState.astrolabe.rings;
    if (rings.length === 0) return "";
    const alignedCount = rings.filter(isRingAligned).length;
    if (alignedCount === rings.length) {
      return "Star bearing successfully triangulated!";
    }
    if (alignedCount > 0) {
      return `Bearing partially aligned (${alignedCount}/${rings.length} rings)`;
    }
    return "Ring needs adjustment";
  }

  function isPlayerNearAstrolabe(level) {
    const node = level.astrolabeNodes[0];
    if (!node) return false;
    const p = gameState.player;
    const px = p.x + p.w / 2;
    const py = p.y + p.h / 2;
    return Math.hypot(px - node.x, py - node.y) <= ASTROLABE_INTERACT_RANGE;
  }

  function rotateSelectedRing(deltaDeg) {
    const astro = gameState.astrolabe;
    const rings = astro.rings;
    if (!astro.active || rings.length === 0) return;

    const selected = rings[astro.selectedRing];
    selected.angle = wrapAngle(selected.angle + deltaDeg);

    if (isRingAligned(selected)) {
      audio.play("ringAligned");
    } else {
      audio.play("rotate");
    }

    if (!checkTriangulationComplete()) {
      if (rings.every(isRingAligned) && !areAllMirrorsAligned()) {
        setStatus("Rings aligned, but mirror panels need rotation!", 1.8);
      } else {
        setStatus(getAstrolabeFeedback(), 1.2);
      }
    }
  }

  function getAstrolabeModalLayout() {
    const rings = gameState.astrolabe.rings;
    const panelW = 540;
    const panelH = 310;
    const panelX = (CANVAS_WIDTH - panelW) / 2;
    const panelY = (CANVAS_HEIGHT - panelH) / 2 + 12;
    const listX = panelX + 245;
    const compact = rings.length >= 4;
    let listY = panelY + (compact ? 64 : 76);
    const rowH = compact ? 38 : 46;
    const rowStep = compact ? 46 : 58;

    const ringRects = rings.map(() => {
      const rect = { x: listX, y: listY - 16, w: 272, h: rowH };
      listY += rowStep;
      return rect;
    });

    return {
      panelX,
      panelY,
      panelW,
      panelH,
      compact,
      ringRects,
      minusBtn: { x: panelX + 20, y: panelY + 240, w: 54, h: 26, label: "−15°" },
      plusBtn: { x: panelX + 82, y: panelY + 240, w: 54, h: 26, label: "+15°" }
    };
  }

  function updateAstrolabeInteraction() {
    const astro = gameState.astrolabe;
    const rings = astro.rings;
    if (rings.length === 0) return;

    if (input.upPressed) {
      astro.selectedRing = (astro.selectedRing - 1 + rings.length) % rings.length;
    }
    if (input.downPressed) {
      astro.selectedRing = (astro.selectedRing + 1) % rings.length;
    }

    if (input.leftPressed) {
      rotateSelectedRing(-ASTROLABE_STEP_DEG);
    }
    if (input.rightPressed) {
      rotateSelectedRing(ASTROLABE_STEP_DEG);
    }
  }

  const MENU_BUTTONS = {
    levelSelect: { x: 380, y: 394, w: 200, h: 36, label: "Level Select" },
    back: { x: 420, y: 412, w: 120, h: 32, label: "Back" }
  };

  function getLevelSelectCardRect(index) {
    const col = index % 2;
    const row = Math.floor(index / 2);
    return {
      x: 135 + col * 355,
      y: 148 + row * 50,
      w: 335,
      h: 40
    };
  }

  function handleInteractions(level) {
    gameState.astrolabe.nearNode = isPlayerNearAstrolabe(level);
    gameState.nearSwitch = gameState.astrolabe.active ? null : findNearestSwitch(level);

    if (input.interactPressed && gameState.mode === GAME_STATES.PLAYING) {
      if (gameState.astrolabe.active) {
        gameState.astrolabe.active = false;
        setStatus("Exited astrolabe alignment.", 1.2);
      } else if (gameState.nearSwitch) {
        activateSwitch(gameState.nearSwitch);
      } else if (gameState.astrolabe.nearNode) {
        gameState.astrolabe.active = true;
        gameState.astrolabe.selectedRing = 0;
        setStatus("Aligning astrolabe rings...", 1.5);
      } else {
        setStatus("Move closer to a switch or astrolabe to interact.", 1.2);
      }
    }

    if (input.mouse.clicked) {
      if (gameState.mode === GAME_STATES.MENU) {
        if (gameState.showLevelSelect) {
          if (pointInRect(input.mouse.x, input.mouse.y, MENU_BUTTONS.back)) {
            gameState.showLevelSelect = false;
          } else {
            for (let i = 0; i < LEVELS.length; i++) {
              if (pointInRect(input.mouse.x, input.mouse.y, getLevelSelectCardRect(i))) {
                selectLevel(i);
                break;
              }
            }
          }
        } else if (pointInRect(input.mouse.x, input.mouse.y, MENU_BUTTONS.levelSelect)) {
          gameState.showLevelSelect = true;
        } else {
          startGame();
        }
      } else if (gameState.mode === GAME_STATES.PLAYING && gameState.astrolabe.active) {
        const layout = getAstrolabeModalLayout();
        for (let i = 0; i < layout.ringRects.length; i++) {
          if (pointInRect(input.mouse.x, input.mouse.y, layout.ringRects[i])) {
            gameState.astrolabe.selectedRing = i;
            break;
          }
        }
        if (pointInRect(input.mouse.x, input.mouse.y, layout.minusBtn)) {
          rotateSelectedRing(-ASTROLABE_STEP_DEG);
        } else if (pointInRect(input.mouse.x, input.mouse.y, layout.plusBtn)) {
          rotateSelectedRing(ASTROLABE_STEP_DEG);
        }
        input.mouse.clicked = false;
      } else if (gameState.mode === GAME_STATES.LEVEL_COMPLETE) {
        advanceLevel();
      }
    }
  }

  function updateBallasts(dt, level) {
    const p = gameState.player;
    if (p.invulnTimer > 0) {
      p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    }

    for (const b of gameState.ballasts) {
      b.x += b.speed * b.dir * dt;
      if (b.x <= b.minX) {
        b.x = b.minX;
        b.dir = 1;
      } else if (b.x + b.w >= b.maxX) {
        b.x = b.maxX - b.w;
        b.dir = -1;
      }

      if (p.invulnTimer <= 0 && rectsOverlap(p, b)) {
        p.x = level.spawn.x;
        p.y = level.spawn.y;
        p.vx = 0;
        p.vy = 0;
        p.invulnTimer = 1.2;
        gameState.astrolabe.active = false;
        if (!gameState.stats.isReplay) {
          gameState.stats.totalDeaths += 1;
        }
        gameState.stats.levelDeaths += 1;
        audio.play("ballastHit");
        setStatus("Hit by shifting cannon ballast! Returned to deck.", 1.8);
      }
    }
  }

  const PAUSE_BUTTONS = {
    resume: { x: 265, y: 318, w: 185, h: 38, label: "Resume (P / Esc)" },
    restart: { x: 475, y: 318, w: 220, h: 38, label: "Restart Current Level (R)" }
  };

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  function update(dt) {
    if (input.pausePressed) {
      togglePause();
    }

    if (gameState.mode === GAME_STATES.PAUSED && input.mouse.clicked) {
      if (pointInRect(input.mouse.x, input.mouse.y, PAUSE_BUTTONS.resume)) {
        togglePause();
      } else if (pointInRect(input.mouse.x, input.mouse.y, PAUSE_BUTTONS.restart)) {
        restartCurrentRun();
      }
      input.mouse.clicked = false;
    }

    if (input.campaignRestartPressed) {
      restartCampaign();
    } else if (input.restartPressed) {
      restartCurrentRun();
    }

    const level = LEVELS[gameState.levelIndex];

    if (gameState.statusTimer > 0 && gameState.mode !== GAME_STATES.PAUSED) {
      gameState.statusTimer = Math.max(0, gameState.statusTimer - dt);
    }

    if (gameState.mode !== GAME_STATES.PAUSED) {
      handleInteractions(level);
    }

    if (gameState.mode === GAME_STATES.PLAYING) {
      updateAmbientEffects(dt);
      if (!gameState.stats.isReplay) {
        gameState.stats.totalTime += dt;
      }
      gameState.stats.levelTime += dt;
      gameState.dawnRemaining = Math.max(0, gameState.dawnRemaining - dt);
      if (gameState.dawnRemaining <= 0) {
        gameState.astrolabe.active = false;
        audio.play("lose");
        gameState.mode = GAME_STATES.LOST;
      } else {
        updateBallasts(dt, level);
        if (gameState.astrolabe.active) {
          updateAstrolabeInteraction();
        } else {
          updatePlayer(dt, level);
        }
      }
    }

    // Clear one-frame edge triggers
    input.upPressed = false;
    input.downPressed = false;
    input.leftPressed = false;
    input.rightPressed = false;
    input.jumpPressed = false;
    input.interactPressed = false;
    input.pausePressed = false;
    input.restartPressed = false;
    input.campaignRestartPressed = false;
    input.mouse.clicked = false;
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    grad.addColorStop(0, "#0b2436");
    grad.addColorStop(0.55, "#071825");
    grad.addColorStop(1, "#030b12");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle underwater light shafts
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const x = 140 + i * 230;
      const beamGrad = ctx.createLinearGradient(x, 0, x - 90, CANVAS_HEIGHT);
      beamGrad.addColorStop(0, "rgba(127, 212, 230, 0.07)");
      beamGrad.addColorStop(1, "rgba(127, 212, 230, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(x - 35, 0);
      ctx.lineTo(x + 45, 0);
      ctx.lineTo(x - 40, CANVAS_HEIGHT);
      ctx.lineTo(x - 135, CANVAS_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Subtle sunken rigging lines with gentle sway
    ctx.strokeStyle = "rgba(182, 152, 102, 0.14)";
    ctx.lineWidth = 1.5;
    for (let x = 120; x < CANVAS_WIDTH; x += 220) {
      const sway = Math.sin(gameState.ambientTime * 0.9 + x * 0.01) * 4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - 45 + sway, CANVAS_HEIGHT);
      ctx.stroke();
    }

    // Subtle floating underwater dust motes
    ctx.save();
    for (const pt of gameState.ambientParticles) {
      ctx.fillStyle = `rgba(195, 230, 240, ${pt.alpha})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStarlightBeams(level) {
    const beam = getStarlightBeamState(level);
    if (beam.segments.length === 0) return;

    const t = gameState.mode === GAME_STATES.PAUSED ? 0 : (performance.now() * 0.0008) % 1;
    ctx.save();
    for (const seg of beam.segments) {
      ctx.strokeStyle = beam.triangulated
        ? "rgba(255, 224, 140, 0.55)"
        : "rgba(127, 212, 230, 0.35)";
      ctx.lineWidth = beam.triangulated ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(seg.from.x, seg.from.y);
      ctx.lineTo(seg.to.x, seg.to.y);
      ctx.stroke();

      ctx.strokeStyle = beam.triangulated ? "#fff6d6" : "rgba(235, 248, 255, 0.85)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(seg.from.x, seg.from.y);
      ctx.lineTo(seg.to.x, seg.to.y);
      ctx.stroke();

      // Travelling starlight mote
      const mx = seg.from.x + (seg.to.x - seg.from.x) * t;
      const my = seg.from.y + (seg.to.y - seg.from.y) * t;
      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.arc(mx, my, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLevel(level) {
    drawStarlightBeams(level);
    for (const plat of level.platforms) {
      if (plat.kind === "hull") {
        ctx.fillStyle = "#3f2b1d";
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = "#62432b";
        ctx.fillRect(plat.x, plat.y, plat.w, 6);
      } else if (plat.kind === "deck") {
        ctx.fillStyle = "#5c3f28";
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.strokeStyle = "#8a6642";
        ctx.lineWidth = 2;
        ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
      } else {
        ctx.fillStyle = "#4d4033";
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.fillStyle = "#9b7e56";
        ctx.fillRect(plat.x, plat.y, plat.w, 3);
      }
    }

    // Astrolabe rings in world
    for (const node of level.astrolabeNodes) {
      const rings = gameState.astrolabe.rings;
      const ringCount = rings.length || 2;
      ctx.save();
      for (let i = 0; i < ringCount; i++) {
        const ringRadius = node.r * (1 - i * 0.26);
        const ring = rings[i];
        const aligned = ring ? isRingAligned(ring) : false;
        ctx.strokeStyle = aligned ? "#5fe39d" : "#d9b25f";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(node.x, node.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        if (ring) {
          const rad = ((ring.angle - 90) * Math.PI) / 180;
          const nx = node.x + Math.cos(rad) * ringRadius;
          const ny = node.y + Math.sin(rad) * ringRadius;
          ctx.fillStyle = aligned ? "#5fe39d" : "#ffd27a";
          ctx.beginPath();
          ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (
        gameState.mode === GAME_STATES.PLAYING &&
        gameState.astrolabe.nearNode &&
        !gameState.astrolabe.active
      ) {
        ctx.fillStyle = "rgba(5, 14, 22, 0.88)";
        ctx.fillRect(node.x - 74, node.y - node.r - 32, 148, 22);
        ctx.strokeStyle = "#d9b25f";
        ctx.lineWidth = 1;
        ctx.strokeRect(node.x - 74, node.y - node.r - 32, 148, 22);
        ctx.fillStyle = "#f4e6c8";
        ctx.font = "bold 12px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("[E] Align Astrolabe", node.x, node.y - node.r - 17);
        ctx.textAlign = "left";
      }
      ctx.restore();
    }

    // Mirror panels (from live gameState.mirrors)
    for (const mirror of gameState.mirrors) {
      const aligned = isMirrorAligned(mirror);
      ctx.save();
      ctx.translate(mirror.x, mirror.y);
      ctx.rotate((mirror.angleDeg * Math.PI) / 180);
      ctx.fillStyle = aligned ? "#5fe39d" : "#7fd4e6";
      ctx.fillRect(-mirror.size / 2, -4, mirror.size, 8);
      ctx.strokeStyle = aligned ? "#b8ffd8" : "#d9b25f";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-mirror.size / 2, -4, mirror.size, 8);
      ctx.restore();

      ctx.fillStyle = aligned ? "#5fe39d" : "#ffd27a";
      ctx.font = "11px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${mirror.angleDeg}°/${mirror.targetAngleDeg}°`, mirror.x, mirror.y + 24);
      ctx.textAlign = "left";
    }

    // Mirror switches
    for (const sw of level.mirrorSwitches || []) {
      const isNear = gameState.nearSwitch && gameState.nearSwitch.id === sw.id;
      ctx.save();
      ctx.fillStyle = isNear ? "#ffd27a" : "#9b7e56";
      ctx.fillRect(sw.x - 8, sw.y - 10, 16, 20);
      ctx.strokeStyle = "#f2e5c9";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sw.x - 8, sw.y - 10, 16, 20);

      if (isNear && gameState.mode === GAME_STATES.PLAYING && !gameState.astrolabe.active) {
        ctx.fillStyle = "rgba(5, 14, 22, 0.88)";
        ctx.fillRect(sw.x - 84, sw.y - 42, 168, 22);
        ctx.strokeStyle = "#d9b25f";
        ctx.lineWidth = 1;
        ctx.strokeRect(sw.x - 84, sw.y - 42, 168, 22);
        ctx.fillStyle = "#f4e6c8";
        ctx.font = "bold 12px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("[E] Rotate Mirror (+45°)", sw.x, sw.y - 27);
        ctx.textAlign = "left";
      }
      ctx.restore();
    }

    // Moving cannon ballast hazards
    for (const b of gameState.ballasts) {
      ctx.save();
      ctx.fillStyle = "#2b2f36";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = "#d96b43";
      ctx.lineWidth = 2;
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      // Brass/iron band and direction indicator
      ctx.fillStyle = "#8a5a36";
      ctx.fillRect(b.x + 3, b.y + b.h / 2 - 3, b.w - 6, 6);
      ctx.fillStyle = "#ff8559";
      const arrowX = b.dir > 0 ? b.x + b.w - 8 : b.x + 8;
      ctx.beginPath();
      ctx.arc(arrowX, b.y + 8, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPlayer() {
    const p = gameState.player;
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 12) % 2 === 0) {
      return;
    }
    const anim = getPlayerAnimState(p);
    let scaleX = 1;
    let scaleY = 1;
    let bobY = 0;
    let stride = 0;

    if (anim === "idle") {
      bobY = Math.sin(p.animTime * 3) * 1;
    } else if (anim === "walk") {
      stride = Math.sin(p.animTime * 14) * 3;
      bobY = -Math.abs(Math.sin(p.animTime * 14)) * 1.5;
    } else if (anim === "jump") {
      scaleX = 0.94;
      scaleY = 1.06;
    } else if (anim === "fall") {
      scaleX = 0.96;
      scaleY = 1.04;
    } else if (anim === "land") {
      scaleX = 1.12;
      scaleY = 0.88;
    }

    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h);
    ctx.scale(scaleX, scaleY);
    const rx = -p.w / 2;
    const ry = -p.h + bobY;

    ctx.fillStyle = "#d99b43";
    ctx.fillRect(rx, ry, p.w, p.h - 4);

    // Animated boots/legs
    ctx.fillStyle = "#5c3f28";
    ctx.fillRect(rx + 4 + stride, ry + p.h - 6, 7, 6);
    ctx.fillRect(rx + p.w - 11 - stride, ry + p.h - 6, 7, 6);

    // Simple navigator coat & visor detail
    ctx.fillStyle = "#22384a";
    ctx.fillRect(rx + 4, ry + 14, p.w - 8, p.h - 20);

    ctx.fillStyle = "#f4e6c8";
    const eyeX = p.facing >= 0 ? rx + p.w - 10 : rx + 4;
    ctx.fillRect(eyeX, ry + 6, 6, 5);
    ctx.restore();
  }

  function drawBrassFrame(x, y, w, h, accent = "#d4af63") {
    ctx.fillStyle = "rgba(5, 16, 26, 0.9)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = "rgba(212, 175, 99, 0.28)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);

    // Corner brass rivets
    ctx.fillStyle = accent;
    const r = 2.2;
    ctx.fillRect(x + 6, y + 6, r * 2, r * 2);
    ctx.fillRect(x + w - 10, y + 6, r * 2, r * 2);
    ctx.fillRect(x + 6, y + h - 10, r * 2, r * 2);
    ctx.fillRect(x + w - 10, y + h - 10, r * 2, r * 2);
  }

  function drawHUD(level) {
    ctx.save();
    drawBrassFrame(14, 10, CANVAS_WIDTH - 28, 62, "rgba(212, 175, 99, 0.65)");

    ctx.fillStyle = "#d4af63";
    ctx.font = "bold 12px Georgia, serif";
    ctx.fillText("GALLEON ASTROLABE", 30, 29);

    ctx.fillStyle = "#f2e5c9";
    ctx.font = "bold 15px Georgia, serif";
    ctx.fillText(`(${gameState.levelIndex + 1}/${LEVELS.length})  ${level.name}`, 185, 29);

    ctx.fillStyle = "#c9bfa8";
    ctx.font = "12px Trebuchet MS, sans-serif";
    ctx.fillText(`Objective: ${level.objective}`, 30, 53);

    const rings = gameState.astrolabe.rings;
    const alignedRings = rings.filter(isRingAligned).length;
    const mirrors = gameState.mirrors;
    const alignedMirrors = mirrors.filter(isMirrorAligned).length;

    ctx.textAlign = "right";
    ctx.fillStyle = alignedRings === rings.length ? "#5fe39d" : "#e6dcc6";
    ctx.font = "bold 13px Trebuchet MS, sans-serif";
    ctx.fillText(`Rings: ${alignedRings}/${rings.length}`, CANVAS_WIDTH - 148, 29);

    ctx.fillStyle = alignedMirrors === mirrors.length ? "#5fe39d" : "#e6dcc6";
    ctx.fillText(`Mirrors: ${alignedMirrors}/${mirrors.length}`, CANVAS_WIDTH - 148, 53);

    const seconds = Math.ceil(gameState.dawnRemaining);
    const urgent = seconds <= 15;
    const pulse = urgent ? 0.72 + 0.28 * Math.sin(performance.now() * 0.01) : 1;
    ctx.fillStyle = urgent ? `rgba(255, 122, 107, ${pulse})` : "#ffd27a";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText(`Dawn: ${seconds}s`, CANVAS_WIDTH - 30, 36);

    ctx.fillStyle = audio.muted ? "#8a9ba8" : "#c9bfa8";
    ctx.font = "11px Trebuchet MS, sans-serif";
    ctx.fillText(`[M] Sound: ${audio.muted ? "OFF" : "ON"}`, CANVAS_WIDTH - 30, 55);
    ctx.textAlign = "left";

    if (gameState.statusTimer > 0 && gameState.statusMessage) {
      drawBrassFrame(CANVAS_WIDTH / 2 - 235, 78, 470, 28, "rgba(212, 175, 99, 0.5)");
      ctx.fillStyle = "#f2e5c9";
      ctx.font = "13px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(gameState.statusMessage, CANVAS_WIDTH / 2, 96);
      ctx.textAlign = "left";
    }
    ctx.restore();
  }

  function drawOverlay(title, subtitle, prompt, accentColor = "#d4af63", showEmblem = false) {
    ctx.save();
    ctx.fillStyle = "rgba(3, 10, 16, 0.8)";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (showEmblem) {
      const t = performance.now() * 0.0004;
      ctx.save();
      ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
      ctx.rotate(t);
      ctx.strokeStyle = "rgba(212, 175, 99, 0.14)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 190, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 145, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const boxW = 720;
    const boxH = 220;
    const boxX = (CANVAS_WIDTH - boxW) / 2;
    const boxY = (CANVAS_HEIGHT - boxH) / 2;

    drawBrassFrame(boxX, boxY, boxW, boxH, accentColor);

    ctx.textAlign = "center";
    ctx.fillStyle = accentColor;
    ctx.font = "bold 32px Georgia, serif";
    ctx.fillText(title, CANVAS_WIDTH / 2, boxY + 68);

    ctx.fillStyle = "#f2e5c9";
    ctx.font = "17px Trebuchet MS, sans-serif";
    ctx.fillText(subtitle, CANVAS_WIDTH / 2, boxY + 116);

    ctx.fillStyle = "#b8cad8";
    ctx.font = "14px Trebuchet MS, sans-serif";
    ctx.fillText(prompt, CANVAS_WIDTH / 2, boxY + 168);
    ctx.textAlign = "left";
    ctx.restore();
  }

  function drawAstrolabeModal() {
    const astro = gameState.astrolabe;
    const rings = astro.rings;
    const layout = getAstrolabeModalLayout();
    const { panelX, panelY, panelW, panelH, compact, ringRects, minusBtn, plusBtn } = layout;

    ctx.save();
    ctx.fillStyle = "rgba(4, 13, 21, 0.92)";
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = "#d9b25f";
    ctx.lineWidth = 2;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    ctx.fillStyle = "#f4d48c";
    ctx.font = "bold 18px Trebuchet MS, sans-serif";
    ctx.fillText("ASTROLABE STAR-BEARING ALIGNMENT", panelX + 20, panelY + 30);

    // Dial on the left
    const dialX = panelX + 120;
    const dialY = panelY + 148;
    const maxR = 80;

    rings.forEach((ring, idx) => {
      const r = maxR - idx * 21;
      const selected = idx === astro.selectedRing;
      const aligned = isRingAligned(ring);

      // Target bearing tick
      const targetRad = ((ring.targetAngle - 90) * Math.PI) / 180;
      ctx.strokeStyle = "rgba(255, 210, 122, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dialX + Math.cos(targetRad) * (r - 8), dialY + Math.sin(targetRad) * (r - 8));
      ctx.lineTo(dialX + Math.cos(targetRad) * (r + 8), dialY + Math.sin(targetRad) * (r + 8));
      ctx.stroke();

      // Ring circle
      ctx.strokeStyle = aligned
        ? "#5fe39d"
        : selected
          ? "#6be0ff"
          : "#c88d4b";
      ctx.lineWidth = selected ? 4.5 : 2.5;
      ctx.beginPath();
      ctx.arc(dialX, dialY, r, 0, Math.PI * 2);
      ctx.stroke();

      // Current angle marker
      const curRad = ((ring.angle - 90) * Math.PI) / 180;
      const mx = dialX + Math.cos(curRad) * r;
      const my = dialY + Math.sin(curRad) * r;
      ctx.fillStyle = aligned ? "#5fe39d" : selected ? "#6be0ff" : "#ffd27a";
      ctx.beginPath();
      ctx.arc(mx, my, selected ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Ring readout on the right
    rings.forEach((ring, idx) => {
      const rect = ringRects[idx];
      const selected = idx === astro.selectedRing;
      const hovered = pointInRect(input.mouse.x, input.mouse.y, rect);
      const aligned = isRingAligned(ring);

      ctx.fillStyle = selected
        ? "rgba(107, 224, 255, 0.16)"
        : hovered
          ? "rgba(212, 175, 99, 0.1)"
          : "rgba(255, 255, 255, 0.03)";
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      if (selected || hovered) {
        ctx.strokeStyle = selected ? "#6be0ff" : "#d4af63";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
      }

      ctx.fillStyle = selected ? "#6be0ff" : "#e6dcc6";
      ctx.font = compact ? "bold 13px Trebuchet MS, sans-serif" : "bold 14px Trebuchet MS, sans-serif";
      ctx.fillText(`${selected ? "▶ " : ""}${ring.label}`, rect.x + 10, rect.y + 16);

      ctx.fillStyle = aligned ? "#5fe39d" : "#ffd27a";
      ctx.font = compact ? "12px Trebuchet MS, sans-serif" : "13px Trebuchet MS, sans-serif";
      const statusText = aligned ? "Ring aligned" : "Ring needs adjustment";
      ctx.fillText(
        `Current: ${ring.angle}°  |  Target: ${ring.targetAngle}°  (${statusText})`,
        rect.x + 10,
        rect.y + (compact ? 32 : 35)
      );
    });

    // Clickable -15° / +15° rotation buttons
    for (const btn of [minusBtn, plusBtn]) {
      const hovered = pointInRect(input.mouse.x, input.mouse.y, btn);
      ctx.fillStyle = hovered ? "rgba(212, 175, 99, 0.25)" : "rgba(9, 28, 42, 0.95)";
      ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
      ctx.strokeStyle = hovered ? "#ffd27a" : "#d4af63";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
      ctx.fillStyle = "#f2e5c9";
      ctx.font = "bold 12px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + 17);
      ctx.textAlign = "left";
    }

    ctx.fillStyle = "#b8cad8";
    ctx.font = "13px Trebuchet MS, sans-serif";
    ctx.fillText(getAstrolabeFeedback(), panelX + 20, panelY + panelH - 30);

    ctx.fillStyle = "#8fb4cc";
    ctx.font = "12px Trebuchet MS, sans-serif";
    ctx.fillText(
      "Click / W,S: Select Ring   |   + / − or A,D: Rotate 15°   |   E: Exit",
      panelX + 20,
      panelY + panelH - 12
    );
    ctx.restore();
  }

  function render() {
    drawBackground();
    const level = LEVELS[gameState.levelIndex];

    if (gameState.mode === GAME_STATES.MENU) {
      drawLevel(LEVELS[0]);
      if (gameState.showLevelSelect) {
        ctx.save();
        ctx.fillStyle = "rgba(3, 10, 16, 0.85)";
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        drawBrassFrame(110, 95, 740, 365, "#d4af63");
        ctx.fillStyle = "#d4af63";
        ctx.font = "bold 22px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("SELECT DECK (LEVELS 1–10)", CANVAS_WIDTH / 2, 132);
        ctx.textAlign = "left";

        for (let i = 0; i < LEVELS.length; i++) {
          const rect = getLevelSelectCardRect(i);
          const unlocked = i + 1 <= gameState.maxUnlockedLevel;
          const hovered = unlocked && pointInRect(input.mouse.x, input.mouse.y, rect);
          ctx.fillStyle = unlocked
            ? hovered
              ? "rgba(212, 175, 99, 0.24)"
              : "rgba(9, 28, 42, 0.95)"
            : "rgba(12, 18, 24, 0.7)";
          ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
          ctx.strokeStyle = unlocked ? (hovered ? "#ffd27a" : "#d4af63") : "rgba(120, 130, 140, 0.35)";
          ctx.lineWidth = 1.2;
          ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

          ctx.fillStyle = unlocked ? "#f2e5c9" : "#6c7a86";
          ctx.font = "bold 13px Trebuchet MS, sans-serif";
          ctx.fillText(LEVELS[i].name, rect.x + 12, rect.y + 24);

          ctx.textAlign = "right";
          ctx.fillStyle = unlocked ? "#5fe39d" : "#6c7a86";
          ctx.font = "12px Trebuchet MS, sans-serif";
          ctx.fillText(unlocked ? "Unlocked" : "Locked", rect.x + rect.w - 12, rect.y + 24);
          ctx.textAlign = "left";
        }

        const backBtn = MENU_BUTTONS.back;
        const backHover = pointInRect(input.mouse.x, input.mouse.y, backBtn);
        ctx.fillStyle = backHover ? "rgba(212, 175, 99, 0.25)" : "rgba(9, 28, 42, 0.95)";
        ctx.fillRect(backBtn.x, backBtn.y, backBtn.w, backBtn.h);
        ctx.strokeStyle = "#d4af63";
        ctx.strokeRect(backBtn.x, backBtn.y, backBtn.w, backBtn.h);
        ctx.fillStyle = "#f2e5c9";
        ctx.font = "bold 13px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(backBtn.label, backBtn.x + backBtn.w / 2, backBtn.y + 21);
        ctx.restore();
      } else {
        drawOverlay(
          "G0527 – GALLEON ASTROLABE",
          "Chart the sunken decks and triangulate star bearings before dawn.",
          "ENTER / Click: Begin  |  A/D: Move  |  Space: Jump  |  E: Interact  |  R: Restart  |  M: Sound",
          "#d4af63",
          true
        );
        const btn = MENU_BUTTONS.levelSelect;
        const hovered = pointInRect(input.mouse.x, input.mouse.y, btn);
        ctx.save();
        ctx.fillStyle = hovered ? "rgba(212, 175, 99, 0.25)" : "rgba(9, 28, 42, 0.95)";
        ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
        ctx.strokeStyle = hovered ? "#ffd27a" : "#d4af63";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
        ctx.fillStyle = "#f2e5c9";
        ctx.font = "bold 13px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + 23);
        ctx.restore();
      }
      return;
    }

    drawLevel(level);
    drawPlayer();
    drawHUD(level);

    if (gameState.mode === GAME_STATES.PLAYING && gameState.astrolabe.active) {
      drawAstrolabeModal();
    }

    if (gameState.mode === GAME_STATES.PAUSED) {
      drawOverlay(
        "PAUSED",
        `${level.name} — Navigation Halted.`,
        "M: Toggle Sound",
        "#d4af63"
      );
      for (const btn of [PAUSE_BUTTONS.resume, PAUSE_BUTTONS.restart]) {
        const hovered = pointInRect(input.mouse.x, input.mouse.y, btn);
        ctx.save();
        ctx.fillStyle = hovered ? "rgba(212, 175, 99, 0.25)" : "rgba(9, 28, 42, 0.95)";
        ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
        ctx.strokeStyle = hovered ? "#ffd27a" : "#d4af63";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);
        ctx.fillStyle = "#f2e5c9";
        ctx.font = "bold 13px Trebuchet MS, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + 24);
        ctx.restore();
      }
    } else if (gameState.mode === GAME_STATES.LEVEL_COMPLETE) {
      drawOverlay(
        "DECK ALIGNED",
        `${level.name} complete (${gameState.levelIndex + 1}/${LEVELS.length}).`,
        "Press ENTER or Click to sail to the next deck.",
        "#5fe39d"
      );
    } else if (gameState.mode === GAME_STATES.WON) {
      const totalStr = gameState.stats.totalTime.toFixed(1);
      const bestStr = gameState.stats.bestTime !== null ? `${gameState.stats.bestTime.toFixed(1)}s` : `${totalStr}s`;
      drawOverlay(
        "ZENITH TRIANGULATED — VOYAGE COMPLETE",
        `Time: ${totalStr}s  |  Best: ${bestStr}  |  Deaths: ${gameState.stats.totalDeaths}  |  Decks: ${gameState.stats.levelsCompleted}/10`,
        "Enter: New Campaign   |   R: Replay Final Deck   |   Shift+R: Restart Campaign",
        "#ffd27a",
        true
      );
    } else if (gameState.mode === GAME_STATES.LOST) {
      drawOverlay(
        "DAWN HAS BROKEN",
        "The stars faded before the bearings were aligned.",
        "Press R to chart a fresh attempt.",
        "#ff7a6b"
      );
    }
  }

  let lastTimestamp = 0;

  function gameLoop(timestamp) {
    if (!lastTimestamp) {
      lastTimestamp = timestamp;
    }
    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const dt = Math.min(rawDt, MAX_DELTA_TIME);

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  bindEvents();
  requestAnimationFrame(gameLoop);
})();
