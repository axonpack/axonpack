import { Text, View } from "react-native";

import {
  ACTIVE_TONE,
  OTHER_BUILD_TONE,
} from "../../constants/preview-list/chip-tones.const";
import { shortKey } from "../../utils/previews/layout.util";
import { font, formatSize } from "../../utils/preview-list/theme.util";
import type { PreviewItem } from "../../utils/previews/preview-items.util";
import { Changelog } from "./changelog.component";
import { Button } from "./ui/button.ui";
import { Card } from "./ui/card.ui";
import { BranchLine } from "./ui/branch-line.ui";
import { Chip, EnvironmentChip, StatusChip } from "./ui/chip.ui";
import { ChipRow } from "./ui/chip-row.ui";
import { PublishedFacts } from "./ui/published-facts.ui";
import { TitleSubtitle } from "./ui/title-subtitle.ui";
import type { PreviewListLabels, PreviewListTheme } from "./preview-list.types";

/**
 * One published preview: its title and branch, chips for its state and environment, the
 * changelog, then who published it, when, and its size beside one main action and a quiet
 * Delete. The running one takes the header card's tint and says Active instead of Switch.
 */
export function PreviewRow(props: {
  theme: PreviewListTheme;
  labels: PreviewListLabels;
  item: PreviewItem;
  /** The time "2 minutes ago" counts from. */
  now: number;
  /** `key` is set for another build's copy of the id. */
  onDownload: (id: string, key?: string) => void;
  onSwitch: (id: string, key?: string) => void;
  onDelete: (id: string, key?: string) => void;
}) {
  const { theme, labels, item } = props;
  const { entry, status, active } = item;
  const args = (): [string, string?] =>
    item.otherBuild ? [item.id, item.key] : [item.id];
  const download = () => props.onDownload(...args());
  // A build the config doesn't allow only keeps Delete.
  const main = !item.allowed
    ? null
    : status === "available"
      ? { title: labels.download, onPress: download }
      : status === "paused"
        ? { title: labels.resume, onPress: download }
        : status === "update-available"
          ? { title: labels.update, onPress: download }
          : status === "downloading" || active
            ? null
            : {
                title: labels.switchTo,
                onPress: () => props.onSwitch(...args()),
              };
  const build = item.otherBuild
    ? [
        `${entry.appVersion}${entry.buildNumber ? ` (${entry.buildNumber})` : ""}`,
        // A version key says no more than the version does.
        item.key.startsWith("fingerprint-") ? shortKey(item.key) : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;
  // A paused one may have nothing downloaded, but its stopped download still takes space.
  const canDelete =
    (item.local !== null || status === "paused") && status !== "downloading";
  const percent =
    item.progress === null ? null : Math.round(item.progress * 100);

  return (
    <Card
      theme={theme}
      tinted={active}
      dimmed={!item.allowed}
      testID={`preview-${item.folder}`}
    >
      <View style={{ gap: 6 }}>
        <TitleSubtitle theme={theme} title={entry.title} />
        {entry.branch ? (
          <BranchLine theme={theme} labels={labels} name={entry.branch} />
        ) : null}
      </View>
      <ChipRow>
        {active ? (
          <Chip theme={theme} text={labels.active} tone={ACTIVE_TONE} />
        ) : null}
        {/* Running means downloaded; saying both is noise. */}
        {active && status === "downloaded" ? null : (
          <StatusChip theme={theme} labels={labels} status={status} />
        )}
        {entry.environment ? (
          <EnvironmentChip
            theme={theme}
            labels={labels}
            name={entry.environment}
          />
        ) : null}
        {build ? (
          <Chip
            theme={theme}
            text={`${labels.buildPrefix} ${build}`}
            accessibilityLabel={`${labels.builtFor} ${build}`}
            tone={OTHER_BUILD_TONE}
          />
        ) : null}
      </ChipRow>
      {status === "broken" ? (
        <Text style={{ ...font(theme, "regular", 13), color: theme.muted }}>
          {labels.brokenHint}
        </Text>
      ) : null}
      {status === "crashed" ? (
        <Text style={{ ...font(theme, "regular", 13), color: theme.muted }}>
          {`${labels.crashedHint} ${item.crash ?? ""}`.trim()}
        </Text>
      ) : null}
      {percent !== null ? (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: percent }}
          style={{
            height: 6,
            borderRadius: 3,
            backgroundColor: theme.surface,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              width: `${percent}%`,
              height: 6,
              backgroundColor: theme.primary,
            }}
          />
        </View>
      ) : null}
      {percent !== null ? (
        <Text style={{ ...font(theme, "regular", 13), color: theme.muted }}>
          {`${percent}% · ${formatSize((item.progress ?? 0) * entry.size)} of ${formatSize(entry.size)}`}
        </Text>
      ) : null}
      {entry.changelog ? (
        <Changelog theme={theme} labels={labels} text={entry.changelog} />
      ) : null}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <PublishedFacts
          theme={theme}
          labels={labels}
          entry={entry}
          now={props.now}
        />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          {canDelete ? (
            <Button
              theme={theme}
              title={labels.delete}
              accessibilityLabel={`${labels.delete}, ${entry.title}`}
              onPress={() => props.onDelete(...args())}
              kind="danger"
              quiet
            />
          ) : null}
          {main ? (
            <Button
              theme={theme}
              title={main.title}
              accessibilityLabel={`${main.title}, ${entry.title}`}
              onPress={main.onPress}
            />
          ) : null}
        </View>
      </View>
    </Card>
  );
}
