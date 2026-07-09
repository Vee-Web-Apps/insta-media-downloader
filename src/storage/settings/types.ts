export type ImageFormat = "original" | "jpg" | "png";

export interface Settings {
  hoverButton: boolean;
  askWhereToSave: boolean;
  imageFormat: ImageFormat;
  filenameTemplate: string;
  bulkIntervalSeconds: number;
}

export const DEFAULT_SETTINGS: Settings = {
  hoverButton: true,
  askWhereToSave: false,
  imageFormat: "original",
  filenameTemplate: "{username}_{date}_{id}",
  bulkIntervalSeconds: 3,
};
