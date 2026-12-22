import { useMemo, useState } from 'react';
import { View } from 'react-native';

import type { RenderEnv } from '../types/render-env.type';
import { sanitizeSvg, SvgXml, svgRatio } from '../utils/svg.util';

/** A finished ```svg fence drawn as the picture, as wide as the block, keeping its aspect ratio. */
export function SvgPreview({ xml, env }: { xml: string; env: RenderEnv }) {
  const [room, setRoom] = useState(0);
  const clean = useMemo(() => sanitizeSvg(xml, env.urlRules), [xml, env.urlRules]);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="SVG preview"
      onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
      {SvgXml && room ? (
        <SvgXml xml={clean} width={room} height={room / (svgRatio(clean) ?? 1)} />
      ) : null}
    </View>
  );
}
