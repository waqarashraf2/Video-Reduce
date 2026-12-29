"use client";

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { ProcessProgress } from "./types";
import { FFmpegCommandStep } from "./commands";

interface FFmpegContextType {
  ffmpeg: FFmpeg | null;
  isLoaded: boolean;
  isLoading: boolean;
  loadProgress: number;
  loadError: string | null;
  loadFFmpeg: () => Promise<boolean>;
  cancelFFmpeg: () => void;
  getFFmpeg: () => Promise<FFmpeg>;
  runFFmpeg: (
    inputData: { name: string; buffer: Uint8Array },
    outputName: string,
    args: string[] | FFmpegCommandStep[],
    onProgress?: (progress: ProcessProgress) => void,
    totalDurationSecs?: number
  ) => Promise<{ outputData: Uint8Array; logOutput: string[] }>;
  logs: string[];
  clearLogs: () => void;
}

const FFmpegContext = createContext<FFmpegContextType>({
  ffmpeg: null,
  isLoaded: false,
  isLoading: false,
  loadProgress: 0,
  loadError: null,
  loadFFmpeg: async () => false,
  cancelFFmpeg: () => {},
  getFFmpeg: async () => {
    throw new Error("FFmpeg engine not initialized");
  },
  runFFmpeg: async () => ({ outputData: new Uint8Array(), logOutput: [] }),
  logs: [],
  clearLogs: () => {},
});

const FFMPEG_CORE_VERSION = "0.12.6";
const BASE_URL_LOCAL = "/ffmpeg";
const BASE_URL_JSDELIVR = `https://cdn.jsdelivr.net/npm/@ffmpeg/core@${FFMPEG_CORE_VERSION}/dist/umd`;
const BASE_URL_UNPKG = `https://unpkg.com/@ffmpeg/core@${FFMPEG_CORE_VERSION}/dist/umd`;

async function toBlobURLWithTimeout(url: string, mimeType: string, timeoutMs = 15000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} fetching ${url}`);
    }
    const buf = await resp.arrayBuffer();
    const blob = new Blob([buf], { type: mimeType });
    return URL.createObjectURL(blob);
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeFfmpegLogs(logs: string[]): string {
  const filtered = logs
    .filter((l) => {
      const lower = l.toLowerCase();
      return (
        !lower.includes("last message repeated") &&
        !lower.includes("time=-577014") &&
        !lower.includes("fps=0.0") &&
        !lower.includes("bitrate= -0.0kbits/s") &&
        l.trim().length > 0
      );
    })
    .slice(-4);
  return filtered.join(" | ");
}

export const FFmpegProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const activeProgressCallback = useRef<((progress: ProcessProgress) => void) | null>(null);
  const startTimeRef = useRef<number>(0);
  const durationRef = useRef<number>(0);
  const phaseBaseProgressRef = useRef<number>(0);
  const phaseWeightRef = useRef<number>(1.0);
  const phaseDescRef = useRef<string>("");

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const cancelFFmpeg = useCallback(() => {
    if (ffmpegRef.current) {
      try {
        ffmpegRef.current.terminate();
      } catch (_) {}
      ffmpegRef.current = null;
      setIsLoaded(false);
      setIsLoading(false);
    }
  }, []);

  const loadFFmpeg = useCallback(async (): Promise<boolean> => {
    if (ffmpegRef.current && isLoaded) {
      return true;
    }
    if (isLoading) {
      // Wait for an in-flight load to finish instead of immediately failing
      const waitStart = Date.now();
      while (Date.now() - waitStart < 30000) {
        await new Promise((r) => setTimeout(r, 150));
        if (ffmpegRef.current && isLoaded) return true;
      }
      return false;
    }

    setIsLoading(true);
    setLoadError(null);
    setLoadProgress(5);

    try {
      const ffmpeg = new FFmpeg();
      ffmpegRef.current = ffmpeg;

      ffmpeg.on("log", ({ message }) => {
        setLogs((prev) => {
          const next = [...prev, message];
          return next.length > 200 ? next.slice(-200) : next;
        });
      });

      let coreURL: string | null = null;
      let wasmURL: string | null = null;

      // Priority 1: Local same-origin /ffmpeg/ (instant load, zero third-party CDN stall)
      // Priority 2: jsDelivr CDN (fast global edge)
      // Priority 3: unpkg CDN (final fallback)
      const sources = [
        { name: "Local Self-Hosted", base: BASE_URL_LOCAL, timeout: 15000 },
        { name: "jsDelivr CDN", base: BASE_URL_JSDELIVR, timeout: 20000 },
        { name: "unpkg CDN", base: BASE_URL_UNPKG, timeout: 20000 },
      ];

      let lastErr: any = null;
      for (const src of sources) {
        try {
          console.log(`🚀 [FFmpeg] Loading WebAssembly engine from ${src.name}...`);
          setLoadProgress(20);
          coreURL = await toBlobURLWithTimeout(`${src.base}/ffmpeg-core.js`, "text/javascript", src.timeout);
          setLoadProgress(50);
          wasmURL = await toBlobURLWithTimeout(`${src.base}/ffmpeg-core.wasm`, "application/wasm", src.timeout);
          setLoadProgress(85);
          break;
        } catch (err) {
          console.warn(`⚠️ [FFmpeg] ${src.name} load failed, trying next source:`, err);
          lastErr = err;
          coreURL = null;
          wasmURL = null;
        }
      }

      if (!coreURL || !wasmURL) {
        throw lastErr || new Error("All FFmpeg WebAssembly sources failed to load.");
      }

      await ffmpeg.load({
        coreURL,
        wasmURL,
      });

      setLoadProgress(100);
      setIsLoaded(true);
      setIsLoading(false);
      console.log("✅ [FFmpeg] WebAssembly core loaded successfully!");
      return true;
    } catch (err: any) {
      console.error("Failed to load FFmpeg WebAssembly core:", err);
      setLoadError(err?.message || "Failed to load WebAssembly media engine. Please check your network.");
      setIsLoading(false);
      setIsLoaded(false);
      return false;
    }
  }, [isLoaded, isLoading]);

  const getFFmpeg = useCallback(async (): Promise<FFmpeg> => {
    if (ffmpegRef.current && isLoaded) {
      return ffmpegRef.current;
    }
    const success = await loadFFmpeg();
    if (!success || !ffmpegRef.current) {
      throw new Error("WebAssembly media engine could not be initialized.");
    }
    return ffmpegRef.current;
  }, [isLoaded, loadFFmpeg]);

  const runFFmpeg = useCallback(
    async (
      inputData: { name: string; buffer: Uint8Array },
      outputName: string,
      args: string[] | FFmpegCommandStep[],
      onProgress?: (progress: ProcessProgress) => void,
      totalDurationSecs?: number
    ): Promise<{ outputData: Uint8Array; logOutput: string[] }> => {
      if (!ffmpegRef.current || !isLoaded) {
        const loaded = await loadFFmpeg();
        if (!loaded || !ffmpegRef.current) {
          throw new Error("WebAssembly engine could not be initialized.");
        }
      }

      const ffmpeg = ffmpegRef.current;
      activeProgressCallback.current = onProgress || null;
      startTimeRef.current = Date.now();
      durationRef.current = totalDurationSecs || 0;

      const currentLogs: string[] = [];
      let hasRealProgress = false;
      let lastReportedRatio = 0;
      let lastReportTime = 0;
      let smoothedEtaSecs: number | null = null;

      const reportProgress = (
        stepRatio: number,
        currentSecs?: number,
        customDesc?: string
      ) => {
        const clampedStep = Math.max(0, Math.min(0.99, stepRatio));
        const overallRatio = Math.max(
          0,
          Math.min(
            0.99,
            phaseBaseProgressRef.current + clampedStep * phaseWeightRef.current
          )
        );

        // Strictly monotonic: Never move backward or vibrate
        if (overallRatio <= lastReportedRatio && overallRatio < 0.99) {
          return;
        }

        const now = Date.now();
        // Throttle UI updates to at most once per 120ms unless significant jump or completion
        if (
          now - lastReportTime < 120 &&
          overallRatio - lastReportedRatio < 0.02 &&
          overallRatio < 0.99
        ) {
          return;
        }

        lastReportedRatio = overallRatio;
        lastReportTime = now;

        const percent = Math.min(99, Math.max(1, Math.round(overallRatio * 100)));
        const elapsedSecs = (now - (startTimeRef.current || now)) / 1000;

        let estimatedRemainingSecs: number | undefined;
        if (overallRatio > 0.03 && overallRatio < 0.99) {
          const rawEta = Math.max(1, Math.round(elapsedSecs / overallRatio - elapsedSecs));
          if (smoothedEtaSecs === null) {
            smoothedEtaSecs = rawEta;
          } else {
            smoothedEtaSecs = Math.round(smoothedEtaSecs * 0.85 + rawEta * 0.15);
          }
          estimatedRemainingSecs = smoothedEtaSecs;
        }

        let statusDesc = customDesc || phaseDescRef.current;
        if (!statusDesc) {
          if (percent < 30) {
            statusDesc = "Decoding & analyzing video frames...";
          } else if (percent < 70) {
            statusDesc = "Compressing & optimizing video stream...";
          } else if (percent < 90) {
            statusDesc = "Encoding audio & packaging MP4 container...";
          } else {
            statusDesc = "Finalizing compressed output...";
          }
        }

        if (activeProgressCallback.current) {
          activeProgressCallback.current({
            ratio: overallRatio,
            percent,
            time: currentSecs !== undefined ? Math.round(currentSecs) : Math.round(elapsedSecs),
            estimatedRemainingSecs,
            speed: statusDesc,
          });
        }
      };

      const logCollector = ({ message }: { message: string }) => {
        currentLogs.push(message);

        // Auto-detect duration from FFmpeg stderr if browser metadata didn't supply it
        if (durationRef.current <= 0) {
          const durMatch = message.match(/Duration:\s*(\d{2}):(\d{2}):(\d{2}\.\d+)/);
          if (durMatch) {
            const h = parseInt(durMatch[1], 10);
            const m = parseInt(durMatch[2], 10);
            const s = parseFloat(durMatch[3]);
            const parsedDur = h * 3600 + m * 60 + s;
            if (parsedDur > 0) {
              durationRef.current = parsedDur;
            }
          }
        }

        // Real-time progress parsing from ffmpeg stderr output
        const timeMatch = message.match(/time=(\d{2}):(\d{2}):(\d{2}\.\d+)/);
        if (timeMatch && durationRef.current > 0) {
          hasRealProgress = true;
          const hours = parseInt(timeMatch[1], 10);
          const minutes = parseInt(timeMatch[2], 10);
          const seconds = parseFloat(timeMatch[3]);
          const currentSecs = hours * 3600 + minutes * 60 + seconds;
          const fpsMatch = message.match(/fps=\s*([\d.]+)/);
          const customDesc = fpsMatch && parseFloat(fpsMatch[1]) > 0
            ? `Encoding at ${Math.round(parseFloat(fpsMatch[1]))} fps (WebAssembly)`
            : undefined;
          reportProgress(currentSecs / durationRef.current, currentSecs, customDesc);
        }
      };

      const progressCollector = ({ progress, time }: { progress: number; time: number }) => {
        if (progress > 0 && progress <= 1) {
          hasRealProgress = true;
          reportProgress(Math.min(0.99, progress), time > 0 ? time / 1_000_000 : undefined);
        }
      };

      ffmpeg.on("log", logCollector);
      ffmpeg.on("progress", progressCollector);

      const isMulti =
        Array.isArray(args) &&
        args.length > 0 &&
        typeof args[0] === "object" &&
        "args" in (args[0] as any);

      const steps: FFmpegCommandStep[] = isMulti
        ? (args as FFmpegCommandStep[])
        : [{ args: args as string[], progressWeight: 1.0 }];

      phaseBaseProgressRef.current = 0;
      let heartbeatTimer: any = null;
      let stepStartTime = Date.now();

      try {
        // Fallback progress ONLY if no real progress output is emitted from filters (e.g. reverse)
        heartbeatTimer = setInterval(() => {
          if (!activeProgressCallback.current || hasRealProgress) return;

          const stepElapsed = (Date.now() - stepStartTime) / 1000;
          const targetDur = durationRef.current > 0 ? durationRef.current : 15;
          const estimatedStepSecs = Math.max(10, targetDur * 2.5 * phaseWeightRef.current);

          const stepProgress = 1 - Math.exp(-stepElapsed / (estimatedStepSecs * 0.8));
          const simulatedStepRatio = Math.min(0.92, stepProgress);
          reportProgress(simulatedStepRatio, undefined, "Processing frames in WebAssembly...");
        }, 400);

        // 1. Write input file to in-memory virtual filesystem
        await ffmpeg.writeFile(inputData.name, inputData.buffer);

        // Immediately release JavaScript buffer reference to free host browser memory
        (inputData as any).buffer = null;

        // 2. Execute command step(s)
        for (let i = 0; i < steps.length; i++) {
          const step = steps[i];
          stepStartTime = Date.now();
          phaseWeightRef.current = step.progressWeight ?? 1.0 / steps.length;
          phaseDescRef.current = step.phaseDescription || "";

          // Initial phase notification
          if (activeProgressCallback.current && phaseBaseProgressRef.current > lastReportedRatio) {
            lastReportedRatio = phaseBaseProgressRef.current;
            activeProgressCallback.current({
              ratio: phaseBaseProgressRef.current,
              percent: Math.round(phaseBaseProgressRef.current * 100),
              time: 0,
              speed: step.phaseDescription,
            });
          }

          let exitCode: number;
          try {
            exitCode = await ffmpeg.exec(step.args);
          } catch (execErr: any) {
            const errStr = String(execErr?.message || execErr).toLowerCase();
            if (
              errStr.includes("aborted(oom)") ||
              errStr.includes("cannot enlarge memory") ||
              errStr.includes("out of memory") ||
              errStr.includes("failed to inject frame")
            ) {
              throw new Error(
                "Memory limit reached (OOM). To reverse this video safely in browser memory, please select a shorter clip (5s or 8s) or choose Turbo Fast mode."
              );
            }
            throw execErr;
          }

          if (exitCode !== 0) {
            const lastLogsText = currentLogs.slice(-25).join("\n");
            const lowerLogs = lastLogsText.toLowerCase();

            // Auto-recovery 1: If stream-copy was attempted but input streams have incompatible container tags (e.g. VP9 in MKV -> MP4),
            // auto-recover with universal multi-threaded ultrafast H.264 transcode so it never fails!
            if (
              step.args.includes("copy") &&
              (lowerLogs.includes("could not find tag for codec") ||
                lowerLogs.includes("not found in mp4") ||
                lowerLogs.includes("codec not currently supported") ||
                lowerLogs.includes("muxer does not support") ||
                lowerLogs.includes("error initializing output stream"))
            ) {
              console.warn(
                "⚠️ [FFmpeg] Stream copy incompatible with stream codecs. Seamlessly auto-recovering with universal ultrafast transcode..."
              );
              const fallbackArgs = [
                "-i",
                inputData.name,
                "-vcodec",
                "libx264",
                "-preset",
                "ultrafast",
                "-tune",
                "fastdecode",
                "-threads",
                "0",
                "-crf",
                "22",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-ac",
                "2",
                "-pix_fmt",
                "yuv420p",
                "-movflags",
                "+faststart",
                outputName,
              ];
              exitCode = await ffmpeg.exec(fallbackArgs);
            }

            // Auto-recovery 2: Video Reverse Memory Fallback (OOM recovery on dense/4K footage)
            if (
              exitCode !== 0 &&
              step.args.some((a) => a.includes("reverse")) &&
              (lowerLogs.includes("out of memory") ||
                lowerLogs.includes("aborted(oom)") ||
                lowerLogs.includes("cannot enlarge memory") ||
                lowerLogs.includes("failed to inject frame") ||
                lowerLogs.includes("error while processing the decoded data"))
            ) {
              console.warn(
                "⚠️ [FFmpeg] Reverse buffer memory spike detected. Seamlessly auto-recovering with ultra-safe lightweight profile..."
              );
              const safeVf =
                "scale=w='min(360,iw)':h='min(360,ih)':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=15,reverse";
              const safeArgs: string[] = [];
              const originalArgs = step.args;
              for (let a = 0; a < originalArgs.length; a++) {
                const cur = originalArgs[a];
                const prev = a > 0 ? originalArgs[a - 1] : "";
                if (cur === "-vf") {
                  safeArgs.push("-vf", safeVf);
                  a++; // skip original vf
                  continue;
                }
                if (prev === "-vf") continue;
                safeArgs.push(cur);
              }
              exitCode = await ffmpeg.exec(safeArgs);
            }

            // Auto-recovery 3: If audio filter failed because input file has no audio stream,
            // retry with -an (no audio) seamlessly so processing never fails!
            if (
              exitCode !== 0 &&
              (lowerLogs.includes("unlabeled input pad 0 on filter areverse") ||
                lowerLogs.includes("cannot find a matching stream for unlabeled input pad") ||
                lowerLogs.includes("does not contain any audio stream") ||
                lowerLogs.includes("matches no streams") ||
                lowerLogs.includes("filter atrim") ||
                lowerLogs.includes("filter areverse"))
            ) {
              console.warn("⚠️ [FFmpeg] Input video has no audio stream, retrying with -an...");
              const sanitizedArgs: string[] = [];
              const originalArgs = step.args;
              for (let a = 0; a < originalArgs.length; a++) {
                const cur = originalArgs[a];
                const prev = a > 0 ? originalArgs[a - 1] : "";
                if (
                  cur === "-af" || prev === "-af" ||
                  cur === "-c:a" || prev === "-c:a" ||
                  cur === "-b:a" || prev === "-b:a" ||
                  cur === "-acodec" || prev === "-acodec"
                ) {
                  continue;
                }
                // Handle -filter_complex referencing [0:a] (e.g. speed-controller on silent videos)
                if (cur === "-filter_complex" && a + 1 < originalArgs.length && originalArgs[a + 1].includes("[0:a]")) {
                  const fc = originalArgs[a + 1];
                  const vMatch = fc.match(/\[0:v\]([^;]+)\[v\]/);
                  if (vMatch && vMatch[1]) {
                    sanitizedArgs.push("-vf", vMatch[1].trim());
                  }
                  a++; // skip filter_complex value
                  continue;
                }
                if (cur === "-map" && a + 1 < originalArgs.length && (originalArgs[a + 1] === "[a]" || originalArgs[a + 1] === "[v]")) {
                  a++; // skip mapped filter pad
                  continue;
                }
                sanitizedArgs.push(cur);
              }
              // Insert -an before output filename (last arg)
              const outputPos = sanitizedArgs.length - 1;
              sanitizedArgs.splice(outputPos, 0, "-an");

              exitCode = await ffmpeg.exec(sanitizedArgs);
            }

            if (exitCode !== 0) {
              const cleanLog = sanitizeFfmpegLogs(currentLogs);
              const lowerClean = cleanLog.toLowerCase();
              if (
                lowerClean.includes("aborted(oom)") ||
                lowerClean.includes("cannot enlarge memory") ||
                lowerClean.includes("out of memory") ||
                lowerClean.includes("failed to inject frame into filter network")
              ) {
                throw new Error(
                  "Memory limit reached (OOM). To reverse this video safely in browser memory, please select a shorter clip (5s or 8s) or choose Turbo Fast mode."
                );
              }
              throw new Error(`FFmpeg error (code ${exitCode}): ${cleanLog || "Operation failed"}`);
            }
          }

          // Cleanup intermediate step artifacts (e.g. temporary palette.png)
          if (step.cleanupFiles && step.cleanupFiles.length > 0) {
            for (const f of step.cleanupFiles) {
              try {
                await ffmpeg.deleteFile(f);
              } catch (_) {}
            }
          }

          phaseBaseProgressRef.current = Math.min(
            0.99,
            phaseBaseProgressRef.current + phaseWeightRef.current
          );
        }

        // 3. Delete input file from MEMFS BEFORE reading output to prevent 2x RAM spike
        try {
          await ffmpeg.deleteFile(inputData.name);
        } catch (_) {}

        // 4. Read output file
        const data = await ffmpeg.readFile(outputName);
        const outputBuffer = typeof data === "string" ? new TextEncoder().encode(data) : (data as Uint8Array);

        if (!outputBuffer || outputBuffer.length === 0) {
          const lastLogs = currentLogs.slice(-8).join("\n");
          throw new Error(`FFmpeg rendered 0 bytes: ${lastLogs || "Encoding produced empty file"}`);
        }

        // 5. Delete output file from MEMFS
        try {
          await ffmpeg.deleteFile(outputName);
        } catch (cleanupErr) {
          console.warn("Cleanup warning:", cleanupErr);
        }

        if (activeProgressCallback.current) {
          activeProgressCallback.current({
            ratio: 1,
            percent: 100,
            time: durationRef.current || 0,
            estimatedRemainingSecs: 0,
            speed: "Complete!",
          });
        }

        return {
          outputData: outputBuffer,
          logOutput: currentLogs,
        };
      } catch (err: any) {
        // Attempt cleanup in case of crash/error
        try {
          await ffmpeg.deleteFile(inputData.name);
          await ffmpeg.deleteFile(outputName);
          for (const step of steps) {
            if (step.cleanupFiles) {
              for (const f of step.cleanupFiles) {
                try {
                  await ffmpeg.deleteFile(f);
                } catch (_) {}
              }
            }
          }
        } catch (_) {}

        const errMsg = String(err?.message || err);
        if (
          errMsg.includes("Aborted(OOM)") ||
          errMsg.includes("Cannot enlarge memory") ||
          errMsg.includes("out of memory")
        ) {
          throw new Error(
            "Memory limit reached (OOM). To reverse this video safely in browser memory, please select a shorter clip (5s or 8s) or choose Turbo Fast mode."
          );
        }
        throw err;
      } finally {
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        ffmpeg.off("log", logCollector);
        ffmpeg.off("progress", progressCollector);
        activeProgressCallback.current = null;
      }
    },
    [isLoaded, loadFFmpeg]
  );

  return (
    <FFmpegContext.Provider
      value={{
        ffmpeg: ffmpegRef.current,
        isLoaded,
        isLoading,
        loadProgress,
        loadError,
        loadFFmpeg,
        cancelFFmpeg,
        getFFmpeg,
        runFFmpeg,
        logs,
        clearLogs,
      }}
    >
      {children}
    </FFmpegContext.Provider>
  );
};

export const useFFmpeg = () => useContext(FFmpegContext);
