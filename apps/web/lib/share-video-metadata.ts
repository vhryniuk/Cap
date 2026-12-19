import type { Metadata } from "next";

export const VIDEO_PREVIEW_TITLE = "Video recording";

type ShareImage = {
	videoId: string;
	webUrl: string;
	thumbnailVersion?: string | null;
};

export const buildVideoOgImageUrl = ({
	videoId,
	webUrl,
	thumbnailVersion,
}: ShareImage) => {
	const url = new URL("/api/video/og", webUrl);
	url.searchParams.set("videoId", videoId);
	if (thumbnailVersion) url.searchParams.set("v", thumbnailVersion);
	return url.toString();
};

// A player or stream URL lets preview clients choose their own frame instead
// of the thumbnail the owner approved.
const buildImageMetadata = (
	image: ShareImage,
	title: string,
	description: string | null,
	siteName: string,
): Metadata => {
	const shareUrl = new URL(`/s/${image.videoId}`, image.webUrl).toString();
	const ogImageUrl = buildVideoOgImageUrl(image);
	return {
		title,
		description,
		alternates: { canonical: shareUrl },
		openGraph: {
			type: "website",
			url: shareUrl,
			siteName,
			title,
			description: description ?? undefined,
			ttl: 300,
			images: [
				{ url: ogImageUrl, width: 1200, height: 630, type: "image/png" },
			],
		},
		twitter: {
			card: "summary_large_image",
			title,
			description,
			images: [ogImageUrl],
		},
	};
};

export const buildShareVideoMetadata = (image: ShareImage) =>
	buildImageMetadata(
		image,
		VIDEO_PREVIEW_TITLE,
		null,
		new URL(image.webUrl).hostname,
	);

export const buildShareScreenshotMetadata = ({
	name,
	...image
}: ShareImage & { name: string }) =>
	buildImageMetadata(
		image,
		`${name} | Cap Screenshot`,
		"View this screenshot on Cap",
		"Cap",
	);
