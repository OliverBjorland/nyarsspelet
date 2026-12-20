// Selfie i mobilen: öppnar framkameran, tar en bild och klipper ut ansiktet.
// Ansiktet hittas med Googles MediaPipe, som körs helt i telefonens webbläsare.
// Bilden lämnar bara telefonen för att skickas direkt till spelledarens dator.

const MP_VERSION = '1.5.0';
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
const OUT = 192; // pixlar, bredd och höjd på det utklippta ansiktet

let stream = null;
let detectorPromise = null;

// Laddas i bakgrunden när kameran öppnas. Misslyckas den används ovalen i stället.
function loadDetector() {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      const { FilesetResolver, FaceDetector } = await import(`${MP_BASE}/vision_bundle.mjs`);
      const files = await FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
      return FaceDetector.createFromOptions(files, {
        baseOptions: { modelAssetPath: MODEL },
        runningMode: 'IMAGE',
        minDetectionConfidence: 0.4,
      });
    })().catch(() => null);
  }
  return detectorPromise;
}

export async function startCamera(video) {
  stopCamera();
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('nocamera');
  stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 720 } },
    audio: false,
  });
  video.srcObject = stream;
  await video.play().catch(() => {});
  loadDetector();
}

export function stopCamera() {
  stream?.getTracks().forEach(t => t.stop());
  stream = null;
}

// Tar bilden och returnerar ansiktet som en liten JPEG (data-URL)
export async function snap(video) {
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) throw new Error('novideo');
  const frame = document.createElement('canvas');
  frame.width = vw; frame.height = vh;
  frame.getContext('2d').drawImage(video, 0, 0, vw, vh);

  // Standard: rutan inuti ovalen (mitten av bilden, lite uppåt)
  let side = Math.min(vw, vh) * 0.62;
  let cx = vw / 2, cy = vh / 2 - side * 0.06;

  // Bättre: hitta ansiktet och ta med lite hår och haka
  const detector = await Promise.race([loadDetector(), new Promise(ok => setTimeout(() => ok(null), 4000))]);
  if (detector) {
    try {
      const faces = detector.detect(frame).detections || [];
      const best = faces.sort((a, b) => b.boundingBox.width * b.boundingBox.height - a.boundingBox.width * a.boundingBox.height)[0];
      if (best) {
        const b = best.boundingBox;
        side = Math.max(b.width, b.height) * 1.75;
        cx = b.originX + b.width / 2;
        cy = b.originY + b.height / 2 - b.height * 0.12;
      }
    } catch (e) { /* använd ovalen */ }
  }

  side = Math.min(side, vw, vh);
  const sx = Math.max(0, Math.min(vw - side, cx - side / 2));
  const sy = Math.max(0, Math.min(vh - side, cy - side / 2));

  const out = document.createElement('canvas');
  out.width = out.height = OUT;
  const ctx = out.getContext('2d');
  // Spegelvänd, så att bilden ser ut som i förhandsvisningen
  ctx.translate(OUT, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(frame, sx, sy, side, side, 0, 0, OUT, OUT);
  stopCamera();
  return out.toDataURL('image/jpeg', 0.82);
}
