export type ImageFormat = "original" | "jpg" | "png";

export interface Settings {
  hoverButton: boolean;
  askWhereToSave: boolean;
  preferHighestQuality: boolean;
  imageFormat: ImageFormat;
  filenameTemplate: string;
  bulkIntervalSeconds: number;
}

export const DEFAULT_SETTINGS: Settings = {
  hoverButton: true,
  askWhereToSave: false,
  preferHighestQuality: true,
  imageFormat: "original",
  filenameTemplate: "{username}_{date}_{id}",
  bulkIntervalSeconds: 3,
};
