import { provideOptionalAuth, Storage, Videos } from "@cap/web-backend";
import { Video } from "@cap/web-domain";
import { Effect, Option } from "effect";
import { type NextRequest, NextResponse } from "next/server";
import { ensureLoomPreviewGif } from "@/lib/loom-preview-gif";
import { runPromise } from "@/lib/server";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const PREVIEW_GIF_EXPIRES_SECONDS = 60 * 60;

function getPreviewGifKey(ownerId: string, videoId: string) {
	return `${ownerId}/${videoId}/preview/animated-preview.gif`;
}

export async function GET(request: NextRequest) {
	const rawVideoId = request.nextUrl.searchParams.get("videoId");
	if (!rawVideoId) {
		return new NextResponse(null, { status: 400 });
	}

	// Older rich links used this URL even when a screen-capture GIF exists.
	if (request.nextUrl.searchParams.get("fallback") === "og") {
		const ogUrl = new URL("/api/video/og", request.url);
		ogUrl.searchParams.set("videoId", rawVideoId);
		const response = NextResponse.redirect(ogUrl, 302);
		response.headers.set("Cache-Control", "private, no-store, max-age=0");
		return response;
	}

	const videoId = Video.VideoId.make(rawVideoId);
	let previewUrl: string | null;
	try {
		previewUrl = await Effect.gen(function* () {
			const videos = yield* Videos;
			const maybeVideo = yield* videos.getByIdForViewing(videoId);
			if (Option.isNone(maybeVideo)) return null;

			const [video] = maybeVideo.value;
			const [bucket] = yield* Storage.getAccessForVideo(video);
			const previewKey = getPreviewGifKey(video.ownerId, video.id);
			const hasPreview = yield* bucket.headObject(previewKey).pipe(
				Effect.as(true),
				Effect.catchAll(() => Effect.succeed(false)),
			);

			if (
				!hasPreview &&
				!(yield* ensureLoomPreviewGif(video, bucket, previewKey))
			)
				return null;

			return yield* bucket.getSignedObjectUrl(previewKey, {
				expiresIn: PREVIEW_GIF_EXPIRES_SECONDS,
			});
		}).pipe(provideOptionalAuth, runPromise);
	} catch (error) {
		console.warn("[video/preview] Failed to resolve preview GIF:", error);
		return new NextResponse(null, { status: 404 });
	}

	if (!previewUrl) return new NextResponse(null, { status: 404 });

	const response = NextResponse.redirect(previewUrl, 302);
	response.headers.set("Cache-Control", "public, max-age=300");
	return response;
}

export const HEAD = GET;
