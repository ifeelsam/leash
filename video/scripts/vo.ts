// Generates narration per line -> public/vo/<scene>-<i>.mp3 and src/vo.json (durations + text hashes).
//   pnpm vo            -> macOS `say` placeholder voice (free, for timing)
//   pnpm vo eleven     -> ElevenLabs CLI (spends quota; only lines whose text changed)
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { SCENES } from "../src/script";

const engine = process.argv[2] === "eleven" ? "eleven" : "say";
const VOICE_ID = process.env.ELEVEN_VOICE_ID ?? "JBFqnCBsd6RMkjVDRZzb"; // George, premade
const MODEL = process.env.ELEVEN_MODEL ?? "eleven_multilingual_v2";
const dir = "public/vo";
const jsonPath = "src/vo.json";
mkdirSync(dir, { recursive: true });

const prev = existsSync(jsonPath) ? JSON.parse(readFileSync(jsonPath, "utf8")) : { engine: "", lines: {} };
const out = { engine, lines: {} as Record<string, { hash: string; dur: number }[]> };
let chars = 0;

for (const s of SCENES) {
  out.lines[s.id] = [];
  s.lines.forEach((text, i) => {
    const file = `${dir}/${s.id}-${i}.mp3`;
    const hash = createHash("sha1").update(`${engine}|${VOICE_ID}|${text}`).digest("hex").slice(0, 12);
    const old = prev.engine === engine ? prev.lines?.[s.id]?.[i] : undefined;
    if (!(old?.hash === hash && existsSync(file))) {
      if (engine === "say") {
        execFileSync("say", ["-v", "Daniel", "-r", "168", "-o", `${dir}/tmp.aiff`, text]);
        execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${dir}/tmp.aiff`, "-ar", "44100", "-b:a", "192k", file]);
      } else {
        chars += text.length;
        const buf = execFileSync(
          "elevenlabs",
          ["text-to-speech", "convert", "--text", text, "--voice-id", VOICE_ID, "--model-id", MODEL,
            "--voice-settings.stability", "0.55", "--voice-settings.similarity-boost", "0.8",
            "--voice-settings.style", "0.15", "--voice-settings.speed", "0.97",
            "--output-format", "mp3_44100_128", "--format", "raw"],
          { maxBuffer: 64 * 1024 * 1024 },
        );
        writeFileSync(file, buf);
      }
    }
    const dur = parseFloat(
      execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString(),
    );
    out.lines[s.id].push({ hash, dur });
  });
}
writeFileSync(jsonPath, JSON.stringify(out, null, 1));
console.log(`engine=${engine} chars_spent=${chars}`);
