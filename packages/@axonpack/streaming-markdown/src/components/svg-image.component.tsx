import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import type { ImageSource, RenderEnv } from '../types/render-env.type';
import { SvgXml, svgRatio } from '../utils/svg.util';

interface SvgImageProps {
  source: ImageSource;
  alt: string;
  /** The column width, and a set size from the markdown if there was one. */
  room: number;
  width?: number;
  height?: number;
  env: RenderEnv;
}

/**
 * The file is fetched as text (with the image headers) and drawn by `react-native-svg`, which runs
 * no scripts. Without that package, or when the fetch fails, the image is a link to the file.
 */
export function SvgImage({ source, alt, room, width, height, env }: SvgImageProps) {
  const [xml, setXml] = useState<string | null>();
  useEffect(() => {
    if (!SvgXml) return;
    let live = true;
    fetch(source.uri, { headers: source.headers })
      .then((r) => (r.ok ? r.text() : null))
      .catch(() => null)
      .then((text) => live && setXml(text));
    return () => {
      live = false;
    };
  }, [source]);

  if (!SvgXml || xml === null) {
    return (
      <Text
        style={[env.s.text, env.s.link, env.s.imageAlt]}
        accessibilityRole="link"
        onPress={() => env.openLink(source.uri)}>
        {alt || source.uri}
      </Text>
    );
  }
  if (!xml || !room) return <View style={[env.s.image, env.s.imagePlaceholder]} />;
  const w = Math.min(room, width ?? room);
  const h = height && width ? (w * height) / width : (height ?? w / (svgRatio(xml) ?? 16 / 9));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={alt}>
      <SvgXml xml={xml} width={w} height={h} />
    </View>
  );
}
