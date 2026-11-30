"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Gamepad2,
  Trophy,
  RotateCcw,
  Play,
  Pause,
  Code2,
  Volume2,
  VolumeX,
  Zap,
  Flame,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { useLanguage } from "@/components/shared/language-provider";

type GameId = "snake" | "flappy" | "space" | "pong";

type GameMeta = {
  id: GameId;
  title: string;
  genre: string;
  icon: string;
  descId: string;
  descEn: string;
  controlsId: string;
  controlsEn: string;
  difficulty: "Easy" | "Medium" | "Hard";
};

const GAMES: GameMeta[] = [
  {
    id: "snake",
    title: "Cyber Snake Neon",
    genre: "Arcade / Reflex",
    icon: "🐍",
    descId: "Kendalikan ular neon pemangsa partikel energi. Jangan tabrak dinding!",
    descEn: "Control the neon snake to consume digital energy cubes without hitting walls.",
    controlsId: "Tombol Panah / WASD / Virtual D-Pad",
    controlsEn: "Arrow Keys / WASD / Virtual D-Pad",
    difficulty: "Easy",
  },
  {
    id: "flappy",
    title: "Flappy Drone 2077",
    genre: "Physics / Timing",
    icon: "🚀",
    descId: "Terbangkan drone melewati pilar laser energi cyber yang mematikan.",
    descEn: "Fly your cyber drone through deadly electric laser barriers.",
    controlsId: "Spasi / Tap Layar / Tombol Lompat",
    controlsEn: "Spacebar / Screen Tap / Jump Button",
    difficulty: "Hard",
  },
  {
    id: "space",
    title: "Galaxy Defender",
    genre: "Shooter / Action",
    icon: "👾",
    descId: "Tembak jatuh invasi armada alien luar angkasa dengan meriam laser plasma.",
    descEn: "Blast away invading alien spacecraft with plasma cannons.",
    controlsId: "Panah Kiri/Kanan & Spasi (Tembak)",
    controlsEn: "Arrow Left/Right & Spacebar (Shoot)",
    difficulty: "Medium",
  },
  {
    id: "pong",
    title: "Cyber Pong Battle",
    genre: "Sports / Retro",
    icon: "🏓",
    descId: "Duel tenis meja retro melawan bot AI berkecepatan tinggi.",
    descEn: "Fast-paced retro table tennis duel against an intelligent AI bot.",
    controlsId: "Panah Atas/Bawah / Geser Sentuh",
    controlsEn: "Arrow Up/Down / Touch Drag",
    difficulty: "Medium",
  },
];

export default function AIArcadePage() {
  const { locale } = useLanguage();
  const isEn = locale === "en";
  const router = useRouter();

  const [activeGame, setActiveGame] = useState<GameId>("snake");
  const [score, setScore] = useState(0);
  const [highScores, setHighScores] = useState<Record<string, number>>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Load high scores from LocalStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("dna_arcade_highscores");
      if (stored) {
        setHighScores(JSON.parse(stored));
      }
    } catch {}
  }, []);

  function saveHighScore(game: string, newScore: number) {
    setHighScores((prev) => {
      const current = prev[game] || 0;
      if (newScore > current) {
        const updated = { ...prev, [game]: newScore };
        try {
          localStorage.setItem("dna_arcade_highscores", JSON.stringify(updated));
        } catch {}
        return updated;
      }
      return prev;
    });
  }

  // Web Audio Synth Beeps (Tanpa perlu file audio luar)
  function playBeep(freq = 440, type: OscillatorType = "sine", duration = 0.1) {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {}
  }

  // ==========================================
  // GAME ENGINES (HTML5 Canvas)
  // ==========================================

  // Controls input refs
  const keysRef = useRef<{ [key: string]: boolean }>({});

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }
      keysRef.current[e.key] = true;
    }
    function handleKeyUp(e: KeyboardEvent) {
      keysRef.current[e.key] = false;
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // Reset when changing game
  useEffect(() => {
    setIsPlaying(false);
    setIsGameOver(false);
    setScore(0);
  }, [activeGame]);

  // Game Loop Trigger
  useEffect(() => {
    if (!isPlaying || isGameOver) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cleanup = () => {};

    if (activeGame === "snake") {
      cleanup = runSnakeGame(canvas, ctx);
    } else if (activeGame === "flappy") {
      cleanup = runFlappyGame(canvas, ctx);
    } else if (activeGame === "space") {
      cleanup = runSpaceGame(canvas, ctx);
    } else if (activeGame === "pong") {
      cleanup = runPongGame(canvas, ctx);
    }

    return () => {
      cleanup();
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [isPlaying, isGameOver, activeGame]);

  // 1. SNAKE GAME
  function runSnakeGame(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    const gridSize = 20;
    const tileCountX = Math.floor(canvas.width / gridSize);
    const tileCountY = Math.floor(canvas.height / gridSize);

    let snake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    let dx = 1;
    let dy = 0;
    let food = { x: 15, y: 10 };
    let currentScore = 0;
    let lastTime = 0;
    const speed = 90; // ms per frame

    function spawnFood() {
      food = {
        x: Math.floor(Math.random() * tileCountX),
        y: Math.floor(Math.random() * tileCountY),
      };
    }

    function loop(timestamp: number) {
      if (timestamp - lastTime > speed) {
        lastTime = timestamp;

        // Input
        if ((keysRef.current["ArrowUp"] || keysRef.current["w"] || keysRef.current["W"]) && dy === 0) {
          dx = 0;
          dy = -1;
        } else if ((keysRef.current["ArrowDown"] || keysRef.current["s"] || keysRef.current["S"]) && dy === 0) {
          dx = 0;
          dy = 1;
        } else if ((keysRef.current["ArrowLeft"] || keysRef.current["a"] || keysRef.current["A"]) && dx === 0) {
          dx = -1;
          dy = 0;
        } else if ((keysRef.current["ArrowRight"] || keysRef.current["d"] || keysRef.current["D"]) && dx === 0) {
          dx = 1;
          dy = 0;
        }

        // Move
        const head = { x: snake[0].x + dx, y: snake[0].y + dy };

        // Wall Collision
        if (head.x < 0 || head.x >= tileCountX || head.y < 0 || head.y >= tileCountY) {
          playBeep(180, "sawtooth", 0.3);
          setIsGameOver(true);
          setIsPlaying(false);
          saveHighScore("snake", currentScore);
          return;
        }

        // Self collision
        for (let i = 0; i < snake.length; i++) {
          if (snake[i].x === head.x && snake[i].y === head.y) {
            playBeep(180, "sawtooth", 0.3);
            setIsGameOver(true);
            setIsPlaying(false);
            saveHighScore("snake", currentScore);
            return;
          }
        }

        snake.unshift(head);

        // Eat food
        if (head.x === food.x && head.y === food.y) {
          currentScore += 10;
          setScore(currentScore);
          playBeep(650, "sine", 0.1);
          spawnFood();
        } else {
          snake.pop();
        }

        // Draw
        ctx.fillStyle = "#0B0F19";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Grid lines
        ctx.strokeStyle = "rgba(147, 51, 234, 0.08)";
        ctx.lineWidth = 1;
        for (let x = 0; x < canvas.width; x += gridSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, canvas.height);
          ctx.stroke();
        }
        for (let y = 0; y < canvas.height; y += gridSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(canvas.width, y);
          ctx.stroke();
        }

        // Draw Food (Pulsing Neon Ruby)
        ctx.fillStyle = "#EC4899";
        ctx.shadowColor = "#EC4899";
        ctx.shadowBlur = 12;
        ctx.fillRect(food.x * gridSize + 2, food.y * gridSize + 2, gridSize - 4, gridSize - 4);
        ctx.shadowBlur = 0;

        // Draw Snake (Neon Purple/Cyan Gradient)
        snake.forEach((part, idx) => {
          ctx.fillStyle = idx === 0 ? "#A855F7" : "#06B6D4";
          ctx.shadowColor = idx === 0 ? "#A855F7" : "#06B6D4";
          ctx.shadowBlur = idx === 0 ? 10 : 4;
          ctx.fillRect(part.x * gridSize + 1, part.y * gridSize + 1, gridSize - 2, gridSize - 2);
        });
        ctx.shadowBlur = 0;
      }

      animFrameIdRef.current = requestAnimationFrame(loop);
    }

    animFrameIdRef.current = requestAnimationFrame(loop);
    return () => {};
  }

  // 2. FLAPPY GAME
  function runFlappyGame(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    let birdY = canvas.height / 2;
    let birdVelocity = 0;
    const gravity = 0.38;
    const jump = -7;
    let pipes: Array<{ x: number; top: number; bottom: number; passed?: boolean }> = [];
    const pipeWidth = 52;
    const pipeGap = 130;
    let currentScore = 0;
    let frame = 0;

    function addPipe() {
      const topHeight = Math.floor(Math.random() * (canvas.height - pipeGap - 80)) + 40;
      pipes.push({
        x: canvas.width,
        top: topHeight,
        bottom: canvas.height - topHeight - pipeGap,
      });
    }

    let lastJumpState = false;

    function loop() {
      frame++;

      // Input Jump
      const jumpKey = keysRef.current[" "] || keysRef.current["ArrowUp"] || keysRef.current["w"];
      if (jumpKey && !lastJumpState) {
        birdVelocity = jump;
        playBeep(520, "triangle", 0.08);
      }
      lastJumpState = jumpKey;

      birdVelocity += gravity;
      birdY += birdVelocity;

      if (frame % 100 === 0) {
        addPipe();
      }

      // Update Pipes
      for (let i = 0; i < pipes.length; i++) {
        const p = pipes[i];
        p.x -= 2.6;

        // Collision Check (Bird is circle at x=80, y=birdY, radius=14)
        if (
          80 + 14 > p.x &&
          80 - 14 < p.x + pipeWidth &&
          (birdY - 14 < p.top || birdY + 14 > canvas.height - p.bottom)
        ) {
          playBeep(160, "sawtooth", 0.3);
          setIsGameOver(true);
          setIsPlaying(false);
          saveHighScore("flappy", currentScore);
          return;
        }

        // Score Check
        if (p.x + pipeWidth < 80 && !p.passed) {
          p.passed = true;
          currentScore += 1;
          setScore(currentScore);
          playBeep(700, "sine", 0.1);
        }
      }

      pipes = pipes.filter((p) => p.x + pipeWidth > 0);

      // Ceiling & Floor Collision
      if (birdY + 14 >= canvas.height || birdY - 14 <= 0) {
        playBeep(160, "sawtooth", 0.3);
        setIsGameOver(true);
        setIsPlaying(false);
        saveHighScore("flappy", currentScore);
        return;
      }

      // Render
      ctx.fillStyle = "#0A0D18";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Pipes (Cyber Neon Pillars)
      pipes.forEach((p) => {
        // Top pipe
        ctx.fillStyle = "#3B82F6";
        ctx.shadowColor = "#3B82F6";
        ctx.shadowBlur = 10;
        ctx.fillRect(p.x, 0, pipeWidth, p.top);
        // Bottom pipe
        ctx.fillRect(p.x, canvas.height - p.bottom, pipeWidth, p.bottom);
      });
      ctx.shadowBlur = 0;

      // Draw Drone Bird (Glowing Cyan Orb)
      ctx.fillStyle = "#EC4899";
      ctx.shadowColor = "#EC4899";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(80, birdY, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      animFrameIdRef.current = requestAnimationFrame(loop);
    }

    animFrameIdRef.current = requestAnimationFrame(loop);
    return () => {};
  }

  // 3. SPACE INVADER SHOOTER
  function runSpaceGame(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    let playerX = canvas.width / 2;
    const playerY = canvas.height - 40;
    let bullets: Array<{ x: number; y: number }> = [];
    let enemies: Array<{ x: number; y: number; hp: number }> = [];
    let currentScore = 0;
    let lastShot = 0;
    let frame = 0;

    function spawnEnemy() {
      enemies.push({
        x: Math.random() * (canvas.width - 40) + 20,
        y: -20,
        hp: 1,
      });
    }

    function loop(timestamp: number) {
      frame++;

      // Player Movement
      if (keysRef.current["ArrowLeft"] || keysRef.current["a"]) playerX -= 6;
      if (keysRef.current["ArrowRight"] || keysRef.current["d"]) playerX += 6;
      playerX = Math.max(20, Math.min(canvas.width - 20, playerX));

      // Player Shoot
      if (keysRef.current[" "] && timestamp - lastShot > 200) {
        bullets.push({ x: playerX, y: playerY - 10 });
        playBeep(880, "square", 0.05);
        lastShot = timestamp;
      }

      // Spawning
      if (frame % 50 === 0) spawnEnemy();

      // Bullets
      bullets.forEach((b) => (b.y -= 9));
      bullets = bullets.filter((b) => b.y > 0);

      // Enemies
      enemies.forEach((e) => (e.y += 2.2));

      // Collision Bullets vs Enemies
      for (let bIdx = bullets.length - 1; bIdx >= 0; bIdx--) {
        for (let eIdx = enemies.length - 1; eIdx >= 0; eIdx--) {
          const b = bullets[bIdx];
          const e = enemies[eIdx];
          if (b && e && Math.abs(b.x - e.x) < 22 && Math.abs(b.y - e.y) < 22) {
            bullets.splice(bIdx, 1);
            enemies.splice(eIdx, 1);
            currentScore += 20;
            setScore(currentScore);
            playBeep(420, "sine", 0.1);
            break;
          }
        }
      }

      // Enemy hit bottom or player
      for (const e of enemies) {
        if (e.y >= canvas.height - 20 || (Math.abs(e.x - playerX) < 26 && Math.abs(e.y - playerY) < 26)) {
          playBeep(140, "sawtooth", 0.4);
          setIsGameOver(true);
          setIsPlaying(false);
          saveHighScore("space", currentScore);
          return;
        }
      }

      // Draw
      ctx.fillStyle = "#141413";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Stars
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      for (let i = 0; i < 20; i++) {
        const sx = (Math.sin(frame * 0.02 + i) * 0.5 + 0.5) * canvas.width;
        const sy = (frame * 1.5 + i * 30) % canvas.height;
        ctx.fillRect(sx, sy, 2, 2);
      }

      // Bullets
      ctx.fillStyle = "#38BDF8";
      ctx.shadowColor = "#38BDF8";
      ctx.shadowBlur = 8;
      bullets.forEach((b) => ctx.fillRect(b.x - 2, b.y, 4, 12));
      ctx.shadowBlur = 0;

      // Enemies (Red Neon Alien)
      enemies.forEach((e) => {
        ctx.fillStyle = "#F43F5E";
        ctx.shadowColor = "#F43F5E";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 14, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.shadowBlur = 0;

      // Player Ship (Cyan & Purple Triangle)
      ctx.fillStyle = "#A855F7";
      ctx.shadowColor = "#A855F7";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(playerX, playerY - 16);
      ctx.lineTo(playerX - 16, playerY + 12);
      ctx.lineTo(playerX + 16, playerY + 12);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      animFrameIdRef.current = requestAnimationFrame(loop);
    }

    animFrameIdRef.current = requestAnimationFrame(loop);
    return () => {};
  }

  // 4. CYBER PONG BATTLE
  function runPongGame(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
    const paddleH = 75;
    const paddleW = 12;
    let playerY = (canvas.height - paddleH) / 2;
    let aiY = (canvas.height - paddleH) / 2;
    let ballX = canvas.width / 2;
    let ballY = canvas.height / 2;
    let ballVx = 4.5;
    let ballVy = 3.5;
    let currentScore = 0;

    function loop() {
      // Player controls
      if (keysRef.current["ArrowUp"] || keysRef.current["w"]) playerY -= 6;
      if (keysRef.current["ArrowDown"] || keysRef.current["s"]) playerY += 6;
      playerY = Math.max(0, Math.min(canvas.height - paddleH, playerY));

      // AI movement (follows ball with delay)
      const aiCenter = aiY + paddleH / 2;
      if (aiCenter < ballY - 15) aiY += 3.8;
      else if (aiCenter > ballY + 15) aiY -= 3.8;
      aiY = Math.max(0, Math.min(canvas.height - paddleH, aiY));

      // Ball movement
      ballX += ballVx;
      ballY += ballVy;

      // Top/Bottom bounce
      if (ballY <= 6 || ballY >= canvas.height - 6) {
        ballVy = -ballVy;
        playBeep(400, "sine", 0.05);
      }

      // Player Paddle Bounce
      if (ballX <= 30 + paddleW && ballY >= playerY && ballY <= playerY + paddleH && ballVx < 0) {
        ballVx = -ballVx * 1.05;
        playBeep(600, "triangle", 0.08);
        currentScore += 1;
        setScore(currentScore);
      }

      // AI Paddle Bounce
      if (ballX >= canvas.width - 30 - paddleW && ballY >= aiY && ballY <= aiY + paddleH && ballVx > 0) {
        ballVx = -ballVx * 1.05;
        playBeep(500, "triangle", 0.08);
      }

      // Missed (Player loss)
      if (ballX < 0) {
        playBeep(180, "sawtooth", 0.3);
        setIsGameOver(true);
        setIsPlaying(false);
        saveHighScore("pong", currentScore);
        return;
      }

      // AI Missed (Point for player)
      if (ballX > canvas.width) {
        ballX = canvas.width / 2;
        ballY = canvas.height / 2;
        ballVx = -4.5;
        currentScore += 3;
        setScore(currentScore);
        playBeep(850, "sine", 0.15);
      }

      // Draw
      ctx.fillStyle = "#090C16";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Center Line
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2, 0);
      ctx.lineTo(canvas.width / 2, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]);

      // Player Paddle (Purple)
      ctx.fillStyle = "#A855F7";
      ctx.shadowColor = "#A855F7";
      ctx.shadowBlur = 10;
      ctx.fillRect(30, playerY, paddleW, paddleH);

      // AI Paddle (Pink)
      ctx.fillStyle = "#EC4899";
      ctx.shadowColor = "#EC4899";
      ctx.shadowBlur = 10;
      ctx.fillRect(canvas.width - 30 - paddleW, aiY, paddleW, paddleH);

      // Ball
      ctx.fillStyle = "#38BDF8";
      ctx.shadowColor = "#38BDF8";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(ballX, ballY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      animFrameIdRef.current = requestAnimationFrame(loop);
    }

    animFrameIdRef.current = requestAnimationFrame(loop);
    return () => {};
  }

  // Virtual Controls Trigger
  function triggerVirtualKey(key: string) {
    keysRef.current[key] = true;
    setTimeout(() => {
      keysRef.current[key] = false;
    }, 150);
  }

  // 1-Click Remix ke AI Code
  function handleRemixInAICode() {
    const meta = GAMES.find((g) => g.id === activeGame);
    const remixPrompt = isEn
      ? `Upgrade and expand the "${meta?.title}" game: add new boss levels, unique power-ups, particle effects, and high-fidelity futuristic styling.`
      : `Upgrade dan kembangkan game "${meta?.title}": tambahkan bos musuh baru, power-up unik, efek partikel, dan tampilan futuristik yang ciamik.`;

    try {
      sessionStorage.setItem("ai_code_remix_prompt", remixPrompt);
    } catch {}

    router.push(`/ai-code?remix=${encodeURIComponent(activeGame)}`);
  }

  const currentGameMeta = GAMES.find((g) => g.id === activeGame) || GAMES[0];
  const currentHighScore = highScores[activeGame] || 0;

  return (
    <div className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-primary">
              <Gamepad2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground sm:text-3xl">AI Arcade</h1>
              <p className="text-sm text-muted-foreground">
                {isEn
                  ? "Play browser games or open them in AI Code Studio."
                  : "Mainkan game browser atau buka kodenya di AI Code Studio."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="flex min-h-[44px] items-center gap-1.5 rounded-md border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground transition hover:bg-accent"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-primary" />
              ) : (
                <VolumeX className="h-4 w-4 text-muted-foreground" />
              )}
              <span>{soundEnabled ? (isEn ? "Audio ON" : "Suara Aktif") : (isEn ? "Muted" : "Bisukan")}</span>
            </button>

            <button
              type="button"
              onClick={handleRemixInAICode}
              className="flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition hover:opacity-95"
            >
              <Code2 className="h-4 w-4" />
              <span>{isEn ? "Edit in AI Code" : "Edit di AI Code"}</span>
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 rounded-md border border-border bg-card p-2">
          {GAMES.map((game) => {
            const isSelected = activeGame === game.id;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => setActiveGame(game.id)}
                className={`flex min-h-[40px] items-center gap-2 rounded-sm px-4 py-2 text-xs font-semibold transition ${
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <span>{game.title}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="overflow-hidden rounded-lg border border-border bg-card p-4">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-primary" />
                    <span className="text-xs uppercase tracking-wider text-muted-foreground">Skor:</span>
                    <span className="text-lg font-bold text-foreground">{score}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Trophy className="h-4 w-4 text-primary" />
                    <span className="text-xs uppercase tracking-wider text-muted-foreground">Tertinggi:</span>
                    <span className="text-lg font-bold text-primary">{currentHighScore}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlaying(!isPlaying)}
                    disabled={isGameOver}
                    className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-accent"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" /> {isEn ? "Pause" : "Jeda"}
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> {isEn ? "Play" : "Mulai"}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsGameOver(false);
                      setScore(0);
                      setIsPlaying(true);
                    }}
                    className="flex min-h-[38px] items-center gap-1.5 rounded-md border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-accent"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {isEn ? "Restart" : "Ulangi"}
                  </button>
                </div>
              </div>

              <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-md border border-border bg-[#141413]">
                <canvas
                  ref={canvasRef}
                  width={640}
                  height={480}
                  className="h-full w-full object-contain"
                />

                {!isPlaying && !isGameOver && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141413]/85 p-4 text-center">
                    <h2 className="text-xl font-bold text-[#F4F2EC]">{currentGameMeta.title}</h2>
                    <p className="mt-1.5 max-w-sm text-xs text-[#B5B1A6]">
                      {isEn ? currentGameMeta.descEn : currentGameMeta.descId}
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsPlaying(true)}
                      className="mt-5 flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-6 py-2.5 text-xs font-bold text-primary-foreground transition hover:opacity-95"
                    >
                      <Play className="h-4 w-4" />
                      <span>{isEn ? "Start Game" : "Mulai Mainkan"}</span>
                    </button>
                  </div>
                )}

                {isGameOver && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141413]/90 p-4 text-center">
                    <Flame className="h-10 w-10 text-primary" />
                    <h2 className="mt-2 text-2xl font-bold text-[#F4F2EC]">GAME OVER</h2>
                    <p className="mt-1 text-sm text-[#B5B1A6]">
                      {isEn ? "Final Score:" : "Skor Akhir:"} <span className="font-bold text-[#F4F2EC]">{score}</span>
                    </p>
                    <div className="mt-5 flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsGameOver(false);
                          setScore(0);
                          setIsPlaying(true);
                        }}
                        className="min-h-[44px] rounded-md bg-primary px-5 py-2 text-xs font-bold text-primary-foreground transition hover:opacity-95"
                      >
                        {isEn ? "Play Again" : "Main Lagi"}
                      </button>
                      <button
                        type="button"
                        onClick={handleRemixInAICode}
                        className="min-h-[44px] rounded-md border border-[#767268] bg-[#1E1E1B] px-4 py-2 text-xs font-semibold text-[#F4F2EC] transition hover:bg-[#2E2E29]"
                      >
                        {isEn ? "Edit in AI Code" : "Edit di AI Code"}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-md border border-border bg-secondary p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    {isEn ? "Touchpad Controls" : "Kontrol Sentuh Layar"}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {isEn ? currentGameMeta.controlsEn : currentGameMeta.controlsId}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-center gap-6">
                  <div className="grid grid-cols-3 gap-1">
                    <div />
                    <button
                      type="button"
                      onPointerDown={() => triggerVirtualKey("ArrowUp")}
                      aria-label="Atas"
                      className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-foreground active:bg-primary active:text-primary-foreground"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <div />
                    <button
                      type="button"
                      onPointerDown={() => triggerVirtualKey("ArrowLeft")}
                      aria-label="Kiri"
                      className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-foreground active:bg-primary active:text-primary-foreground"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => triggerVirtualKey("ArrowDown")}
                      aria-label="Bawah"
                      className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-foreground active:bg-primary active:text-primary-foreground"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => triggerVirtualKey("ArrowRight")}
                      aria-label="Kanan"
                      className="flex h-11 w-11 items-center justify-center rounded-md border border-border bg-card text-foreground active:bg-primary active:text-primary-foreground"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onPointerDown={() => triggerVirtualKey(" ")}
                    className="flex h-16 w-16 flex-col items-center justify-center rounded-md bg-primary font-bold text-primary-foreground transition active:opacity-90"
                  >
                    <Zap className="h-5 w-5" />
                    <span className="text-[10px]">{activeGame === "space" ? "TEMBAK" : "AKSI"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-4">
            <div className="rounded-lg border border-border bg-card p-5">
              <h3 className="text-lg font-bold text-foreground">{currentGameMeta.title}</h3>
              <span className="mt-1 inline-block rounded-sm border border-border bg-secondary px-2 py-0.5 text-[11px] font-semibold text-primary">
                {currentGameMeta.genre}
              </span>

              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {isEn ? currentGameMeta.descEn : currentGameMeta.descId}
              </p>

              <div className="mt-4 space-y-2 border-t border-border pt-3 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">{isEn ? "Controls:" : "Kontrol:"}</span>
                  <span className="text-right font-medium text-foreground">
                    {isEn ? currentGameMeta.controlsEn : currentGameMeta.controlsId}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">{isEn ? "Difficulty:" : "Kesulitan:"}</span>
                  <span className="font-semibold text-primary">{currentGameMeta.difficulty}</span>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-primary" />
                <h3 className="text-base font-bold text-foreground">
                  {isEn ? "High Scores" : "Skor Tertinggi"}
                </h3>
              </div>

              <div className="mt-4 space-y-2">
                {GAMES.map((g, idx) => {
                  const s = highScores[g.id] || 0;
                  return (
                    <div
                      key={g.id}
                      className="flex items-center justify-between rounded-md border border-border bg-secondary px-3 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-muted-foreground">#{idx + 1}</span>
                        <span className="font-medium text-foreground">{g.title}</span>
                      </div>
                      <span className="font-mono font-bold text-primary">{s}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
