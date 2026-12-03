"use client";

import { useRef, useState } from "react";
import { Button, Card, Flex, Stack, Text } from "@sanity/ui";
import { insert, setIfMissing, unset, useClient, type ArrayOfObjectsInputProps } from "sanity";
import { apiVersion } from "../env";
import { pdfToPageImages } from "../lib/pdfPages";

/*
  Book pages field, with two ways to add pages (both append in page order):
   • Upload pages – select any number of images at once; sorted by the page number in
     their file names ("pages2" before "pages10").
   • Upload PDF – each page of the PDF is turned into an image in the browser and uploaded.
  Below them, the normal grid for reordering/removing.
*/

const byName = (a: File, b: File) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
const key = () => Math.random().toString(36).slice(2, 12);
const MAX_PARALLEL = 4;

type Status = { label: string; done: number; total: number } | null;

export function PagesInput(props: ArrayOfObjectsInputProps) {
  const { onChange, value, readOnly } = props;
  const client = useClient({ apiVersion });
  const imageInput = useRef<HTMLInputElement>(null);
  const pdfInput = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>(null);
  const [error, setError] = useState<string | null>(null);
  const count = value?.length ?? 0;
  const busy = !!status;

  /** Upload blobs with a few in flight at once; resolves to asset ids in the original order. */
  function makeUploader(label: string) {
    const ids: string[] = [];
    const inFlight = new Set<Promise<void>>();
    let done = 0;
    let total = 0;
    return {
      setTotal(n: number) {
        total = n;
        setStatus({ label, done, total });
      },
      async add(blob: Blob, index: number, filename: string) {
        while (inFlight.size >= MAX_PARALLEL) await Promise.race(inFlight);
        const p = client.assets.upload("image", blob, { filename }).then((asset) => {
          ids[index] = asset._id;
          done++;
          setStatus({ label, done, total });
        });
        const tracked = p.finally(() => inFlight.delete(tracked));
        inFlight.add(tracked);
      },
      async finish() {
        await Promise.all(inFlight);
        return ids;
      },
    };
  }

  function appendPages(assetIds: string[]) {
    onChange([
      setIfMissing([]),
      insert(
        assetIds.map((id) => ({ _type: "image", _key: key(), asset: { _type: "reference", _ref: id } })),
        "after",
        [-1],
      ),
    ]);
  }

  async function run(task: () => Promise<string[]>) {
    setError(null);
    try {
      const ids = await task();
      if (ids.length) appendPages(ids);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setStatus(null);
      if (imageInput.current) imageInput.current.value = "";
      if (pdfInput.current) pdfInput.current.value = "";
    }
  }

  const uploadImages = (list: FileList | null) =>
    run(async () => {
      const files = Array.from(list ?? [])
        .filter((f) => f.type.startsWith("image/"))
        .sort(byName);
      if (!files.length) return [];
      const up = makeUploader("Uploading");
      up.setTotal(files.length);
      for (let i = 0; i < files.length; i++) await up.add(files[i], i, files[i].name);
      return up.finish();
    });

  const uploadPdf = (list: FileList | null) =>
    run(async () => {
      const file = list?.[0];
      if (!file) return [];
      const base = file.name.replace(/\.pdf$/i, "");
      const up = makeUploader("Converting & uploading PDF pages");
      setStatus({ label: "Reading PDF", done: 0, total: 0 });
      await pdfToPageImages(file, async (blob, n, total) => {
        if (n === 1) up.setTotal(total);
        await up.add(blob, n - 1, `${base}-page-${String(n).padStart(3, "0")}.jpg`);
      });
      return up.finish();
    });

  return (
    <Stack gap={3}>
      <Card padding={3} radius={2} border tone="transparent">
        <Flex gap={2} align="center" wrap="wrap">
          <Button text="Upload pages" tone="primary" disabled={readOnly || busy} onClick={() => imageInput.current?.click()} />
          <Button text="Upload PDF" mode="ghost" disabled={readOnly || busy} onClick={() => pdfInput.current?.click()} />
          {count > 0 && (
            <Button
              text="Remove all pages"
              mode="ghost"
              tone="critical"
              disabled={readOnly || busy}
              onClick={() => {
                if (window.confirm(`Remove all ${count} pages? (The uploaded images stay in your media library.)`)) onChange(unset());
              }}
            />
          )}
        </Flex>
        <Text size={1} muted style={{ marginTop: 12 }}>
          {status
            ? `${status.label}${status.total ? ` ${status.done} / ${status.total}` : ""}… keep this tab open.`
            : count
              ? `${count} pages. New uploads are added after the last page.`
              : "Upload pages: select all page images at once (⌘A in the file picker); they're sorted by the page number in the file name. Upload PDF: every page of the PDF becomes a page here."}
        </Text>
        {error && (
          <Text size={1} style={{ marginTop: 8, color: "#c4392f" }}>
            {error}
          </Text>
        )}
        <input ref={imageInput} type="file" accept="image/*" multiple hidden onChange={(e) => uploadImages(e.currentTarget.files)} />
        <input ref={pdfInput} type="file" accept="application/pdf" hidden onChange={(e) => uploadPdf(e.currentTarget.files)} />
      </Card>
      {props.renderDefault(props)}
    </Stack>
  );
}
