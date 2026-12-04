import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  ImagePlus,
  Pause,
  Play,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import { ASSET_SKETCH_SAMPLE } from '../data/presets';

export const SketchStudio: React.FC = () => {
  const { state, updateState, notify } = useRuqaiya();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [stepLabel, setStepLabel] = useState('Ready — koi image chuno Boss');
  const [speed, setSpeed] = useState(4);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [sourceTitle, setSourceTitle] = useState('Ruqaiya Sketch');

  const sketchBufferRef = useRef<{
    width: number;
    height: number;
    sketchData: ImageData;
    currentRow: number;
  } | null>(null);

  const pausedRef = useRef(false);
  const speedRef = useRef(4);
  pausedRef.current = isPaused;
  speedRef.current = speed;

  const processImageToSketch = (imgSrc: string, title: string) => {
    setSourceTitle(title);
    setStepLabel('Chehre dhoondh rahi hoon');
    setProgress(5);
    setIsDrawing(true);
    setIsPaused(false);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxW = 540;
      const scale = Math.min(1, maxW / img.width);
      const w = Math.max(120, Math.round(img.width * scale));
      const h = Math.max(120, Math.round(img.height * scale));

      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      if (!octx) return;
      octx.drawImage(img, 0, 0, w, h);

      const src = octx.getImageData(0, 0, w, h);
      const pixels = src.data;
      const gray = new Float32Array(w * h);

      // 1. Grayscale conversion
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        gray[i] = 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
      }

      setStepLabel('Outline nikal rahi hoon');
      setProgress(25);

      // 2. Sobel Edge Detection + Invert to Pencil on White Paper
      const out = octx.createImageData(w, h);
      const outData = out.data;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const idx = i * 4;
          if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
            outData[idx] = 250;
            outData[idx + 1] = 249;
            outData[idx + 2] = 245;
            outData[idx + 3] = 255;
            continue;
          }

          const tl = gray[(y - 1) * w + (x - 1)];
          const tc = gray[(y - 1) * w + x];
          const tr = gray[(y - 1) * w + (x + 1)];
          const ml = gray[y * w + (x - 1)];
          const mr = gray[y * w + (x + 1)];
          const bl = gray[(y + 1) * w + (x - 1)];
          const bc = gray[(y + 1) * w + x];
          const br = gray[(y + 1) * w + (x + 1)];

          const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
          const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
          const mag = Math.sqrt(gx * gx + gy * gy);

          // Pencil shading blend: crisp graphite edge + subtle original paper tone
          const edgeDarkness = Math.min(255, mag * 0.9);
          const val = Math.max(24, Math.min(252, Math.round(252 - edgeDarkness * 0.92)));
          outData[idx] = val;
          outData[idx + 1] = val;
          outData[idx + 2] = Math.max(0, val - 2);
          outData[idx + 3] = 255;
        }
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // White textured sketch paper background
      ctx.fillStyle = '#faf9f5';
      ctx.fillRect(0, 0, w, h);

      sketchBufferRef.current = {
        width: w,
        height: h,
        sketchData: out,
        currentRow: 0,
      };
      setStepLabel('Pencil se sketch bana rahi hoon');
    };
    img.src = imgSrc;
  };

  // Progressive drawing loop
  useEffect(() => {
    if (!isDrawing) return;
    let rafId = 0;

    const tick = () => {
      const buf = sketchBufferRef.current;
      const canvas = canvasRef.current;
      if (buf && canvas && !pausedRef.current) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const rowsPerFrame = Math.max(1, speedRef.current * 2);
          const nextRow = Math.min(buf.height, buf.currentRow + rowsPerFrame);
          const stripHeight = nextRow - buf.currentRow;
          if (stripHeight > 0) {
            ctx.putImageData(
              buf.sketchData,
              0,
              0,
              0,
              buf.currentRow,
              buf.width,
              stripHeight
            );
            buf.currentRow = nextRow;
            setProgress(Math.round((nextRow / buf.height) * 100));
          }

          if (buf.currentRow >= buf.height) {
            setIsDrawing(false);
            setStepLabel('Sketch complete!');
            setProgress(100);
            const dataUrl = canvas.toDataURL('image/png');
            updateState(
              (prev) => ({
                ...prev,
                sketches: [
                  {
                    id: `sk-${Date.now()}`,
                    title: sourceTitle,
                    dataUrl,
                    createdAt: new Date().toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    }),
                  },
                  ...prev.sketches.slice(0, 11),
                ],
              }),
              'Sketch hoye gese Boss!'
            );
            return;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isDrawing, sourceTitle, updateState]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        processImageToSketch(reader.result, file.name.replace(/\.[^.]+$/, ''));
      }
    };
    reader.readAsDataURL(file);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      notify('Camera permission available nai, Gallery theke photo chuno Boss', 'warning');
    }
  };

  const captureCameraFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const c = document.createElement('canvas');
    c.width = video.videoWidth || 640;
    c.height = video.videoHeight || 480;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, c.width, c.height);
      const dataUrl = c.toDataURL('image/png');
      const stream = video.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
      setCameraOpen(false);
      processImageToSketch(dataUrl, 'Camera Capture');
    }
  };

  const saveCurrentCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || progress === 0) return;
    const link = document.createElement('a');
    link.download = `RuqaiyaSketch_${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    notify('Pictures/RuqaiyaSketch e save holo Boss!', 'success');
  };

  const shareSketch = async () => {
    const canvas = canvasRef.current;
    if (!canvas || progress === 0) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Ruqaiya Hand-Drawn Sketch',
          text: 'Drawn offline by Ruqaiya Pro V23',
        });
        return;
      } catch {
        // fallback copy
      }
    }
    notify('Sketch ready to share Boss!', 'success');
  };

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-white">Sketch</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Photo dao - Ami outline niye hand-drawn sketch banabo - Image phone theke bahar jabe na
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-500"
          >
            <ImagePlus className="h-4 w-4" />
            <span>Gallery</span>
          </button>
          <button
            type="button"
            onClick={startCamera}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-medium text-white hover:bg-white/10"
          >
            <Camera className="h-4 w-4" />
            <span>Camera</span>
          </button>
          <button
            type="button"
            onClick={() => processImageToSketch(ASSET_SKETCH_SAMPLE, 'Old Delhi Roasters')}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/15 px-4 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
          >
            <Sparkles className="h-4 w-4" />
            <span>Try Sample Photo</span>
          </button>
        </div>
      </div>

      {/* Camera modal preview */}
      {cameraOpen && (
        <div className="space-y-3 rounded-2xl border border-cyan-500/30 bg-black/50 p-4">
          <video ref={videoRef} className="max-h-72 w-full rounded-xl object-cover" />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={captureCameraFrame}
              className="min-h-[44px] flex-1 rounded-xl bg-cyan-500 text-xs font-semibold text-slate-950"
            >
              Capture & Sketch
            </button>
            <button
              type="button"
              onClick={() => {
                const stream = videoRef.current?.srcObject as MediaStream | null;
                stream?.getTracks().forEach((t) => t.stop());
                setCameraOpen(false);
              }}
              className="min-h-[44px] rounded-xl border border-white/15 px-4 text-xs text-slate-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* White Paper Canvas Stage */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#faf9f5] p-4 lg:col-span-8">
          <canvas
            ref={canvasRef}
            className="max-h-[440px] w-auto max-w-full rounded-lg border border-slate-200 bg-[#faf9f5] shadow-inner"
          />
          {progress === 0 && (
            <p className="py-12 text-center text-xs font-medium text-slate-500">
              Select a photo from Gallery, Camera, or &ldquo;Try Sample Photo&rdquo; to begin offline Sobel pencil drawing.
            </p>
          )}
        </div>

        {/* Pipeline telemetry & Speed Controls */}
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-[#141222] p-5 lg:col-span-4">
          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-slate-400">Active Step</p>
              <p className="mt-1 font-display text-base font-semibold text-amber-300">
                {stepLabel}
              </p>
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-xs text-slate-400">
                <span>Progress</span>
                <span className="font-mono tabular-nums">{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-violet-500 transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-xs text-slate-300">
                <span>Drawing Speed</span>
                <span className="font-mono tabular-nums">{speed}x</span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                step={1}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!isDrawing}
              onClick={() => setIsPaused((p) => !p)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-40"
            >
              {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              <span>{isPaused ? 'Play' : 'Pause'}</span>
            </button>

            <button
              type="button"
              disabled={progress === 0}
              onClick={saveCurrentCanvas}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
            >
              <Download className="h-4 w-4" />
              <span>Save</span>
            </button>

            <button
              type="button"
              disabled={progress === 0}
              onClick={shareSketch}
              className="col-span-2 flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-40"
            >
              <Share2 className="h-4 w-4" />
              <span>Share Sketch</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sketch History */}
      {state.sketches.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="font-display text-base font-semibold text-white">Sketch History</h3>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {state.sketches.map((sk) => (
              <div
                key={sk.id}
                className="overflow-hidden rounded-2xl border border-white/10 bg-[#141222]"
              >
                <img
                  src={sk.dataUrl}
                  alt={sk.title}
                  className="h-36 w-full bg-[#faf9f5] object-contain p-2"
                />
                <div className="flex items-center justify-between p-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">{sk.title}</p>
                    <p className="text-[11px] text-slate-400">{sk.createdAt}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete sketch"
                    onClick={() => {
                      updateState((prev) => ({
                        ...prev,
                        sketches: prev.sketches.filter((s) => s.id !== sk.id),
                      }));
                      notify('Sketch delete holo Boss!');
                    }}
                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
