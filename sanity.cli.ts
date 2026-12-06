import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  api: {
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "vdj59ofu",
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  },
  // Hosted Studio: https://coralsong.sanity.studio
  studioHost: "coralsong",
  deployment: { appId: "g489tq7seob1ozsyfnkclqin", autoUpdates: true },
});
