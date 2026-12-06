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
      objective: "Reach the upper rigging deck and align the astrolabe (E / Click).",
      spawn: { x: 70, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 960, h: 52, kind: "hull" },
        { x: 140, y: 392, w: 190, h: 20, kind: "deck" },
        { x: 400, y: 320, w: 200, h: 20, kind: "deck" },
        { x: 670, y: 245, w: 210, h: 20, kind: "deck" },
        { x: 220, y: 205, w: 150, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        { x: 760, y: 195, r: 22, label: "Main Ring" }
      ],
      mirrorNodes: [],
      ballastZones: []
    },
    {
      id: 2,
      name: "Level 2: Gun-Deck Finale",
      dawnSeconds: 90,
      objective: "Navigate the split decks, rotate mirrors, and triangulate before dawn.",
      spawn: { x: 56, y: 420 },
      platforms: [
        { x: 0, y: 488, w: 300, h: 52, kind: "hull" },
        { x: 380, y: 488, w: 220, h: 52, kind: "hull" },
        { x: 680, y: 488, w: 280, h: 52, kind: "hull" },
        { x: 110, y: 375, w: 160, h: 18, kind: "deck" },
        { x: 360, y: 310, w: 220, h: 18, kind: "deck" },
        { x: 660, y: 355, w: 180, h: 18, kind: "deck" },
        { x: 720, y: 215, w: 180, h: 18, kind: "rigging" },
        { x: 420, y: 175, w: 160, h: 18, kind: "rigging" },
        { x: 120, y: 200, w: 160, h: 18, kind: "rigging" }
      ],
      astrolabeNodes: [
        { x: 495, y: 125, r: 22, label: "Zenith Ring" }
      ],
      mirrorNodes: [
        { x: 200, y: 155, size: 28, angleDeg: 45 },
        { x: 805, y: 170, size: 28, angleDeg: 135 }
      ],
      ballastZones: [
        { x: 430, y: 448, w: 48, h: 36 }
      ]
    }
  ];

  const input = {
    left: false,
    right: false,
    jumpPressed: false,
    interactPressed: false,
    restartPressed: false,
    mouse: {
      x: 0,
      y: 0,
      clicked: false
    }
  };

  const gameState = {
    mode: GAME_STATES.MENU,
    levelIndex: 0,
    dawnRemaining: LEVELS[0].dawnSeconds,
    statusMessage: "",
    statusTimer: 0,
    player: createPlayer(LEVELS[0].spawn)
  };

  function createPlayer(spawn) {
    return {
      x: spawn.x,
      y: spawn.y,
      w: 28,
      h: 42,
      vx: 0,
      vy: 0,
      onGround: false,
      facing: 1
    };
  }

  function loadLevel(index) {
    const safeIndex = Math.max(0, Math.min(index, LEVELS.length - 1));
    const level = LEVELS[safeIndex];
    gameState.levelIndex = safeIndex;
    gameState.dawnRemaining = level.dawnSeconds;
    gameState.player = createPlayer(level.spawn);
    gameState.statusMessage = `${level.name} loaded`;
    gameState.statusTimer = 2.0;
  }

  function startGame() {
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
      const code = event.code;

      if (code === "KeyA" || code === "ArrowLeft") {
        input.left = true;
      } else if (code === "KeyD" || code === "ArrowRight") {
        input.right = true;
      } else if (code === "Space") {
        event.preventDefault();
        if (!event.repeat) {
          input.jumpPressed = true;
        }
      } else if (code === "KeyE") {
        if (!event.repeat) {
          input.interactPressed = true;
        }
      } else if (code === "KeyR") {
        if (!event.repeat) {
          input.restartPressed = true;
        }
      } else if (code === "Enter") {
        if (gameState.mode === GAME_STATES.MENU) {
          startGame();
        } else if (gameState.mode === GAME_STATES.LEVEL_COMPLETE) {
          advanceLevel();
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

    // Bottom boundary respawn/fall check
    if (p.y > CANVAS_HEIGHT + 20) {
      p.x = level.spawn.x;
      p.y = level.spawn.y;
      p.vx = 0;
      p.vy = 0;
      setStatus("Fell below the hull — returned to deck.", 1.8);
    }
  }

  function handleInteractions(level) {
    if (input.interactPressed) {
      setStatus("Interact pressed (E) — astrolabe & mirror hooks ready.", 1.5);
    }

    if (input.mouse.clicked) {
      if (gameState.mode === GAME_STATES.MENU) {
        startGame();
      } else if (gameState.mode === GAME_STATES.LEVEL_COMPLETE) {
        advanceLevel();
      } else if (gameState.mode === GAME_STATES.PLAYING) {
        const hitNode = level.astrolabeNodes.find((node) => {
          const dx = input.mouse.x - node.x;
          const dy = input.mouse.y - node.y;
          return Math.hypot(dx, dy) <= node.r + 8;
        });
        if (hitNode) {
          setStatus(`Selected ${hitNode.label} (placeholder).`, 1.5);
        }
      }
    }
  }

  function update(dt) {
    if (input.restartPressed) {
      restartCurrentRun();
    }

    const level = LEVELS[gameState.levelIndex];

    if (gameState.statusTimer > 0) {
      gameState.statusTimer = Math.max(0, gameState.statusTimer - dt);
    }

    handleInteractions(level);

    if (gameState.mode === GAME_STATES.PLAYING) {
      gameState.dawnRemaining = Math.max(0, gameState.dawnRemaining - dt);
      if (gameState.dawnRemaining <= 0) {
        gameState.mode = GAME_STATES.LOST;
      } else {
        updatePlayer(dt, level);
      }
    }

    // Clear one-frame edge triggers
    input.jumpPressed = false;
    input.interactPressed = false;
    input.restartPressed = false;
    input.mouse.clicked = false;
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    grad.addColorStop(0, "#0b2233");
    grad.addColorStop(0.55, "#071825");
    grad.addColorStop(1, "#040d15");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle sunken rigging lines
    ctx.strokeStyle = "rgba(182, 152, 102, 0.14)";
    ctx.lineWidth = 1.5;
    for (let x = 120; x < CANVAS_WIDTH; x += 220) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - 45, CANVAS_HEIGHT);
      ctx.stroke();
    }
  }

  function drawLevel(level) {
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

    // Placeholder astrolabe rings
    for (const node of level.astrolabeNodes) {
      ctx.save();
      ctx.strokeStyle = "#d9b25f";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Placeholder mirror panels
    for (const mirror of level.mirrorNodes) {
      ctx.save();
      ctx.translate(mirror.x, mirror.y);
      ctx.rotate((mirror.angleDeg * Math.PI) / 180);
      ctx.fillStyle = "#7fd4e6";
      ctx.fillRect(-mirror.size / 2, -4, mirror.size, 8);
      ctx.restore();
    }
  }

  function drawPlayer() {
    const p = gameState.player;
    ctx.fillStyle = "#d99b43";
    ctx.fillRect(p.x, p.y, p.w, p.h);

    // Simple navigator coat & visor detail
    ctx.fillStyle = "#22384a";
    ctx.fillRect(p.x + 4, p.y + 14, p.w - 8, p.h - 18);

    ctx.fillStyle = "#f4e6c8";
    const eyeX = p.facing >= 0 ? p.x + p.w - 10 : p.x + 4;
    ctx.fillRect(eyeX, p.y + 6, 6, 5);
  }

  function drawHUD(level) {
    ctx.fillStyle = "rgba(5, 14, 22, 0.78)";
    ctx.fillRect(14, 12, CANVAS_WIDTH - 28, 52);
    ctx.strokeStyle = "rgba(217, 178, 95, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14, 12, CANVAS_WIDTH - 28, 52);

    ctx.fillStyle = "#f2e5c9";
    ctx.font = "bold 16px Trebuchet MS, sans-serif";
    ctx.fillText(level.name, 28, 34);

    ctx.fillStyle = "#b8cad8";
    ctx.font = "13px Trebuchet MS, sans-serif";
    ctx.fillText(`Objective: ${level.objective}`, 28, 54);

    const seconds = Math.ceil(gameState.dawnRemaining);
    ctx.fillStyle = seconds <= 15 ? "#ff7a6b" : "#ffd27a";
    ctx.font = "bold 18px Trebuchet MS, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`Dawn: ${seconds}s`, CANVAS_WIDTH - 28, 43);
    ctx.textAlign = "left";

    if (gameState.statusTimer > 0 && gameState.statusMessage) {
      ctx.fillStyle = "rgba(8, 22, 34, 0.85)";
      ctx.fillRect(CANVAS_WIDTH / 2 - 210, 74, 420, 28);
      ctx.fillStyle = "#e8d29c";
      ctx.font = "13px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(gameState.statusMessage, CANVAS_WIDTH / 2, 92);
      ctx.textAlign = "left";
    }
  }

  function drawOverlay(title, subtitle, prompt) {
    ctx.fillStyle = "rgba(3, 10, 16, 0.78)";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f4d48c";
    ctx.font = "bold 40px Trebuchet MS, sans-serif";
    ctx.fillText(title, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 48);

    ctx.fillStyle = "#d2e0ea";
    ctx.font = "18px Trebuchet MS, sans-serif";
    ctx.fillText(subtitle, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 4);

    ctx.fillStyle = "#9bc1d9";
    ctx.font = "15px Trebuchet MS, sans-serif";
    ctx.fillText(prompt, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 44);
    ctx.textAlign = "left";
  }

  function render() {
    drawBackground();
    const level = LEVELS[gameState.levelIndex];

    if (gameState.mode === GAME_STATES.MENU) {
      drawLevel(LEVELS[0]);
      drawOverlay(
        "G0527 – GALLEON ASTROLABE",
        "Align sunken rigging astrolabes before dawn breaks.",
        "Press ENTER or Click to Begin  |  A/D or Arrows: Move  |  Space: Jump  |  E: Interact  |  R: Restart"
      );
      return;
    }

    drawLevel(level);
    drawPlayer();
    drawHUD(level);

    if (gameState.mode === GAME_STATES.LEVEL_COMPLETE) {
      drawOverlay(
        "DECK ALIGNED",
        `${level.name} complete.`,
        "Press ENTER or Click to continue to the next deck."
      );
    } else if (gameState.mode === GAME_STATES.WON) {
      drawOverlay(
        "STAR BEARINGS TRIANGULATED",
        "You aligned the galleon astrolabe before dawn!",
        "Press R to play again."
      );
    } else if (gameState.mode === GAME_STATES.LOST) {
      drawOverlay(
        "DAWN HAS BROKEN",
        "The stars faded before the bearings were aligned.",
        "Press R to restart."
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
