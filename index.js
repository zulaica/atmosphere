const FLOAT_RX = /\d*\.?\d+/g;
const FFT_SIZE = 2048;
const MAX_DECIBELS = 100;
const MIN_DECIBELS = -600;
const SMOOTHING_TIME_CONSTANT = 0.3;

function app() {
  const [audioContext, audioAnalyser] = initAudio();
  initMenu(audioAnalyser.smoothingTimeConstant);

  const [canvas, canvasContext] = initCanvas();
  clearCanvas(canvasContext, canvas.width, canvas.height);

  const frequencyCount = audioAnalyser.frequencyBinCount;
  const frequencyLevels = new Float32Array(frequencyCount);

  const columns = Math.ceil(Math.sqrt(frequencyCount));
  const rows = frequencyCount / columns;
  const hues = initHues(frequencyCount);

  drawPoints(
    frequencyCount,
    frequencyLevels,
    canvas,
    canvasContext,
    columns,
    rows,
    hues,
    false,
  );

  navigator.mediaDevices
    .getUserMedia({ audio: true, video: false })
    .then((stream) => {
      audioContext.createMediaStreamSource(stream).connect(audioAnalyser);

      const render = () => {
        requestAnimationFrame(render);

        audioAnalyser.getFloatFrequencyData(frequencyLevels);
        clearCanvas(canvasContext, canvas.width, canvas.height);

        drawPoints(
          frequencyCount,
          frequencyLevels,
          canvas,
          canvasContext,
          columns,
          rows,
          hues,
          true,
        );
      };

      const resizeObserver = new ResizeObserver(() => {
        canvas.width = getDimension("inlineSize", canvas);
        canvas.height = getDimension("blockSize", canvas);

        render();
      });

      resizeObserver.observe(document.body);
    })
    .catch((error) => console.error(error));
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

function initHues(bufferLength) {
  const hues = new Float32Array(bufferLength);

  for (let index = 0; index < bufferLength; index++) {
    hues[index] = (index / bufferLength) * 300;
  }

  return hues;
}

function initMenu(smoothingTimeConstant) {
  const menu = document.querySelector("aside");
  const menuToggle = document.getElementById("menu-toggle");

  menuToggle.addEventListener("click", () => {
    menu.style.insetInlineStart =
      menu.style.insetInlineStart === "0px" ? "calc(-100vi + 5ch)" : "0px";
  });

  const animationSpeed = document.querySelector("#animation-speed");
  animationSpeed.value = smoothingTimeConstant;

  animationSpeed.addEventListener("input", (event) => {
    smoothingTimeConstant = event.target.value;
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
  frequencyCount,
  frequencyLevels,
  canvas,
  canvasContext,
  columns,
  rows,
  hues,
  microphoneEnabled,
) {
  for (let index = 0; index < frequencyCount; index++) {
    const column = Math.floor(index / columns) + 1;
    const columnSpacing = canvas.width / (columns + 1);
    const columnPosition = column * columnSpacing;

    const row = rows - Math.floor(index % rows);
    const rowSpacing = canvas.height / (rows + 1);
    const rowPosition = row * rowSpacing;

    const level = microphoneEnabled
      ? 10 - Math.abs(frequencyLevels[index]) / Math.sqrt(frequencyCount)
      : 2.5;

    canvasContext.beginPath();
    canvasContext.arc(
      columnPosition,
      rowPosition,
      level > 0 ? level : 2.5,
      0,
      Math.PI * 2,
    );
    canvasContext.fillStyle = `hsl(${hues[index]}deg 75% ${
      (level > 0 ? level : 2.5) * 5
    }%)`;
    canvasContext.fill();
  }
}

document.addEventListener("DOMContentLoaded", app);
