import { describe, expect, it } from "vitest";
import {
	buildShareScreenshotMetadata,
	buildShareVideoMetadata,
} from "@/lib/share-video-metadata";

describe("share video metadata", () => {
	it.each([null, "abc123"])(
		"only advertises a generic title and a static image (version %s)",
		(thumbnailVersion) => {
			const video = {
				videoId: "video123",
				name: "Alex’s MacBook Pro — Built-in Retina Display",
				webUrl: "https://video.example.com",
				thumbnailVersion,
			};
			const metadata = buildShareVideoMetadata(video);
			const shareUrl = "https://video.example.com/s/video123";
			const image = `https://video.example.com/api/video/og?videoId=video123${thumbnailVersion ? "&v=abc123" : ""}`;
			expect(metadata).toEqual({
				title: "Video recording",
				description: null,
				alternates: { canonical: shareUrl },
				openGraph: {
					type: "website",
					url: shareUrl,
					siteName: "video.example.com",
					title: "Video recording",
					ttl: 300,
					images: [{ url: image, width: 1200, height: 630, type: "image/png" }],
				},
				twitter: {
					card: "summary_large_image",
					title: "Video recording",
					description: null,
					images: [image],
				},
			});
		},
	);

	it("describes a screenshot as a large image with no player or video", () => {
		const metadata = buildShareScreenshotMetadata({
			videoId: "shot123",
			name: "Pricing table",
			webUrl: "https://looms.example.com",
			thumbnailVersion: null,
		});

		expect(metadata.openGraph).toEqual({
			type: "website",
			url: "https://looms.example.com/s/shot123",
			siteName: "Cap",
			title: "Pricing table | Cap Screenshot",
			description: "View this screenshot on Cap",
			ttl: 300,
			images: [
				{
					url: "https://looms.example.com/api/video/og?videoId=shot123",
					width: 1200,
					height: 630,
					type: "image/png",
				},
			],
		});
		expect(metadata.twitter).toEqual({
			card: "summary_large_image",
			title: "Pricing table | Cap Screenshot",
			description: "View this screenshot on Cap",
			images: ["https://looms.example.com/api/video/og?videoId=shot123"],
		});
		expect(metadata.alternates).toEqual({
			canonical: "https://looms.example.com/s/shot123",
		});
		expect(metadata.icons).toBeUndefined();
		expect(metadata.other).toBeUndefined();
	});
});
