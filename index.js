const DEFAULT_LEVEL = 2.5;
const DEFAULT_BLUR = 5;
const FLOAT_RX = /\d*\.?\d+/g;
const FFT_SIZE = 2048;
const MAX_DECIBELS = 0;
const MAX_HUE = 300;
const MIN_DECIBELS = -600;
const SMOOTHING_TIME_CONSTANT = 0.3;

function app() {
  let microphoneEnabled = false;

  const [audioContext, audioAnalyser] = initAudio();
  const [canvas, canvasContext] = initCanvas();

  initMenu(audioAnalyser);

  const frequencyCount = audioAnalyser.frequencyBinCount;
  const frequencyCountSqrt = Math.sqrt(frequencyCount);
  const frequencyLevels = new Float32Array(frequencyCount);

  const columns = Math.ceil(frequencyCountSqrt);
  const rows = frequencyCount / columns;
  const hues = initHues(frequencyCountSqrt);

  const draw = () => {
    drawPoints(
      audioAnalyser,
      frequencyCount,
      frequencyCountSqrt,
      frequencyLevels,
      canvas,
      canvasContext,
      columns,
      rows,
      hues,
      microphoneEnabled,
    );
  };

  let resizeFrameID = null;

  const resizeObserver = new ResizeObserver(() => {
    if (resizeFrameID !== null) {
      cancelAnimationFrame(resizeFrameID);
    }

    resizeFrameID = requestAnimationFrame(() => {
      canvas.width = getDimension("inlineSize", canvas);
      canvas.height = getDimension("blockSize", canvas);

      draw();

      resizeFrameID = null;
    });
  });

  resizeObserver.observe(document.body);

  navigator.mediaDevices
    .getUserMedia({ audio: true, video: false })
    .then((stream) => {
      microphoneEnabled = true;
      audioContext.createMediaStreamSource(stream).connect(audioAnalyser);
      draw();
    })
    .catch((error) => {
      console.error(error);
      microphoneEnabled = false;
    });
}

function initAudio() {
  const audioContext = new AudioContext();
  const audioAnalyser = audioContext.createAnalyser();

  audioAnalyser.fftSize = FFT_SIZE;
  audioAnalyser.minDecibels = MIN_DECIBELS;
  audioAnalyser.maxDecibels = MAX_DECIBELS;
  audioAnalyser.smoothingTimeConstant = SMOOTHING_TIME_CONSTANT;

  return [audioContext, audioAnalyser];
}

function initCanvas() {
  const canvas = document.querySelector("canvas");
  const canvasContext = canvas.getContext("2d", { alpha: false });
  canvas.width = getDimension("inlineSize", canvas);
  canvas.height = getDimension("blockSize", canvas);

  return [canvas, canvasContext];
}

function initHues(frequencyCountSqrt) {
  const hues = new Float32Array(frequencyCountSqrt);

  for (let index = 0; index < frequencyCountSqrt; index++) {
    hues[index] = (index / frequencyCountSqrt) * MAX_HUE;
  }

  return hues;
}

function initMenu(audioAnalyser) {
  const menu = document.querySelector("aside");
  const menuToggle = document.getElementById("menu-toggle");

  menuToggle.addEventListener("click", () => {
    menu.style.insetInlineStart =
      menu.style.insetInlineStart === "0px" ? "calc(-100vi + 5ch)" : "0px";
  });

  const animationSpeed = document.getElementById("animation-speed");
  animationSpeed.value = audioAnalyser.smoothingTimeConstant;

  animationSpeed.addEventListener("input", ({ target: { value } }) => {
    audioAnalyser.smoothingTimeConstant = value;
  });

  const backdrop = document.getElementById("backdrop");
  const blurLevel = document.getElementById("blur-level");
  blurLevel.value = DEFAULT_BLUR;

  blurLevel.addEventListener("input", ({ target: { value } }) => {
    backdrop.style.backdropFilter = `blur(${value}px)`;
  });
}

function getDimension(dimension, element) {
  return parseFloat(
    window.getComputedStyle(element)[dimension].match(FLOAT_RX),
  );
}

function clearCanvas(context, width, height) {
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#111";
  context.fillRect(0, 0, width, height);
}

function drawPoints(
  audioAnalyser,
  frequencyCount,
  frequencyCountSqrt,
  frequencyLevels,
  canvas,
  canvasContext,
  columns,
  rows,
  hues,
  microphoneEnabled,
) {
  if (microphoneEnabled) {
    requestAnimationFrame(() => {
      drawPoints(
        audioAnalyser,
        frequencyCount,
        frequencyCountSqrt,
        frequencyLevels,
        canvas,
        canvasContext,
        columns,
        rows,
        hues,
        microphoneEnabled,
      );
    });
    audioAnalyser.getFloatFrequencyData(frequencyLevels);
    clearCanvas(canvasContext, canvas.width, canvas.height);
  }

  const columnSpacing = canvas.width / (columns + 1);
  const rowSpacing = canvas.height / (rows + 1);

  for (let index = 0; index < frequencyCount; index++) {
    const column = Math.floor(index / columns) + 1;
    const columnPosition = column * columnSpacing;

    const row = rows - Math.floor(index % rows);
    const rowPosition = row * rowSpacing;

    const level = microphoneEnabled
      ? 10 - Math.abs(frequencyLevels[index]) / frequencyCountSqrt
      : DEFAULT_LEVEL;

    const radius = level > DEFAULT_LEVEL ? level : DEFAULT_LEVEL;
    const hue = hues[Math.floor(index / frequencyCountSqrt)];

    canvasContext.beginPath();
    canvasContext.arc(columnPosition, rowPosition, radius, 0, Math.PI * 2);
    canvasContext.fillStyle = `hsl(${hue}deg 75% 50%)`;
    canvasContext.fill();
  }
}

document.addEventListener("DOMContentLoaded", app);
