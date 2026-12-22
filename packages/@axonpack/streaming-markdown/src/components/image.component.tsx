import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';

import type { InlineNode } from '../types/markdown.type';
import type { ImageSource, RenderEnv } from '../types/render-env.type';
import { safeUrl } from '../utils/safe-url.util';
import { isSvg } from '../utils/svg.util';
import { SvgImage } from './svg-image.component';

type ImageNode = Extract<InlineNode, { type: 'image' }>;

/**
 * Loads only what passes `safeUrl`, unless the app's `resolveImage` answers first. The image is as
 * wide as the text column (never wider than its own pixels) and keeps its aspect ratio once loaded.
 * A blocked or broken image shows its alt text.
 */
export function MarkdownImage({ node, env }: { node: ImageNode; env: RenderEnv }) {
  const { s } = env;
  // undefined while resolving, null when there is nothing to load.
  const [source, setSource] = useState<ImageSource | null>();
  const [size, setSize] = useState<{ width: number; height: number }>();
  const [failed, setFailed] = useState(false);
  const [room, setRoom] = useState(0);

  useEffect(() => {
    let live = true;
    const fallback = (): ImageSource | null => {
      const uri = safeUrl(node.src, 'image', env.urlRules);
      return uri ? { uri } : null;
    };
    Promise.resolve(env.resolveImage?.(node.src))
      .then((r): ImageSource | null => (typeof r === 'string' ? { uri: r } : (r ?? fallback())))
      .catch(() => null)
      .then((r) => {
        if (!live) return;
        setFailed(false);
        setSource(r && { ...r, headers: { ...env.imageHeaders, ...r.headers } });
      });
    return () => {
      live = false;
    };
    // The headers by value: an inline object would otherwise reload every image on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.src, env.resolveImage, env.urlRules, JSON.stringify(env.imageHeaders)]);

  if (source === null || failed) {
    return node.alt ? (
      <Text {...env.textProps} style={[s.text, s.imageAlt]}>
        {node.alt}
      </Text>
    ) : null;
  }
  // Plain numbers from the measured column: Yoga sizes `aspectRatio` from the width before
  // `maxWidth` clamps it, which left a gap under wide images.
  const natural = node.width ?? size?.width;
  const ratio =
    node.width && node.height ? node.width / node.height : size ? size.width / size.height : 16 / 9;
  const width = room ? Math.min(room, natural ?? room) : 0;
  const height = node.height && !natural ? node.height : width / ratio;
  return (
    <View style={s.imageBox} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
      {source && isSvg(source.uri) ? (
        <SvgImage
          source={source}
          alt={node.alt}
          room={room}
          width={node.width}
          height={node.height}
          env={env}
        />
      ) : source ? (
        <Image
          source={source}
          accessible
          accessibilityRole="image"
          accessibilityLabel={node.alt || node.title}
          resizeMode="contain"
          onLoad={(e) => {
            // Native passes the size; react-native-web passes a DOM event without it, so ask.
            const loaded = (e.nativeEvent as { source?: { width: number; height: number } })
              ?.source;
            if (loaded?.width && loaded.height) setSize(loaded);
            else
              Image.getSize(
                source.uri,
                (width, height) => setSize({ width, height }),
                () => {}
              );
          }}
          onError={() => setFailed(true)}
          style={[s.image, { width, height }]}
        />
      ) : (
        <View style={[s.image, s.imagePlaceholder]} />
      )}
    </View>
  );
}
