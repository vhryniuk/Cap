import { spawn } from "node:child_process";
import { ffmpegChildEnv, REMOTE_INPUT_ARGS } from "@/lib/audio-extract";

export const grabFrame = (
	ffmpeg: string,
	url: string,
	seek: string,
	timeoutMs: number,
	{ filter, quality }: { filter: string; quality: string },
) =>
	new Promise<Buffer>((resolve, reject) => {
		const proc = spawn(
			/*turbopackIgnore: true*/ ffmpeg,
			[
				"-hide_banner",
				"-loglevel",
				"error",
				"-ss",
				seek,
				...REMOTE_INPUT_ARGS,
				"-i",
				url,
				"-frames:v",
				"1",
				"-vf",
				filter,
				"-q:v",
				quality,
				"-f",
				"image2pipe",
				"-vcodec",
				"mjpeg",
				"pipe:1",
			],
			{ stdio: ["ignore", "pipe", "pipe"], env: ffmpegChildEnv() },
		);

		const chunks: Buffer[] = [];
		let stderr = "";
		const timer = setTimeout(() => {
			proc.kill("SIGKILL");
			reject(new Error("poster frame extraction timed out"));
		}, timeoutMs);

		proc.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
		proc.stderr.on("data", (data: Buffer) => {
			stderr += data.toString();
		});
		proc.on("error", (err) => {
			clearTimeout(timer);
			reject(err);
		});
		proc.on("close", (code) => {
			clearTimeout(timer);
			const frame = Buffer.concat(chunks);
			if (code === 0 && frame.length > 0) resolve(frame);
			else
				reject(
					new Error(
						`ffmpeg exited ${code} with ${frame.length} bytes: ${stderr.slice(0, 300)}`,
					),
				);
		});
	});
