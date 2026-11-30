import { PlatformIndex } from "../../utils/previews/layout.util";
import { S3Config, getJson, listKeys } from "../s3/s3.service";

/**
 * Every build list under the slug, read from the bucket itself rather than index.json, which drops
 * a list once it is empty and so can't show it with --all.
 */
export async function readIndexes(s3: S3Config): Promise<PlatformIndex[]> {
  const keys = (await listKeys(s3, "index/")).filter((k) =>
    k.endsWith(".json"),
  );
  const read = await Promise.all(
    keys.map((k) => getJson<PlatformIndex>(s3, k)),
  );
  return read.flatMap((r) => (r ? [r.data] : []));
}
